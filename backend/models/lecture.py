"""
LectureIQ — Lecture Models
Pydantic schemas for lecture-related data structures.
"""

from pydantic import BaseModel, Field
from typing import Optional, List, Any
from datetime import datetime



class TranscriptSegment(BaseModel):
    """Single segment from the transcription output."""
    text: str
    start: float
    end: float
    confidence: Optional[float] = None



class EmphasisSegment(BaseModel):
    """A segment identified as emphasized by the professor."""
    text: str
    start: float
    end: float
    emphasis_score: float = Field(ge=0.0, le=1.0)
    signals: List[str] = []  # e.g., ["repetition", "pace_drop"]



class ExamQuestion(BaseModel):
    """Single exam question with metadata."""
    type: str  # "mcq", "short", "long"
    question: str
    options: Optional[List[str]] = None  # MCQ only
    correct_answer: str
    model_answer: Optional[str] = None
    topic: str
    source_timestamp: str
    difficulty: str  # "easy", "medium", "hard"



class GapItem(BaseModel):
    """Single missed concept from gaps analysis."""
    missed_concept: str
    lecture_quote: str
    timestamp: str
    exam_relevance: str  # "high", "medium", "low"
    importance_reason: str



class LectureFromURLRequest(BaseModel):
    """Request to process a lecture from a URL."""
    url: str
    user_notes: Optional[str] = None
    title: Optional[str] = None


class LectureTitleUpdateRequest(BaseModel):
    """Request to update a lecture title."""
    title: str = Field(..., min_length=1, max_length=500)



class LectureListItem(BaseModel):
    """Lecture summary for the sidebar list."""
    id: str
    title: str
    source_type: str
    duration_seconds: Optional[int] = None
    status: str
    has_user_notes: bool = False
    has_exam_papers: bool = False
    created_at: str


class LectureDetailResponse(BaseModel):
    """Full lecture detail including all generated outputs."""
    id: str
    title: str
    source_type: str
    source_url: Optional[str] = None
    file_path: Optional[str] = None
    duration_seconds: Optional[int] = None
    status: str
    error_message: Optional[str] = None
    has_user_notes: bool = False
    has_exam_papers: bool = False
    created_at: str
    structured_notes: Optional[str] = None
    exam_questions: Optional[List[Any]] = None
    exam_style_questions: Optional[List[Any]] = None
    emphasis_segments: Optional[List[Any]] = None
    gaps_analysis: Optional[List[Any]] = None
    quiz_questions: Optional[List[Any]] = None


class LectureProgressEvent(BaseModel):
    """SSE event sent during lecture processing."""
    step: str
    status: str  # "in_progress", "complete", "error"
    message: str
    timestamp: float



class ChatMessageRequest(BaseModel):
    """Request to send a chat message."""
    message: str = Field(..., min_length=1, max_length=5000)


class ChatMessageResponse(BaseModel):
    """Single chat message in a conversation."""
    id: str
    role: str  # "user" or "assistant"
    content: str
    citations: Optional[List[Any]] = None
    created_at: str
