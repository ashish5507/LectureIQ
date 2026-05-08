# LectureIQ

LectureIQ is a powerful, multi-modal lecture intelligence platform built for students. It takes lecture media—whether an audio recording, a video file, or a YouTube URL—and automatically transcribes, analyzes, and transforms it into structured study material. 

With LectureIQ, students get highly organized notes, practice questions, pop quizzes, and gap analysis that compares their own notes against the professor's emphasized points.

## Features
- **Upload Flexibility:** Support for YouTube URLs, video files (`.mp4`, `.mov`, `.mkv`), and audio files (`.mp3`, `.wav`, `.m4a`).
- **Intelligence Pipeline:** Automated transcription (Whisper), emphasis detection, and markdown note generation via RAG (Groq + Llama 3).
- **Exam Prep:** Generates both standard and exam-style questions (when past papers are provided).
- **Interactive Quiz:** A multi-step interactive pop quiz with detailed performance feedback.
- **Lecture Chat:** Ask direct questions about the lecture; answers are grounded strictly in the transcript.
- **Gaps Detector:** Compares student-uploaded notes against the lecture transcript to highlight missed concepts.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS (Custom semantic token theme), Framer Motion, React Query, Zustand.
- **Backend:** Python, FastAPI, Supabase, Groq API, OpenAI API (for Whisper).
- **Authentication:** Supabase Auth (Email + Google OAuth).
- **Database:** Supabase PostgreSQL.

## Getting Started

### Prerequisites
- Node.js (v18+)
- Python (3.10+)
- Supabase account & project
- API Keys: OpenAI, Groq

### Environment Setup

1. **Clone the repository:**
   ```bash
   git clone <repository_url>
   cd lectureIQ
   ```

2. **Backend Setup (`/backend`):**
   ```bash
   cd backend
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
   Create a `.env` file in the `backend` directory:
   ```env
   SUPABASE_URL="your_supabase_url"
   SUPABASE_ANON_KEY="your_supabase_anon_key"
   SUPABASE_SERVICE_KEY="your_supabase_service_key"
   OPENAI_API_KEY="your_openai_api_key"
   GROQ_API_KEY="your_groq_api_key"
   SECRET_KEY="a_strong_secret_key"
   ALLOWED_ORIGINS="*"
   ```

3. **Frontend Setup (`/frontend`):**
   ```bash
   cd frontend
   npm install
   ```
   Create a `.env` file in the `frontend` directory:
   ```env
   VITE_SUPABASE_URL="your_supabase_url"
   VITE_SUPABASE_ANON_KEY="your_supabase_anon_key"
   VITE_API_URL="http://localhost:8000"
   ```

### Running Locally

1. Start the FastAPI backend:
   ```bash
   cd backend
   uvicorn main:app --reload --port 8000
   ```

2. Start the Vite frontend:
   ```bash
   cd frontend
   npm run dev
   ```

## Deployment

The application is configured for deployment on Railway (Backend) and Vercel (Frontend).

### Deploying the Backend to Railway
1. Connect your GitHub repository to Railway.
2. Select the `/backend` directory for deployment.
3. The `railway.json` configuration will automatically detect Nixpacks and run the server via Uvicorn.
4. Set all required environment variables in the Railway dashboard.

### Deploying the Frontend to Vercel
1. Connect your GitHub repository to Vercel.
2. Set the Root Directory to `frontend`.
3. The `vercel.json` ensures that client-side routing works perfectly.
4. Add the `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_URL` (pointing to your Railway backend URL) as environment variables.
5. In your Supabase Dashboard, make sure to add your Vercel production URL to the "Site URL" and "Additional Redirect URLs" under Authentication Settings.

## License
MIT License
