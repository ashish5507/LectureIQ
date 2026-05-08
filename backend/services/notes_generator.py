"""
LectureIQ — Notes Generator Service
Generates structured study notes from the FULL lecture transcript using Groq.

TOKEN MATH FIX (8B Model TPM Limit):
===================================

Problem: llama-3.1-8b-instant has a 6,000 TPM limit (tight!).
  Previous: 20,000 chars input (5,000 tokens) + 4,096 output = 9,096 requested
  Result: 9,096 > 6,000 TPM limit → 413 error

Solution: Tighten the per-request token footprint.
  Now: 10,000 chars input (2,500 tokens) + 2,048 output = 4,548 requested
  Result: 4,548 < 6,000 TPM limit ✓ safe

Trade-off: More API calls (2x the chunks), but each request stays under ceiling.
This is the correct trade-off for a lightweight model with tight TPM limits.

STREAMING + 429 FALLBACK:
Streaming calls are wrapped in try/except RateLimitError. If a 429 occurs,
the request falls back to non-streaming (graceful degradation).

MODEL SPECIALIZATION:
Notes generation uses mixtral-8x7b-32768 to spread token usage across
separate daily budget limits. Reasoning tasks (questions, gaps) stay on 70B.
"""

from typing import List, Dict
from groq import AsyncGroq, RateLimitError
from config import get_settings
import time



MAX_CHARS_PER_CHUNK = 10_000

CHUNK_MINUTES = 10

DETAILED_NOTES_CUTOFF_MINUTES = 60

NOTES_MODEL = "llama-3.1-8b-instant"



def _format_timestamp(seconds: float) -> str:
    minutes = int(seconds // 60)
    secs = int(seconds % 60)
    return f"{minutes:02d}:{secs:02d}"


def _format_transcript_for_prompt(
    transcript: List[Dict],
    max_chars: int = MAX_CHARS_PER_CHUNK,
) -> str:
    """Format transcript with character limit."""
    lines = []
    total_chars = 0

    for seg in transcript:
        ts = _format_timestamp(seg["start"])
        line = f"[{ts}] {seg['text']}"
        total_chars += len(line)
        if total_chars > max_chars:
            lines.append("[... transcript continues ...]")
            break
        lines.append(line)

    return "\n".join(lines)


def _format_emphasis_for_prompt(emphasis_segments: List[Dict]) -> str:
    if not emphasis_segments:
        return "No particularly emphasized segments detected."

    top = sorted(emphasis_segments, key=lambda x: x["emphasis_score"], reverse=True)[:15]
    lines = [
        f"[{_format_timestamp(seg['start'])}] (score: {seg['emphasis_score']}) {seg['text']}"
        for seg in top
    ]
    return "\n".join(lines)


def _chunk_transcript(
    transcript: List[Dict],
    chunk_minutes: int = CHUNK_MINUTES,
) -> List[List[Dict]]:
    """Split transcript into time-based chunks."""
    chunk_seconds = chunk_minutes * 60
    chunks = []
    current_chunk = []
    chunk_start = 0.0

    for seg in transcript:
        if seg["start"] >= chunk_start + chunk_seconds:
            if current_chunk:
                chunks.append(current_chunk)
            current_chunk = [seg]
            chunk_start = seg["start"]
        else:
            current_chunk.append(seg)

    if current_chunk:
        chunks.append(current_chunk)

    return chunks if chunks else [transcript]



async def _groq_stream_with_fallback(
    client: AsyncGroq,
    model: str,
    messages: list,
    temperature: float = 0.3,
    max_tokens: int = 2048,  # CORRECTED: reduced from 4096
) -> str:
    """
    Try streaming. If RateLimitError, fall back to non-streaming.
    This ensures graceful degradation on 429 without crashing the pipeline.
    """
    try:
        parts = []
        stream = await client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
            stream=True,
        )

        async for chunk in stream:
            if chunk.choices and chunk.choices[0].delta.content:
                parts.append(chunk.choices[0].delta.content)

        return "".join(parts)

    except RateLimitError:
        response = await client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=temperature,
            max_tokens=max(1024, max_tokens - 256),  # reduce output as buffer
            stream=False,
        )
        return response.choices[0].message.content



async def _generate_detailed_notes_chunk(
    client: AsyncGroq,
    model: str,
    transcript_chunk: List[Dict],
    emphasis_segments: List[Dict],
    chunk_index: int = 0,
) -> str:
    """Generate full detailed study notes."""
    
    formatted_transcript = _format_transcript_for_prompt(
        transcript_chunk, max_chars=MAX_CHARS_PER_CHUNK
    )
    formatted_emphasis = _format_emphasis_for_prompt(emphasis_segments)

    system_prompt = (
        "You are a brilliant student who takes perfect notes. "
        "You write in clear, concise language. You organize everything logically. "
        "You never include filler content."
    )

    part_note = f" (Part {chunk_index + 1})" if chunk_index > 0 else ""

    user_prompt = f"""Convert this lecture transcript into detailed, structured study notes{part_note}.

Rules:
- Use ## for main topic headings (include timestamp: ## Topic Name [12:34])
- Use ### for subtopics
- Use bullet points for details
- Bold all key terms, definitions, and formulas
- Write in present tense
- Be comprehensive — do not skip anything
- Use code blocks for formulas or technical content
- Organize logically

Emphasized segments (professor stressed these):
{formatted_emphasis}

Transcript:
{formatted_transcript}"""

    return await _groq_stream_with_fallback(
        client,
        model=model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.3,
        max_tokens=2048,  # CORRECTED: reduced from 4096
    )



async def _generate_summary_outline_chunk(
    client: AsyncGroq,
    model: str,
    transcript_chunk: List[Dict],
    chunk_index: int = 0,
) -> str:
    """Generate a fast summary outline."""
    
    formatted_transcript = _format_transcript_for_prompt(
        transcript_chunk, max_chars=MAX_CHARS_PER_CHUNK
    )

    system_prompt = (
        "You are an expert at creating concise study outlines. "
        "Be brief, clear, and hierarchical."
    )

    part_note = f" (Part {chunk_index + 1})" if chunk_index > 0 else ""

    user_prompt = f"""Create a summary outline{part_note} from this lecture transcript.

Format ONLY as:
- ## Main Topic [timestamp]
- ### Subtopic
  - Key point 1
  - Key point 2

NO prose, ONLY hierarchical outline.

Transcript:
{formatted_transcript}"""

    return await _groq_stream_with_fallback(
        client,
        model=model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.3,
        max_tokens=1536,  # even tighter for outline-only output
    )



async def generate_notes(transcript: List[Dict], emphasis_segments: List[Dict]) -> str:
    """
    Generate study notes from the full lecture transcript.

    Uses NOTES_MODEL (lightweight) to spread token budget across separate limits.

    Strategy:
      • Lectures < 10k chars : Full detailed notes (single chunk)
      • Lectures >= 10k chars: Split into 10-minute chunks
      • Lectures >= 60 min   : Detailed notes (first 60m) + summary outline (rest)
    """
    client = AsyncGroq(api_key=get_settings().groq_api_key)
    model = NOTES_MODEL

    cutoff_seconds = DETAILED_NOTES_CUTOFF_MINUTES * 60
    detailed_chunks = []
    outline_chunks = []

    for seg in transcript:
        if seg["start"] < cutoff_seconds:
            detailed_chunks.append(seg)
        else:
            outline_chunks.append(seg)

    total_text = " ".join(seg["text"] for seg in transcript)
    if len(total_text) < MAX_CHARS_PER_CHUNK:
        return await _generate_detailed_notes_chunk(
            client, model, transcript, emphasis_segments, 0
        )

    all_sections = []

    if detailed_chunks:
        chunks = _chunk_transcript(detailed_chunks, chunk_minutes=CHUNK_MINUTES)
        for i, chunk in enumerate(chunks):
            section = await _generate_detailed_notes_chunk(
                client, model, chunk, emphasis_segments, i
            )
            all_sections.append(section)

    if outline_chunks:
        all_sections.append(
            "\n\n---\n\n## Summary Outline (Remaining Lecture Content)\n\n"
            "The following sections are presented as a summary outline due to lecture length. "
            "For more detail, refer to the full video.\n"
        )

        chunks = _chunk_transcript(outline_chunks, chunk_minutes=CHUNK_MINUTES)
        for i, chunk in enumerate(chunks):
            section = await _generate_summary_outline_chunk(
                client, model, chunk, i + len(detailed_chunks)
            )
            all_sections.append(section)

    return "\n\n".join(all_sections)