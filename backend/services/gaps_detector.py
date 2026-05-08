"""
LectureIQ — Gaps Detector Service
Compares professor's emphasized points against the student's notes
to identify missed concepts using Groq.
"""

import json
import re
from typing import List, Dict, Optional
from groq import AsyncGroq
from config import get_settings


def _format_timestamp(seconds: float) -> str:
    """Convert seconds to MM:SS format."""
    minutes = int(seconds // 60)
    secs = int(seconds % 60)
    return f"{minutes:02d}:{secs:02d}"


def _format_emphasis_for_prompt(emphasis_segments: List[Dict]) -> str:
    """Format emphasis segments for the gaps analysis prompt."""
    if not emphasis_segments:
        return "No emphasized segments detected."

    lines = []
    significant = [s for s in emphasis_segments if s.get("emphasis_score", 0) >= 0.3]
    if not significant:
        significant = emphasis_segments[:20]

    for seg in significant:
        ts = _format_timestamp(seg["start"])
        score = seg.get("emphasis_score", 0)
        lines.append(f"[{ts}] (emphasis: {score}) {seg['text']}")

    return "\n".join(lines)


def _parse_json_response(text: str) -> List[Dict]:
    """Parse JSON array from LLM response."""
    text = text.strip()
    json_match = re.search(r'```(?:json)?\s*(\[[\s\S]*?\])\s*```', text)
    if json_match:
        text = json_match.group(1)
    else:
        array_match = re.search(r'\[[\s\S]*\]', text)
        if array_match:
            text = array_match.group(0)

    try:
        parsed = json.loads(text)
        return parsed if isinstance(parsed, list) else [parsed]
    except json.JSONDecodeError:
        text = text.replace("'", '"')
        text = re.sub(r',\s*}', '}', text)
        text = re.sub(r',\s*\]', ']', text)
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            return []


async def detect_gaps(emphasis_segments: List[Dict], user_notes: str) -> List[Dict]:
    """
    Compare professor's emphasized points against the student's notes
    to identify missed or underdeveloped concepts.
    
    Args:
        emphasis_segments: List of segments the professor emphasized
        user_notes: The student's notes as plain text
    
    Returns:
        List of gap items with missed concept, quote, timestamp,
        exam relevance, and importance reason
    """
    settings = get_settings()
    client = AsyncGroq(api_key=settings.groq_api_key)

    formatted_emphasis = _format_emphasis_for_prompt(emphasis_segments)

    system_prompt = """You are a study coach analyzing what a student missed."""

    user_prompt = f"""Compare the professor's emphasized points against the student's notes.

Find concepts the professor clearly stressed that are missing or underdeveloped in the student's notes.

Return as valid JSON array:
[{{
  "missed_concept": "one sentence description of what was missed",
  "lecture_quote": "exact quote from the transcript where this was explained",
  "timestamp": "23:45",
  "exam_relevance": "high" | "medium" | "low",
  "importance_reason": "one sentence why this matters for the exam"
}}]

Only include genuinely missed or poorly covered concepts. Do not include concepts that the student adequately covered.
If the student's notes are comprehensive and cover everything, return an empty array [].
Order by exam relevance (high first, then medium, then low).

Professor's emphasized segments:
{formatted_emphasis}

Student's notes:
{user_notes}"""

    response = await client.chat.completions.create(
        model=settings.groq_model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt},
        ],
        temperature=0.3,
        max_tokens=4000,
    )

    return _parse_json_response(response.choices[0].message.content)
