"""
LectureIQ — Main Application Entry Point
FastAPI application with CORS, router registration, and health check.
"""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import get_settings
from routers import auth, lectures, quiz, chat

settings = get_settings()
os.makedirs(settings.temp_dir, exist_ok=True)


app = FastAPI(
    title="LectureIQ API",
    description="Lecture intelligence platform API — transcription, notes, questions, quiz, chat, and gaps analysis.",
    version="1.0.0",
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth.router)
app.include_router(lectures.router)
app.include_router(quiz.router)
app.include_router(chat.router)


@app.get("/api/health")
async def health_check():
    """Simple health check endpoint for monitoring and deployment probes."""
    return {
        "status": "healthy",
        "service": "LectureIQ API",
        "version": "1.0.0",
    }


@app.get("/")
async def root():
    """Root endpoint — redirects to API docs."""
    return {
        "message": "LectureIQ API",
        "docs": "/docs",
        "health": "/api/health",
    }
