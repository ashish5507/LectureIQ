"""
LectureIQ — Groq Client Utility
Wraps Groq API calls with an automatic 429 Rate Limit fallback.

Primary model  : llama-3.3-70b-versatile  (set in config / .env)
Fallback model : llama-3.1-8b-instant     (kicked in only on 429)
"""

import logging
from groq import AsyncGroq, RateLimitError
from groq.types.chat import ChatCompletion

logger = logging.getLogger(__name__)

FALLBACK_MODEL = "llama-3.1-8b-instant"


async def groq_chat(
    client: AsyncGroq,
    model: str,
    messages: list,
    temperature: float = 0.4,
    max_tokens: int = 4096,
) -> ChatCompletion:
    """
    Call Groq chat completions with an automatic fallback on 429.

    If the primary model returns a RateLimitError the *exact same prompt*
    is immediately retried on FALLBACK_MODEL — no extra sleep needed.
    """
    try:
        return await client.chat.completions.create(
            model=model,
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
        )
    except RateLimitError:
        logger.warning(
            "Groq 429 on model '%s' — rerouting to fallback '%s'",
            model,
            FALLBACK_MODEL,
        )
        return await client.chat.completions.create(
            model=FALLBACK_MODEL,
            messages=messages,
            temperature=temperature,
            max_tokens=max_tokens,
        )