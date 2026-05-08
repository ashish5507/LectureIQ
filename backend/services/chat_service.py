"""
LectureIQ — Chat Service (RAG over Transcript)
Implements retrieval-augmented generation for the lecture chat feature.

Architecture:
1. After transcription, chunks the transcript into ~500-word segments
2. Embeds each chunk using sentence-transformers all-MiniLM-L6-v2
   (free, runs locally, 384-dimensional embeddings)
3. Stores embeddings in Supabase via pgvector
4. On query: embeds the question, runs vector similarity search,
   retrieves top 4 chunks, sends them as context to Groq

Optimisations applied:
  • Conversation memory  — answer_question_rag now accepts the last N messages
                           and passes them to Groq so follow-up questions work
                           naturally ("what did you just say about X?").
                           Capped at 12 messages (6 turns) to stay inside context.
  • Catch & Reroute     — Groq call goes through groq_chat() which falls back
                          to mixtral-8x7b-32768 on a 429.

Zero OpenAI dependency. Fully free.
"""

from typing import List, Dict, Tuple, Optional
from groq import AsyncGroq
from config import get_settings
from database import get_supabase_client
from utils.groq_client import groq_chat
import asyncio

CHAT_HISTORY_LIMIT = 12

_embedding_model = None


def _get_embedding_model():
    global _embedding_model
    if _embedding_model is None:
        try:
            from sentence_transformers import SentenceTransformer
            _embedding_model = SentenceTransformer("all-MiniLM-L6-v2")
        except ImportError:
            raise RuntimeError(
                "sentence-transformers not installed. "
                "Run: pip install sentence-transformers"
            )
    return _embedding_model


def _embed_texts(texts: List[str]) -> List[List[float]]:
    model = _get_embedding_model()
    embeddings = model.encode(texts, convert_to_numpy=True)
    return embeddings.tolist()


def _embed_text(text: str) -> List[float]:
    return _embed_texts([text])[0]


def _format_timestamp(seconds: float) -> str:
    minutes = int(seconds // 60)
    secs = int(seconds % 60)
    return f"{minutes:02d}:{secs:02d}"


def _chunk_transcript(transcript: List[Dict], chunk_size: int = 500, overlap: int = 50) -> List[Dict]:
    chunks = []
    current_words = []
    current_texts = []
    current_start = 0.0
    current_end = 0.0

    for seg in transcript:
        words = seg["text"].split()
        if not current_words:
            current_start = seg["start"]
        current_words.extend(words)
        current_texts.append(seg["text"])
        current_end = seg["end"]

        if len(current_words) >= chunk_size:
            chunks.append({
                "text": " ".join(current_texts),
                "start_time": current_start,
                "end_time": current_end,
            })
            if overlap > 0 and len(current_words) > overlap:
                overlap_words = current_words[-overlap:]
                current_words = list(overlap_words)
                current_texts = [" ".join(overlap_words)]
                current_start = current_end
            else:
                current_words = []
                current_texts = []

    if current_texts:
        chunks.append({
            "text": " ".join(current_texts),
            "start_time": current_start,
            "end_time": current_end,
        })

    return chunks


async def store_transcript_embeddings(lecture_id: str, transcript: List[Dict]):
    settings = get_settings()
    db = get_supabase_client()

    chunks = _chunk_transcript(
        transcript,
        chunk_size=settings.chunk_size_tokens,
        overlap=settings.chunk_overlap_tokens,
    )
    if not chunks:
        return

    loop = asyncio.get_event_loop()
    texts = [chunk["text"] for chunk in chunks]
    embeddings = await loop.run_in_executor(None, _embed_texts, texts)

    all_rows = []
    for i, chunk in enumerate(chunks):
        all_rows.append({
            "lecture_id": lecture_id,
            "text": chunk["text"],
            "start_time": chunk["start_time"],
            "end_time": chunk["end_time"],
            "embedding": embeddings[i],
        })

    batch_size = 50
    for i in range(0, len(all_rows), batch_size):
        db.table("transcript_chunks").insert(all_rows[i:i + batch_size]).execute()


async def _search_relevant_chunks(
    lecture_id: str,
    question_embedding: List[float],
    top_k: int = 4,
) -> List[Dict]:
    db = get_supabase_client()
    result = db.rpc("match_transcript_chunks", {
        "query_embedding": question_embedding,
        "match_lecture_id": lecture_id,
        "match_count": top_k,
    }).execute()
    return result.data or []


async def answer_question_rag(
    lecture_id: str,
    lecture_title: str,
    question: str,
    conversation_history: Optional[List[Dict]] = None,
) -> Tuple[str, Optional[List[Dict]]]:
    """
    Answer a question about the lecture using RAG.

    Args:
        lecture_id           : UUID of the lecture.
        lecture_title        : Human-readable title (used in system prompt).
        question             : The user's current question.
        conversation_history : Optional list of previous {"role", "content"} dicts.
                               Capped to the last CHAT_HISTORY_LIMIT messages.
                               Pass None (or omit) for a stateless single-turn call.

    Returns:
        Tuple of (answer_text, citations_list).
    """
    settings = get_settings()
    groq_client = AsyncGroq(api_key=settings.groq_api_key)

    loop = asyncio.get_event_loop()
    question_embedding = await loop.run_in_executor(None, _embed_text, question)

    relevant_chunks = await _search_relevant_chunks(
        lecture_id=lecture_id,
        question_embedding=question_embedding,
        top_k=settings.rag_top_k,
    )

    if not relevant_chunks:
        return (
            "I don't have enough context from the lecture to answer this question. "
            "The lecture transcript may still be processing, or this topic wasn't covered.",
            None,
        )

    context_parts = []
    citations = []
    for chunk in relevant_chunks:
        start_ts = _format_timestamp(chunk.get("start_time", 0))
        end_ts = _format_timestamp(chunk.get("end_time", 0))
        context_parts.append(f"[{start_ts} - {end_ts}]: {chunk['text']}")
        citations.append({
            "text": chunk["text"][:200] + "..." if len(chunk["text"]) > 200 else chunk["text"],
            "start_time": start_ts,
            "end_time": end_ts,
            "similarity": chunk.get("similarity", 0),
        })

    context_text = "\n\n".join(context_parts)

    system_prompt = f"""You are a helpful study assistant for the lecture: {lecture_title}.

You have access to relevant excerpts from the lecture transcript.
Answer ONLY based on what was said in the lecture.

Rules:
- If the answer is in the provided excerpts, give it clearly and cite the timestamp: "As explained at [14:23]"
- If the question is NOT covered, say exactly: "This wasn't covered in the lecture. I can only answer based on what was taught."
- Never make up information outside the excerpts
- Be concise but complete
- Use the format [MM:SS] when citing timestamps

Relevant lecture excerpts:
{context_text}"""

    history = conversation_history or []
    recent_history = history[-CHAT_HISTORY_LIMIT:]   # cap to last 12 messages

    messages = (
        [{"role": "system", "content": system_prompt}]
        + [{"role": msg["role"], "content": msg["content"]} for msg in recent_history]
        + [{"role": "user", "content": question}]
    )

    response = await groq_chat(
        client=groq_client,
        model=settings.groq_model,
        messages=messages,
        temperature=0.2,
        max_tokens=2000,
    )

    return (response.choices[0].message.content, citations)