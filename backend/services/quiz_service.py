"""
LectureIQ — Quiz Service
Generates 10 multiple-choice quiz questions using Groq.

Optimisations applied:
  • Token Slasher  — prompt uses ONLY the top-15 emphasis segments.
                     Full transcript excluded (~90% token reduction).
  • Shared parser  — uses utils.parsers.parse_json_array (no duplication).
  • Catch & Reroute — all Groq calls go through groq_chat() which falls back
                      to mixtral-8x7b-32768 on a 429.
"""

from typing import List, Dict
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


async def generate_quiz_questions(
    transcript: List[Dict],        # kept for API compat — not used in prompt
    emphasis_segments: List[Dict],
) -> List[Dict]:
    """
    Generate 10 MCQ quiz questions from the top-15 emphasis segments only.
    Full transcript is intentionally excluded to stay within Groq TPM limits.
    """
    settings = get_settings()
    client = AsyncGroq(api_key=settings.groq_api_key)
    formatted_emphasis = _format_emphasis_for_prompt(emphasis_segments)

    system_prompt = (
        "You are an experienced educator creating an interactive quiz "
        "to help students test their understanding of a lecture."
    )

    user_prompt = f"""Create 10 multiple-choice quiz questions from the professor's key lecture moments below.

Requirements:
- Each question has exactly 4 options (A, B, C, D)
- Cover all major topics present in the segments
- Mix difficulty: 3 easy, 5 medium, 2 hard
- Base every question directly on an emphasized segment
- Include a brief explanation for why the correct answer is right
- Use the segment timestamp as source_timestamp

Return ONLY a valid JSON array, no preamble or trailing text:
[{{
  "question": "...",
  "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
  "correct_answer": "B",
  "explanation": "This is correct because...",
  "topic": "...",
  "source_timestamp": "12:34",
  "difficulty": "medium"
}}]

Professor's emphasized segments (only source material):
{formatted_emphasis}"""

    response = await groq_chat(
        client=client,
        model=settings.groq_model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.4,
        max_tokens=4096,
    )
    return parse_json_array(response.choices[0].message.content)