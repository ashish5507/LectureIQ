"""
LectureIQ — Lectures Router (pipeline section patch)
Only the run_processing_pipeline function is changed here.

Optimisation applied:
  • Static sleeps reduced from 4 s → 1 s between Groq calls.
    Previously the 4-second gaps were a blunt workaround for 429s.
    Now that groq_chat() catches and reroutes 429s instantly, sleeping
    4 seconds every time is just dead latency. We keep a 1-second courtesy
    gap so we're not hammering Groq with back-to-back calls.
  • Everything else (routes, file handling, SSE) is unchanged.
"""

import asyncio
import uuid
import re
import traceback
from datetime import datetime
from fastapi import APIRouter, HTTPException, Request, UploadFile, File, Form, BackgroundTasks
from fastapi.responses import StreamingResponse, FileResponse
from typing import Optional, List

from routers.auth import get_current_user_id
from database import get_supabase_client
from models.lecture import (
    LectureFromURLRequest, LectureTitleUpdateRequest,
    LectureListItem, LectureDetailResponse,
)
from utils.sse import publish_progress, subscribe_progress
from utils.file_handler import (
    save_upload_file, validate_media_file, validate_document_file,
    get_file_category, read_document_content, cleanup_file,
)
from services.audio_extractor import extract_audio
from services.transcription import transcribe_audio, get_cached_transcript
from services.emphasis_detector import detect_emphasis
from services.notes_generator import generate_notes
from services.question_generator import generate_questions
from services.quiz_service import generate_quiz_questions
from services.chat_service import store_transcript_embeddings
from services.gaps_detector import detect_gaps
from services.pdf_generator import generate_lecture_pdf

router = APIRouter(prefix="/api/lectures", tags=["lectures"])


def extract_youtube_id(url: str) -> Optional[str]:
    """Extract the video ID from a YouTube URL."""
    patterns = [
        r'(?:youtube\.com/watch\?v=|youtu\.be/|youtube\.com/embed/)([a-zA-Z0-9_-]{11})',
        r'youtube\.com/shorts/([a-zA-Z0-9_-]{11})',
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    return None


async def run_processing_pipeline(
    lecture_id: str,
    source: dict,
    user_notes_text: Optional[str] = None,
    exam_papers_texts: Optional[List[str]] = None,
):
    """
    Main processing pipeline. Orchestrates audio extraction, transcription,
    emphasis detection, and all LLM generation tasks.

    Sleep between Groq calls is 1 s (down from 4 s).
    Actual 429s are handled inside groq_chat() via instant model reroute —
    sleeping here was never the right fix for rate limits.
    """
    db = get_supabase_client()

    try:
        await publish_progress(lecture_id, "extracting_audio", "in_progress", "Extracting audio from source...")
        audio_path = await extract_audio(source)
        await publish_progress(lecture_id, "extracting_audio", "complete", "Audio extracted successfully")

        await publish_progress(lecture_id, "transcribing", "in_progress", "Transcribing lecture audio...")

        transcript = None
        youtube_id = source.get("youtube_id")
        if youtube_id:
            transcript = await get_cached_transcript(youtube_id)

        if transcript is None:
            transcript = await transcribe_audio(audio_path)
            if youtube_id:
                db.table("transcript_cache").upsert({
                    "youtube_id": youtube_id,
                    "transcript": transcript,
                }).execute()

        duration = int(transcript[-1]["end"]) if transcript else 0
        db.table("lectures").update({
            "transcript_raw": transcript,
            "duration_seconds": duration,
        }).eq("id", lecture_id).execute()

        await publish_progress(lecture_id, "transcribing", "complete", "Transcription complete")

        await publish_progress(lecture_id, "detecting_emphasis", "in_progress", "Analyzing professor's emphasis patterns...")
        emphasis_segments = detect_emphasis(transcript)
        await publish_progress(lecture_id, "detecting_emphasis", "complete", "Emphasis detection complete")

        exam_papers_context = ""
        if exam_papers_texts:
            exam_papers_context = "\n\n---\n\n".join(exam_papers_texts)


        await publish_progress(lecture_id, "generating_notes", "in_progress", "Generating study notes...")
        notes = await generate_notes(transcript, emphasis_segments)
        await publish_progress(lecture_id, "generating_notes", "complete", "Study notes ready")

        await asyncio.sleep(1)

        await publish_progress(lecture_id, "creating_questions", "in_progress", "Creating exam questions...")
        questions = await generate_questions(transcript, emphasis_segments, exam_papers_context)
        await publish_progress(lecture_id, "creating_questions", "complete", "Exam questions generated")

        await asyncio.sleep(1)

        await publish_progress(lecture_id, "building_quiz", "in_progress", "Building quiz questions...")
        quiz_questions = await generate_quiz_questions(transcript, emphasis_segments)
        await publish_progress(lecture_id, "building_quiz", "complete", "Quiz ready")

        await store_transcript_embeddings(lecture_id, transcript)

        gaps_analysis = None
        if user_notes_text:
            await publish_progress(lecture_id, "detecting_gaps", "in_progress", "Analyzing your notes for gaps...")
            await asyncio.sleep(1)
            gaps_analysis = await detect_gaps(emphasis_segments, user_notes_text)
            await publish_progress(lecture_id, "detecting_gaps", "complete", "Gaps analysis complete")

        exam_style_questions = None
        standard_questions = questions
        if exam_papers_context and isinstance(questions, dict):
            standard_questions = questions.get("standard", questions)
            exam_style_questions = questions.get("exam_style")

        db.table("lecture_outputs").upsert({
            "lecture_id": lecture_id,
            "structured_notes": notes,
            "exam_questions": standard_questions if isinstance(standard_questions, list) else questions,
            "exam_style_questions": exam_style_questions,
            "emphasis_segments": [seg if isinstance(seg, dict) else seg for seg in emphasis_segments],
            "gaps_analysis": gaps_analysis,
            "quiz_questions": quiz_questions,
        }).execute()

        db.table("lectures").update({"status": "ready"}).eq("id", lecture_id).execute()
        await publish_progress(lecture_id, "complete", "ready", "Your lecture is ready!")

        if audio_path and "tmp" in audio_path:
            cleanup_file(audio_path)

    except Exception as e:
        error_msg = str(e)
        db.table("lectures").update({
            "status": "error",
            "error_message": error_msg,
        }).eq("id", lecture_id).execute()
        await publish_progress(lecture_id, "error", "error", f"Processing failed: {error_msg}")


@router.post("/from-url")
async def create_lecture_from_url(body: LectureFromURLRequest, request: Request, background_tasks: BackgroundTasks):
    """Create a new lecture from a YouTube or video URL."""
    user_id = get_current_user_id(request)

    youtube_id = extract_youtube_id(body.url)
    source_type = "youtube" if youtube_id else "video_file"
    title = body.title or ("YouTube Lecture" if youtube_id else "Lecture from URL")
    lecture_id = str(uuid.uuid4())

    try:
        db = get_supabase_client()
        db.table("lectures").insert({
            "id": lecture_id,
            "user_id": user_id,
            "title": title,
            "source_type": source_type,
            "source_url": body.url,
            "status": "processing",
            "has_user_notes": bool(body.user_notes),
        }).execute()

        source = {"type": "url", "url": body.url, "youtube_id": youtube_id}
        background_tasks.add_task(
            run_processing_pipeline,
            lecture_id, source, user_notes_text=body.user_notes
        )

        return {"id": lecture_id, "status": "processing"}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create lecture: {str(e)}")


@router.post("/from-file")
async def create_lecture_from_file(
    request: Request,
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
    title: Optional[str] = Form(None),
    user_notes_file: Optional[UploadFile] = File(None),
    user_notes_text: Optional[str] = Form(None),
    exam_paper_1: Optional[UploadFile] = File(None),
    exam_paper_2: Optional[UploadFile] = File(None),
    exam_paper_3: Optional[UploadFile] = File(None),
):
    """Create a new lecture from an uploaded video or audio file."""
    user_id = get_current_user_id(request)

    validate_media_file(file.filename)
    category = get_file_category(file.filename)
    source_type = "video_file" if category == "video" else "audio_file"
    file_path = await save_upload_file(file, subfolder="lectures")

    notes_text = user_notes_text
    if user_notes_file and user_notes_file.filename:
        validate_document_file(user_notes_file.filename)
        notes_path = await save_upload_file(user_notes_file, subfolder="notes")
        notes_text = await read_document_content(notes_path)
        cleanup_file(notes_path)

    exam_papers_texts = []
    for exam_paper in [exam_paper_1, exam_paper_2, exam_paper_3]:
        if exam_paper and exam_paper.filename:
            validate_document_file(exam_paper.filename)
            paper_path = await save_upload_file(exam_paper, subfolder="papers")
            paper_text = await read_document_content(paper_path)
            if paper_text:
                exam_papers_texts.append(paper_text)
            cleanup_file(paper_path)

    lecture_title = title or file.filename or "Uploaded Lecture"
    lecture_id = str(uuid.uuid4())

    try:
        db = get_supabase_client()
        db.table("lectures").insert({
            "id": lecture_id,
            "user_id": user_id,
            "title": lecture_title,
            "source_type": source_type,
            "file_path": file_path,
            "status": "processing",
            "has_user_notes": bool(notes_text),
            "has_exam_papers": bool(exam_papers_texts),
        }).execute()

        source = {"type": "file", "path": file_path, "category": category}
        background_tasks.add_task(
            run_processing_pipeline,
            lecture_id, source,
            user_notes_text=notes_text,
            exam_papers_texts=exam_papers_texts if exam_papers_texts else None,
        )

        return {"id": lecture_id, "status": "processing"}

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create lecture: {str(e)}")


@router.get("/")
async def list_lectures(request: Request):
    """Get all lectures for the current user, ordered by creation date."""
    user_id = get_current_user_id(request)

    try:
        db = get_supabase_client()
        result = db.table("lectures")\
            .select("id, title, source_type, duration_seconds, status, has_user_notes, has_exam_papers, created_at")\
            .eq("user_id", user_id)\
            .order("created_at", desc=True)\
            .execute()
        return result.data or []
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch lectures: {str(e)}")


@router.get("/{lecture_id}")
async def get_lecture(lecture_id: str, request: Request):
    """Get full lecture details including all generated outputs."""
    user_id = get_current_user_id(request)

    try:
        db = get_supabase_client()

        lecture = db.table("lectures")\
            .select("*")\
            .eq("id", lecture_id)\
            .eq("user_id", user_id)\
            .single()\
            .execute()

        if not lecture.data:
            raise HTTPException(status_code=404, detail="Lecture not found")

        response_data = {**lecture.data}
        if lecture.data["status"] == "ready":
            outputs = db.table("lecture_outputs")\
                .select("*")\
                .eq("lecture_id", lecture_id)\
                .single()\
                .execute()

            if outputs.data:
                response_data.update({
                    "structured_notes": outputs.data.get("structured_notes"),
                    "exam_questions": outputs.data.get("exam_questions"),
                    "exam_style_questions": outputs.data.get("exam_style_questions"),
                    "emphasis_segments": outputs.data.get("emphasis_segments"),
                    "gaps_analysis": outputs.data.get("gaps_analysis"),
                    "quiz_questions": outputs.data.get("quiz_questions"),
                })

        return response_data

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch lecture: {str(e)}")


@router.delete("/{lecture_id}")
async def delete_lecture(lecture_id: str, request: Request):
    """Delete a lecture and all associated data."""
    user_id = get_current_user_id(request)

    try:
        db = get_supabase_client()

        lecture = db.table("lectures")\
            .select("id, file_path")\
            .eq("id", lecture_id)\
            .eq("user_id", user_id)\
            .single()\
            .execute()

        if not lecture.data:
            raise HTTPException(status_code=404, detail="Lecture not found")

        if lecture.data.get("file_path"):
            cleanup_file(lecture.data["file_path"])

        db.table("lectures").delete().eq("id", lecture_id).execute()
        return {"message": "Lecture deleted successfully"}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to delete lecture: {str(e)}")


@router.patch("/{lecture_id}/title")
async def update_lecture_title(lecture_id: str, body: LectureTitleUpdateRequest, request: Request):
    """Update the title of a lecture."""
    user_id = get_current_user_id(request)

    try:
        db = get_supabase_client()

        result = db.table("lectures")\
            .update({"title": body.title})\
            .eq("id", lecture_id)\
            .eq("user_id", user_id)\
            .execute()

        if not result.data:
            raise HTTPException(status_code=404, detail="Lecture not found")

        return {"message": "Title updated", "title": body.title}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to update title: {str(e)}")


@router.get("/{lecture_id}/progress")
async def lecture_progress_stream(lecture_id: str, request: Request):
    """SSE endpoint for streaming real-time progress updates."""
    user_id = get_current_user_id(request)

    db = get_supabase_client()
    lecture = db.table("lectures")\
        .select("id, status")\
        .eq("id", lecture_id)\
        .eq("user_id", user_id)\
        .single()\
        .execute()

    if not lecture.data:
        raise HTTPException(status_code=404, detail="Lecture not found")

    if lecture.data["status"] == "ready":
        async def ready_stream():
            yield 'data: {"step": "complete", "status": "ready", "message": "Your lecture is ready!"}\n\n'
        return StreamingResponse(ready_stream(), media_type="text/event-stream")

    if lecture.data["status"] == "error":
        async def error_stream():
            yield 'data: {"step": "error", "status": "error", "message": "Processing failed"}\n\n'
        return StreamingResponse(error_stream(), media_type="text/event-stream")

    return StreamingResponse(
        subscribe_progress(lecture_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@router.get("/{lecture_id}/download")
async def download_lecture_pdf(lecture_id: str, request: Request):
    """Download a PDF containing the lecture notes, questions, and gaps analysis."""
    user_id = get_current_user_id(request)

    try:
        db = get_supabase_client()

        lecture = db.table("lectures")\
            .select("*")\
            .eq("id", lecture_id)\
            .eq("user_id", user_id)\
            .single()\
            .execute()

        if not lecture.data:
            raise HTTPException(status_code=404, detail="Lecture not found")

        if lecture.data["status"] != "ready":
            raise HTTPException(status_code=400, detail="Lecture is not ready yet")

        outputs_res = db.table("lecture_outputs")\
            .select("*")\
            .eq("lecture_id", lecture_id)\
            .single()\
            .execute()

        outputs = outputs_res.data or {}

        safe_notes = outputs.get("structured_notes") or ""
        safe_questions = outputs.get("exam_questions") or []
        safe_gaps = outputs.get("gaps_analysis") or []

        pdf_path = generate_lecture_pdf(
            title=lecture.data["title"],
            date=lecture.data["created_at"],
            notes=safe_notes,
            questions=safe_questions,
            gaps=safe_gaps,
        )

        safe_title = re.sub(r'[^a-zA-Z0-9\s-]', '', lecture.data["title"])[:50]
        safe_title = safe_title.strip().replace(" ", "-")
        date_str = datetime.now().strftime("%Y-%m-%d")
        filename = f"{safe_title}-{date_str}.pdf"

        return FileResponse(
            path=pdf_path,
            media_type="application/pdf",
            filename=filename,
        )

    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Failed to generate PDF: {str(e)}")