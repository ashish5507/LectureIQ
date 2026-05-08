"""
LectureIQ — Audio Extractor Service
Handles audio extraction from YouTube URLs (via yt-dlp) and
video files (via ffmpeg). Returns a path to the extracted audio file.

Fix applied:
  • Dynamic timeout — instead of a hardcoded 3-minute limit, we first probe
    the video duration (takes ~5 s), then calculate:

        timeout = max(300, duration_seconds * 2)

    i.e. at least 5 minutes, or 2× the video length — whichever is larger.
    A 1-hour lecture gets a 7,200-second (2-hour) window to download + convert.
    The previous 3-minute cap was simply too small for long videos.
"""

import os
import json
import uuid
import asyncio
from pathlib import Path
from config import get_settings



_MIN_TIMEOUT = 300          # 5 minutes

_DURATION_MULTIPLIER = 2


def _calculate_timeout(duration_seconds: float) -> int:
    """Return a sensible timeout in seconds for a video of the given duration."""
    return max(_MIN_TIMEOUT, int(duration_seconds * _DURATION_MULTIPLIER))



def _build_ytdlp_cmd(url: str, output_path: str, extra_args: list = None) -> list:
    """Build the base yt-dlp download command."""
    cmd = [
        "yt-dlp",
        "--no-playlist",
        "--extract-audio",
        "--audio-format", "wav",
        "--audio-quality", "0",
        "--postprocessor-args", "ffmpeg:-ar 16000 -ac 1",
        "--output", output_path.replace(".wav", ".%(ext)s"),
        "--quiet",
        "--no-warnings",
    ]
    if extra_args:
        cmd.extend(extra_args)
    cmd.append(url)
    return cmd


def _find_output_file(output_path: str) -> str | None:
    """Find the actual output file yt-dlp produced (extension may vary)."""
    if os.path.exists(output_path):
        return output_path
    base_dir = os.path.dirname(output_path)
    base_name = os.path.basename(output_path).replace(".wav", "")
    for f in os.listdir(base_dir):
        if f.startswith(base_name):
            return os.path.join(base_dir, f)
    return None


async def _run_ytdlp(cmd: list, timeout: int) -> tuple[int, str]:
    """
    Run a yt-dlp command and return (returncode, stderr).

    timeout: caller-supplied value — use _calculate_timeout() for downloads.
    """
    process = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    try:
        stdout, stderr = await asyncio.wait_for(
            process.communicate(), timeout=timeout
        )
        return process.returncode, stderr.decode("utf-8", errors="replace").strip()
    except asyncio.TimeoutError:
        process.kill()
        await process.communicate()   # drain buffers so the process exits cleanly
        minutes = timeout // 60
        return -1, f"yt-dlp timed out after {minutes} minutes"


async def _probe_duration(url: str) -> float:
    """
    Quickly fetch the video duration (in seconds) without downloading it.

    Uses yt-dlp --dump-json which only reads metadata — typically completes
    in 3-10 seconds even for long videos. Returns 0.0 on failure so callers
    fall back to _MIN_TIMEOUT gracefully.
    """
    cmd = [
        "yt-dlp",
        "--dump-json",
        "--no-playlist",
        "--quiet",
        "--no-warnings",
        url,
    ]
    process = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )
    try:
        stdout, stderr = await asyncio.wait_for(
            process.communicate(), timeout=30   # metadata fetch should be fast
        )
        if process.returncode == 0:
            info = json.loads(stdout.decode("utf-8", errors="replace"))
            return float(info.get("duration") or 0)
    except (asyncio.TimeoutError, json.JSONDecodeError, Exception):
        pass

    return 0.0



async def extract_audio(source: dict) -> str:
    """
    Extract audio from the given source.

    Args:
        source: Dictionary with keys:
            - type: "url" or "file"
            - url: YouTube or video URL (when type is "url")
            - path: Local file path (when type is "file")
            - category: "video" or "audio" (when type is "file")

    Returns:
        Absolute path to the extracted audio file (WAV format).
    """
    settings = get_settings()
    temp_dir = Path(settings.temp_dir) / "audio"
    temp_dir.mkdir(parents=True, exist_ok=True)

    output_path = str(temp_dir / f"{uuid.uuid4().hex}.wav")

    if source["type"] == "url":
        return await _extract_from_url(source["url"], output_path)
    elif source["type"] == "file":
        if source.get("category") == "audio":
            return await _convert_to_wav(source["path"], output_path)
        else:
            return await _extract_from_video(source["path"], output_path)
    else:
        raise ValueError(f"Unknown source type: {source['type']}")



async def _extract_from_url(url: str, output_path: str) -> str:
    """
    Download and extract audio from a YouTube URL.

    Step 1: Probe video duration (fast, ~5 s).
    Step 2: Calculate an appropriate timeout from the duration.
    Step 3: Try download strategies in order — bail early on success.

    Strategies:
      1. No cookies         — works for most public videos
      2. Firefox cookies    — handles age-restricted / sign-in-required
      3. Chrome cookies
      4. Chromium cookies
      5. cookies.txt file   — manual export fallback
    """
    duration = await _probe_duration(url)
    timeout = _calculate_timeout(duration)

    cmd = _build_ytdlp_cmd(url, output_path)
    returncode, stderr = await _run_ytdlp(cmd, timeout=timeout)

    if returncode == 0:
        result = _find_output_file(output_path)
        if result:
            return result

    bot_detected = any(kw in stderr.lower() for kw in ("sign in", "bot", "cookies", "403"))

    if bot_detected:
        for browser in ("firefox", "chrome", "chromium"):
            cmd = _build_ytdlp_cmd(
                url, output_path,
                extra_args=["--cookies-from-browser", browser],
            )
            returncode, stderr = await _run_ytdlp(cmd, timeout=timeout)

            if returncode == 0:
                result = _find_output_file(output_path)
                if result:
                    return result

        cookies_file = Path(__file__).parent.parent / "cookies.txt"
        if cookies_file.exists():
            cmd = _build_ytdlp_cmd(
                url, output_path,
                extra_args=["--cookies", str(cookies_file)],
            )
            returncode, stderr = await _run_ytdlp(cmd, timeout=timeout)

            if returncode == 0:
                result = _find_output_file(output_path)
                if result:
                    return result

        raise RuntimeError(
            "YouTube is blocking this download. To fix this:\n"
            "1. Open Firefox or Chrome and sign in to YouTube\n"
            "2. Restart the backend server\n"
            "3. Try again — the server will use your browser's cookies automatically.\n"
            f"Technical details: {stderr[-300:]}"
        )

    raise RuntimeError(f"yt-dlp failed: {stderr[-500:]}")



async def _extract_from_video(video_path: str, output_path: str) -> str:
    """
    Extract audio from a video file using ffmpeg.
    Outputs a 16 kHz mono WAV file optimised for Whisper.

    Timeout scales with file size: 10 MB/s processing rate assumption,
    minimum 5 minutes. Large uploaded files can be several GB.
    """
    file_size_bytes = os.path.getsize(video_path) if os.path.exists(video_path) else 0
    estimated_seconds = max(_MIN_TIMEOUT, (file_size_bytes / (10 * 1024 * 1024)) * 2)
    timeout = int(estimated_seconds)

    cmd = [
        "ffmpeg",
        "-i", video_path,
        "-vn",
        "-acodec", "pcm_s16le",
        "-ar", "16000",
        "-ac", "1",
        "-y",
        output_path,
    ]

    process = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )

    try:
        stdout, stderr = await asyncio.wait_for(
            process.communicate(), timeout=timeout
        )
    except asyncio.TimeoutError:
        process.kill()
        await process.communicate()
        raise RuntimeError(
            f"ffmpeg timed out extracting audio from video file "
            f"(file size: {file_size_bytes / 1024 / 1024:.1f} MB, "
            f"timeout: {timeout // 60} min). "
            "Try uploading a shorter lecture or a direct audio file."
        )

    if process.returncode != 0:
        err = stderr.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"ffmpeg failed to extract audio: {err[-300:]}")

    if not os.path.exists(output_path):
        raise RuntimeError("ffmpeg ran successfully but produced no output file.")

    return output_path


async def _convert_to_wav(audio_path: str, output_path: str) -> str:
    """
    Convert an uploaded audio file to 16 kHz mono WAV for Whisper.
    Same dynamic timeout logic as _extract_from_video.
    """
    file_size_bytes = os.path.getsize(audio_path) if os.path.exists(audio_path) else 0
    timeout = max(_MIN_TIMEOUT, int((file_size_bytes / (10 * 1024 * 1024)) * 2))

    cmd = [
        "ffmpeg",
        "-i", audio_path,
        "-acodec", "pcm_s16le",
        "-ar", "16000",
        "-ac", "1",
        "-y",
        output_path,
    ]

    process = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=asyncio.subprocess.PIPE,
        stderr=asyncio.subprocess.PIPE,
    )

    try:
        stdout, stderr = await asyncio.wait_for(
            process.communicate(), timeout=timeout
        )
    except asyncio.TimeoutError:
        process.kill()
        await process.communicate()
        raise RuntimeError(
            f"ffmpeg timed out converting audio file "
            f"(timeout: {timeout // 60} min). "
            "Try uploading a shorter file."
        )

    if process.returncode != 0:
        err = stderr.decode("utf-8", errors="replace").strip()
        raise RuntimeError(f"ffmpeg failed to convert audio: {err[-300:]}")

    if not os.path.exists(output_path):
        raise RuntimeError("ffmpeg ran successfully but produced no output file.")

    return output_path