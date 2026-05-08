"""
LectureIQ — SSE (Server-Sent Events) Helper
Provides utilities for streaming real-time progress updates to the frontend
during lecture processing. Uses asyncio queues for thread-safe communication.
"""

import asyncio
import json
import time
from typing import AsyncGenerator, Dict, Any
from collections import defaultdict



_progress_subscribers: Dict[str, list] = defaultdict(list)
_progress_history: Dict[str, list] = defaultdict(list)


def get_progress_history(lecture_id: str) -> list:
    """Return all progress events that have already been emitted for a lecture."""
    return list(_progress_history.get(lecture_id, []))


async def publish_progress(lecture_id: str, step: str, status: str, message: str):
    """
    Publish a progress event to all subscribers of a given lecture.
    Called by the processing pipeline as each step starts/completes.
    """
    event = {
        "step": step,
        "status": status,
        "message": message,
        "timestamp": time.time(),
    }

    _progress_history[lecture_id].append(event)

    dead_queues = []
    for queue in _progress_subscribers[lecture_id]:
        try:
            queue.put_nowait(event)
        except asyncio.QueueFull:
            dead_queues.append(queue)

    for q in dead_queues:
        _progress_subscribers[lecture_id].remove(q)


async def subscribe_progress(lecture_id: str) -> AsyncGenerator[str, None]:
    """
    Generator that yields SSE-formatted events for a lecture's processing progress.
    The frontend connects to this via EventSource.
    """
    queue: asyncio.Queue = asyncio.Queue(maxsize=100)
    _progress_subscribers[lecture_id].append(queue)

    try:
        for event in get_progress_history(lecture_id):
            yield format_sse_event(event)

        while True:
            try:
                event = await asyncio.wait_for(queue.get(), timeout=30.0)
                yield format_sse_event(event)

                if event.get("status") in ("ready", "error"):
                    break
            except asyncio.TimeoutError:
                yield ": keepalive\n\n"

    finally:
        if queue in _progress_subscribers[lecture_id]:
            _progress_subscribers[lecture_id].remove(queue)

        if not _progress_subscribers[lecture_id]:
            _progress_history.pop(lecture_id, None)


def format_sse_event(data: Dict[str, Any]) -> str:
    """Format a dictionary as an SSE event string."""
    json_data = json.dumps(data)
    return f"data: {json_data}\n\n"


def cleanup_lecture_progress(lecture_id: str):
    """Remove all progress data for a lecture (called after processing completes)."""
    _progress_subscribers.pop(lecture_id, None)
