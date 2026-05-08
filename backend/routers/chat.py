"""
LectureIQ — Chat Router
Handles the lecture chat interface using RAG over transcript chunks.

Optimisation applied:
  • Conversation memory — fetches the last 12 messages from Supabase before
    calling answer_question_rag so Groq gets conversation context and follow-up
    questions ("what about the second point?") work correctly.
    The cap is enforced inside chat_service.py (CHAT_HISTORY_LIMIT = 12).
"""

from fastapi import APIRouter, HTTPException, Request
from routers.auth import get_current_user_id
from database import get_supabase_client
from models.lecture import ChatMessageRequest
from services.chat_service import answer_question_rag, CHAT_HISTORY_LIMIT

router = APIRouter(prefix="/api/chat", tags=["chat"])


@router.post("/{lecture_id}")
async def send_chat_message(lecture_id: str, body: ChatMessageRequest, request: Request):
    """
    Send a question about the lecture and get an AI response.
    Uses RAG: embeds the question, searches transcript chunks for relevant context,
    and sends the most relevant chunks + recent conversation history to Groq.
    """
    user_id = get_current_user_id(request)

    try:
        db = get_supabase_client()

        lecture = db.table("lectures")\
            .select("id, title, status")\
            .eq("id", lecture_id)\
            .eq("user_id", user_id)\
            .single()\
            .execute()

        if not lecture.data:
            raise HTTPException(status_code=404, detail="Lecture not found")

        if lecture.data["status"] != "ready":
            raise HTTPException(status_code=400, detail="Lecture is still processing")

        db.table("chat_messages").insert({
            "lecture_id": lecture_id,
            "user_id": user_id,
            "role": "user",
            "content": body.message,
        }).execute()

        history_res = db.table("chat_messages")\
            .select("role, content")\
            .eq("lecture_id", lecture_id)\
            .eq("user_id", user_id)\
            .order("created_at", desc=True)\
            .limit(CHAT_HISTORY_LIMIT + 1)\
            .execute()

        raw_history = list(reversed(history_res.data or []))
        conversation_history = raw_history[:-1]  # exclude the just-inserted message

        response_text, citations = await answer_question_rag(
            lecture_id=lecture_id,
            lecture_title=lecture.data["title"],
            question=body.message,
            conversation_history=conversation_history,
        )

        result = db.table("chat_messages").insert({
            "lecture_id": lecture_id,
            "user_id": user_id,
            "role": "assistant",
            "content": response_text,
            "citations": citations,
        }).execute()

        if not result.data:
            raise HTTPException(status_code=500, detail="Failed to save response")

        return result.data[0]

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Chat failed: {str(e)}")


@router.get("/{lecture_id}/history")
async def get_chat_history(lecture_id: str, request: Request):
    """
    Get all chat messages for a specific lecture, ordered chronologically.
    Returns the full history for display — no cap applied here.
    The Groq context cap (12 messages) only applies to what gets sent to the model.
    """
    user_id = get_current_user_id(request)

    try:
        db = get_supabase_client()

        result = db.table("chat_messages")\
            .select("id, role, content, citations, created_at")\
            .eq("lecture_id", lecture_id)\
            .eq("user_id", user_id)\
            .order("created_at", desc=False)\
            .execute()

        return result.data or []

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch chat history: {str(e)}")