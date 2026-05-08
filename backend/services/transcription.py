"""
LectureIQ — Transcription Service
Handles audio transcription using Groq's Whisper API (free).
Includes YouTube transcript caching to avoid redundant API calls.
"""

import os
from typing import List, Dict, Optional
from groq import AsyncGroq
from config import get_settings
from database import get_supabase_client


async def transcribe_audio(audio_path: str) -> List[Dict]:
    """
    Transcribe an audio file using Groq's Whisper API.
    
    Args:
        audio_path: Path to the audio file (WAV, MP3, etc.)
    
    Returns:
        List of transcript segments, each with:
        - text: The transcribed text
        - start: Start time in seconds
        - end: End time in seconds
        - confidence: Confidence score (if available)
    """
    settings = get_settings()
    client = AsyncGroq(api_key=settings.groq_api_key)

    file_size = os.path.getsize(audio_path)
    max_size = 25 * 1024 * 1024  # 25MB Groq Whisper limit

    if file_size > max_size:
        return await _transcribe_large_file(client, audio_path)

    with open(audio_path, "rb") as audio_file:
        response = await client.audio.transcriptions.create(
            file=(os.path.basename(audio_path), audio_file),
            model="whisper-large-v3",
            response_format="verbose_json",
            timestamp_granularities=["segment"],
        )

    segments = []
    if hasattr(response, "segments") and response.segments:
        for seg in response.segments:
            segments.append({
                "text": seg.get("text", "").strip() if isinstance(seg, dict) else seg.text.strip(),
                "start": seg.get("start", 0) if isinstance(seg, dict) else seg.start,
                "end": seg.get("end", 0) if isinstance(seg, dict) else seg.end,
                "confidence": seg.get("avg_logprob", None) if isinstance(seg, dict) else getattr(seg, "avg_logprob", None),
            })
    elif hasattr(response, "text") and response.text:
        segments.append({
            "text": response.text.strip(),
            "start": 0.0,
            "end": getattr(response, "duration", 0.0) or 0.0,
            "confidence": None,
        })

    return segments


async def _transcribe_large_file(client: AsyncGroq, audio_path: str) -> List[Dict]:
    """
    Handle transcription of files larger than 25MB by splitting into chunks
    using ffmpeg and transcribing each chunk separately.
    """
    import asyncio
    import uuid
    import shutil
    from pathlib import Path

    settings = get_settings()
    temp_dir = Path(settings.temp_dir) / "chunks" / uuid.uuid4().hex
    temp_dir.mkdir(parents=True, exist_ok=True)

    chunk_duration = 600  # 10 minutes per chunk

    probe_cmd = [
        "ffprobe", "-v", "quiet",
        "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1",
        audio_path,
    ]
    process = await asyncio.create_subprocess_exec(
        *probe_cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    stdout, _ = await process.communicate()
    total_duration = float(stdout.decode().strip())

    chunks = []
    offset = 0
    chunk_idx = 0

    while offset < total_duration:
        chunk_path = str(temp_dir / f"chunk_{chunk_idx:04d}.wav")

        split_cmd = [
            "ffmpeg", "-i", audio_path,
            "-ss", str(offset),
            "-t", str(chunk_duration),
            "-acodec", "pcm_s16le",
            "-ar", "16000", "-ac", "1",
            "-y", chunk_path,
        ]
        process = await asyncio.create_subprocess_exec(
            *split_cmd,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        await process.communicate()

        if os.path.exists(chunk_path):
            chunks.append((chunk_path, offset))

        offset += chunk_duration
        chunk_idx += 1

    all_segments = []
    for chunk_path, time_offset in chunks:
        with open(chunk_path, "rb") as audio_file:
            response = await client.audio.transcriptions.create(
                file=(os.path.basename(chunk_path), audio_file),
                model="whisper-large-v3",
                response_format="verbose_json",
                timestamp_granularities=["segment"],
            )

        if hasattr(response, "segments") and response.segments:
            for seg in response.segments:
                seg_data = {
                    "text": seg.get("text", "").strip() if isinstance(seg, dict) else seg.text.strip(),
                    "start": (seg.get("start", 0) if isinstance(seg, dict) else seg.start) + time_offset,
                    "end": (seg.get("end", 0) if isinstance(seg, dict) else seg.end) + time_offset,
                    "confidence": seg.get("avg_logprob", None) if isinstance(seg, dict) else getattr(seg, "avg_logprob", None),
                }
                all_segments.append(seg_data)

        try:
            os.remove(chunk_path)
        except OSError:
            pass

    try:
        shutil.rmtree(str(temp_dir))
    except OSError:
        pass

    return all_segments


async def get_cached_transcript(youtube_id: str) -> Optional[List[Dict]]:
    """
    Check if a transcript is already cached for a YouTube video.
    Returns the cached transcript segments or None if not cached.
    """
    try:
        db = get_supabase_client()
        result = db.table("transcript_cache")\
            .select("transcript")\
            .eq("youtube_id", youtube_id)\
            .single()\
            .execute()

        if result.data and result.data.get("transcript"):
            return result.data["transcript"]
    except Exception:
        pass

    return None