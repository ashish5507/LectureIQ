"""
LectureIQ — Question Generator Service
Generates exam questions from the lecture's emphasis segments using Groq.
Supports both standard questions and exam-style questions (past papers).

Optimisations applied:
  • Token Slasher  — both generators use ONLY the top-15 emphasis segments.
                     Full transcript excluded. Notes generation is unchanged.
  • Shared parser  — uses utils.parsers.parse_json_array (no duplication).
  • Catch & Reroute — all Groq calls go through groq_chat() which falls back
                      to mixtral-8x7b-32768 on a 429.
"""

from typing import List, Dict, Union
from groq import AsyncGroq
from config import get_settings
from utils.groq_client import groq_chat
from utils.parsers import parse_json_array



def _format_timestamp(seconds: float) -> str:
    minutes = int(seconds // 60)
    secs = int(seconds % 60)
    return f"{minutes:02d}:{secs:02d}"


def _format_emphasis_for_prompt(emphasis_segments: List[Dict], top_n: int = 15) -> str:
    if not emphasis_segments:
        return "No particularly emphasized segments detected."
    top = sorted(emphasis_segments, key=lambda x: x["emphasis_score"], reverse=True)[:top_n]
    lines = [
        f"[{_format_timestamp(seg['start'])}] (emphasis: {seg['emphasis_score']}) {seg['text']}"
        for seg in top
    ]
    return "\n".join(lines)



async def _generate_standard_questions(
    client: AsyncGroq,
    model: str,
    emphasis: str,
) -> List[Dict]:
    system_prompt = (
        "You are an experienced university professor "
        "who writes fair but challenging exam questions."
    )

    user_prompt = f"""Generate exam questions based on the professor's key lecture moments below.

These segments are the most important material the professor stressed.

Generate exactly:
- 5 multiple choice questions (4 options each, one correct)
- 4 short answer questions (model answers 2-4 sentences each)
- 2 long answer questions (outline of ideal answer)

Return ONLY a valid JSON array, no preamble or trailing text:
[{{
  "type": "mcq",
  "question": "...",
  "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
  "correct_answer": "A",
  "model_answer": "...",
  "topic": "...",
  "source_timestamp": "12:34",
  "difficulty": "easy"
}}]

Professor's emphasized segments (only source material):
{emphasis}"""

    response = await groq_chat(
        client=client,
        model=model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.4,
        max_tokens=4096,
    )
    return parse_json_array(response.choices[0].message.content)


async def _generate_exam_style_questions(
    client: AsyncGroq,
    model: str,
    emphasis: str,
    exam_papers: str,
) -> List[Dict]:
    system_prompt = (
        "You are an experienced university professor "
        "who writes fair but challenging exam questions."
    )

    user_prompt = f"""Generate exam questions that match the style of the professor's past papers.

Use past papers to determine question style, format, and difficulty level.
Use emphasized lecture segments as the content source for every question.

Generate exactly:
- 5 multiple choice questions
- 4 short answer questions
- 2 long answer questions

Return ONLY a valid JSON array, no preamble or trailing text:
[{{
  "type": "mcq",
  "question": "...",
  "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
  "correct_answer": "A",
  "model_answer": "...",
  "topic": "...",
  "source_timestamp": "12:34",
  "difficulty": "medium"
}}]

Past exam papers (style reference only):
{exam_papers}

Professor's emphasized segments (content source for all questions):
{emphasis}"""

    response = await groq_chat(
        client=client,
        model=model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.4,
        max_tokens=4096,
    )
    return parse_json_array(response.choices[0].message.content)



async def generate_questions(
    transcript: List[Dict],            # kept for API compat — not used in prompts
    emphasis_segments: List[Dict],
    exam_papers_context: str = "",
) -> Union[List[Dict], Dict[str, List[Dict]]]:
    """
    Generate exam questions from the lecture.

    Only the top-15 emphasis segments are sent to the model.
    Notes generation (notes_generator.py) is completely separate
    and still uses the full transcript — this function does not touch it.

    Returns a flat list if no exam papers, or a dict with "standard" and
    "exam_style" keys if past papers were provided.
    """
    settings = get_settings()
    client = AsyncGroq(api_key=settings.groq_api_key)
    formatted_emphasis = _format_emphasis_for_prompt(emphasis_segments)

    standard_questions = await _generate_standard_questions(
        client=client,
        model=settings.groq_model,
        emphasis=formatted_emphasis,
    )

    if not exam_papers_context:
        return standard_questions

    exam_style_questions = await _generate_exam_style_questions(
        client=client,
        model=settings.groq_model,
        emphasis=formatted_emphasis,
        exam_papers=exam_papers_context[:4000],
    )

    return {
        "standard": standard_questions,
        "exam_style": exam_style_questions,
    }