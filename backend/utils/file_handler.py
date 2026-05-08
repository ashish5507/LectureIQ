"""
LectureIQ — File Handler
Utilities for managing uploaded files: saving to temp directories,
validating file types/sizes, and cleanup.
"""

import os
import uuid
import shutil
import aiofiles
from pathlib import Path
from fastapi import UploadFile, HTTPException
from config import get_settings

ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".mov", ".mkv"}
ALLOWED_AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a"}
ALLOWED_MEDIA_EXTENSIONS = ALLOWED_VIDEO_EXTENSIONS | ALLOWED_AUDIO_EXTENSIONS
ALLOWED_DOCUMENT_EXTENSIONS = {".pdf", ".docx", ".txt"}


def get_temp_dir() -> Path:
    """Get or create the temporary directory for file uploads."""
    settings = get_settings()
    temp_dir = Path(settings.temp_dir)
    temp_dir.mkdir(parents=True, exist_ok=True)
    return temp_dir


def validate_media_file(filename: str, file_size: int = 0) -> str:
    """
    Validate that a file is an allowed media type and within size limits.
    Returns the file extension if valid, raises HTTPException otherwise.
    """
    settings = get_settings()
    ext = Path(filename).suffix.lower()

    if ext not in ALLOWED_MEDIA_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_MEDIA_EXTENSIONS))}"
        )

    max_bytes = settings.max_upload_size_mb * 1024 * 1024
    if file_size > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"File too large. Maximum size: {settings.max_upload_size_mb}MB"
        )

    return ext


def validate_document_file(filename: str) -> str:
    """
    Validate that a file is an allowed document type.
    Returns the file extension if valid, raises HTTPException otherwise.
    """
    ext = Path(filename).suffix.lower()

    if ext not in ALLOWED_DOCUMENT_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported document type '{ext}'. Allowed: {', '.join(sorted(ALLOWED_DOCUMENT_EXTENSIONS))}"
        )

    return ext


def get_file_category(filename: str) -> str:
    """Determine if a file is video, audio, or document based on extension."""
    ext = Path(filename).suffix.lower()

    if ext in ALLOWED_VIDEO_EXTENSIONS:
        return "video"
    elif ext in ALLOWED_AUDIO_EXTENSIONS:
        return "audio"
    elif ext in ALLOWED_DOCUMENT_EXTENSIONS:
        return "document"
    else:
        return "unknown"


async def save_upload_file(upload_file: UploadFile, subfolder: str = "") -> str:
    """
    Save an uploaded file to the temp directory with a unique name.
    Returns the absolute path to the saved file.
    """
    temp_dir = get_temp_dir()

    if subfolder:
        save_dir = temp_dir / subfolder
        save_dir.mkdir(parents=True, exist_ok=True)
    else:
        save_dir = temp_dir

    ext = Path(upload_file.filename).suffix.lower()
    unique_name = f"{uuid.uuid4().hex}{ext}"
    file_path = save_dir / unique_name

    async with aiofiles.open(file_path, "wb") as f:
        while True:
            chunk = await upload_file.read(1024 * 1024)  # 1MB chunks
            if not chunk:
                break
            await f.write(chunk)

    return str(file_path)


async def read_document_content(file_path: str) -> str:
    """
    Read the text content of a document file.
    Supports .txt files directly. For .pdf and .docx, extracts text.
    """
    ext = Path(file_path).suffix.lower()

    if ext == ".txt":
        async with aiofiles.open(file_path, "r", encoding="utf-8", errors="replace") as f:
            return await f.read()

    elif ext == ".pdf":
        return _extract_pdf_text(file_path)

    elif ext == ".docx":
        return _extract_docx_text(file_path)

    return ""


def _extract_pdf_text(file_path: str) -> str:
    """Extract text from a PDF file using a simple byte-level reader."""
    try:
        import subprocess
        result = subprocess.run(
            ["pdftotext", "-layout", file_path, "-"],
            capture_output=True, text=True, timeout=30
        )
        if result.returncode == 0:
            return result.stdout
    except (FileNotFoundError, subprocess.TimeoutExpired):
        pass

    try:
        with open(file_path, "rb") as f:
            content = f.read()
        text_parts = []
        i = 0
        while i < len(content):
            if content[i:i+1] == b"(":
                j = i + 1
                depth = 1
                while j < len(content) and depth > 0:
                    if content[j:j+1] == b"(" and content[j-1:j] != b"\\":
                        depth += 1
                    elif content[j:j+1] == b")" and content[j-1:j] != b"\\":
                        depth -= 1
                    j += 1
                text_parts.append(content[i+1:j-1].decode("latin-1", errors="replace"))
                i = j
            else:
                i += 1
        return " ".join(text_parts)
    except Exception:
        return ""


def _extract_docx_text(file_path: str) -> str:
    """Extract text from a DOCX file by reading the XML content."""
    import zipfile
    import xml.etree.ElementTree as ET

    try:
        with zipfile.ZipFile(file_path, "r") as z:
            with z.open("word/document.xml") as f:
                tree = ET.parse(f)

        namespace = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
        paragraphs = []
        for para in tree.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}p"):
            texts = []
            for t_elem in para.iter("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t"):
                if t_elem.text:
                    texts.append(t_elem.text)
            if texts:
                paragraphs.append("".join(texts))

        return "\n".join(paragraphs)
    except Exception:
        return ""


def cleanup_file(file_path: str):
    """Remove a temporary file if it exists."""
    try:
        if os.path.exists(file_path):
            os.remove(file_path)
    except OSError:
        pass


def cleanup_directory(dir_path: str):
    """Remove a temporary directory and all its contents."""
    try:
        if os.path.exists(dir_path):
            shutil.rmtree(dir_path)
    except OSError:
        pass
