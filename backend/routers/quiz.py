"""
LectureIQ — Quiz Router
Handles quiz attempt submission and retrieval of past attempts.
"""

from fastapi import APIRouter, HTTPException, Request
from routers.auth import get_current_user_id
from database import get_supabase_client
from models.quiz import QuizAttemptRequest

router = APIRouter(prefix="/api/quiz", tags=["quiz"])


@router.post("/{lecture_id}/attempt")
async def submit_quiz_attempt(lecture_id: str, body: QuizAttemptRequest, request: Request):
    """
    Save a completed quiz attempt.
    Records the score, total questions, and detailed answer data for review.
    """
    user_id = get_current_user_id(request)

    try:
        db = get_supabase_client()

        lecture = db.table("lectures")\
            .select("id")\
            .eq("id", lecture_id)\
            .eq("user_id", user_id)\
            .single()\
            .execute()

        if not lecture.data:
            raise HTTPException(status_code=404, detail="Lecture not found")

        result = db.table("quiz_attempts").insert({
            "lecture_id": lecture_id,
            "user_id": user_id,
            "score": body.score,
            "total_questions": body.total_questions,
            "answers": [answer.model_dump() for answer in body.answers],
        }).execute()

        if not result.data:
            raise HTTPException(status_code=500, detail="Failed to save quiz attempt")

        return result.data[0]

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save quiz attempt: {str(e)}")


@router.get("/{lecture_id}/attempts")
async def get_quiz_attempts(lecture_id: str, request: Request):
    """
    Get all quiz attempts for a specific lecture by the current user.
    Returns attempts ordered by most recent first.
    """
    user_id = get_current_user_id(request)

    try:
        db = get_supabase_client()

        result = db.table("quiz_attempts")\
            .select("id, score, total_questions, answers, completed_at")\
            .eq("lecture_id", lecture_id)\
            .eq("user_id", user_id)\
            .order("completed_at", desc=True)\
            .execute()

        return result.data or []

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch quiz attempts: {str(e)}")
