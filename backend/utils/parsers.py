"""
LectureIQ — Shared Parsers
Centralised parsing utilities used across services.

Previously _parse_json_response was copy-pasted in both quiz_service.py
and question_generator.py. A single bug fix now propagates everywhere.
"""

import json
import re
from typing import List, Dict


def parse_json_array(text: str) -> List[Dict]:
    """
    Robustly parse a JSON array out of a Groq response.

    Handles:
      - Clean JSON arrays returned directly
      - Arrays wrapped in ```json ... ``` fences
      - Single-quoted keys/values (common Groq quirk)
      - Trailing commas before } or ]
      - Objects returned instead of arrays (wraps them)

    Returns an empty list if parsing fails entirely — callers should
    treat an empty list as a soft error and log accordingly.
    """
    text = text.strip()

    fenced = re.search(r'```(?:json)?\s*(\[[\s\S]*?\])\s*```', text)
    if fenced:
        text = fenced.group(1)
    else:
        array_match = re.search(r'\[[\s\S]*\]', text)
        if array_match:
            text = array_match.group(0)

    try:
        parsed = json.loads(text)
        return parsed if isinstance(parsed, list) else [parsed]
    except json.JSONDecodeError:
        pass

    text = text.replace("'", '"')
    text = re.sub(r',\s*}', '}', text)
    text = re.sub(r',\s*\]', ']', text)

    try:
        parsed = json.loads(text)
        return parsed if isinstance(parsed, list) else [parsed]
    except json.JSONDecodeError:
        return []