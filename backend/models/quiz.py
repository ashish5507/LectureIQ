"""
LectureIQ — Quiz Models
Pydantic schemas for quiz attempts and results.
"""

from pydantic import BaseModel, Field
from typing import List, Optional, Any
from datetime import datetime


class QuizAnswer(BaseModel):
    """Single answer in a quiz attempt."""
    question_index: int
    selected_answer: str
    is_correct: bool
    correct_answer: str
    topic: Optional[str] = None
    source_timestamp: Optional[str] = None


class QuizAttemptRequest(BaseModel):
    """Request body when submitting a completed quiz."""
    answers: List[QuizAnswer]
    score: int
    total_questions: int


class QuizAttemptResponse(BaseModel):
    """Response after a quiz attempt is saved."""
    id: str
    lecture_id: str
    score: int
    total_questions: int
    answers: List[Any]
    completed_at: str


class QuizAttemptListItem(BaseModel):
    """Summary of a quiz attempt for the history list."""
    id: str
    score: int
    total_questions: int
    completed_at: str
