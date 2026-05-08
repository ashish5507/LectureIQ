-- ════════════════════════════════════════════
-- LectureIQ — Supabase Database Schema
-- Run this SQL in your Supabase SQL Editor
-- ════════════════════════════════════════════

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";

-- ──────────────────────────────────────────
-- Users table (synced with Supabase Auth)
-- ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ──────────────────────────────────────────
-- Lectures table
-- ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS lectures (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  source_type TEXT CHECK (source_type IN ('youtube', 'video_file', 'audio_file')),
  source_url TEXT,
  file_path TEXT,
  duration_seconds INTEGER,
  status TEXT DEFAULT 'processing' CHECK (status IN ('processing', 'ready', 'error')),
  error_message TEXT,
  has_user_notes BOOLEAN DEFAULT FALSE,
  has_exam_papers BOOLEAN DEFAULT FALSE,
  transcript_raw JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lectures_user_id ON lectures(user_id);
CREATE INDEX IF NOT EXISTS idx_lectures_status ON lectures(status);

-- ──────────────────────────────────────────
-- Lecture outputs (generated content)
-- ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS lecture_outputs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lecture_id UUID REFERENCES lectures(id) ON DELETE CASCADE UNIQUE,
  structured_notes TEXT,
  exam_questions JSONB,
  exam_style_questions JSONB,
  emphasis_segments JSONB,
  gaps_analysis JSONB,
  quiz_questions JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lecture_outputs_lecture_id ON lecture_outputs(lecture_id);

-- ──────────────────────────────────────────
-- Quiz attempts
-- ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS quiz_attempts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lecture_id UUID REFERENCES lectures(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  score INTEGER,
  total_questions INTEGER,
  answers JSONB,
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quiz_attempts_lecture_id ON quiz_attempts(lecture_id);
CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_id ON quiz_attempts(user_id);

-- ──────────────────────────────────────────
-- Chat messages
-- ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lecture_id UUID REFERENCES lectures(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  role TEXT CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  citations JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_lecture_id ON chat_messages(lecture_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON chat_messages(user_id);

-- ──────────────────────────────────────────
-- Transcript chunks (for RAG with pgvector)
-- ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS transcript_chunks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  lecture_id UUID REFERENCES lectures(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  start_time FLOAT NOT NULL,
  end_time FLOAT NOT NULL,
  embedding vector(1536),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transcript_chunks_lecture_id ON transcript_chunks(lecture_id);

-- Create an IVFFlat index for faster vector similarity search
-- Note: This index is best created AFTER initial data is inserted
-- CREATE INDEX IF NOT EXISTS idx_transcript_chunks_embedding
--   ON transcript_chunks USING ivfflat (embedding vector_cosine_ops)
--   WITH (lists = 100);

-- ──────────────────────────────────────────
-- Transcript cache (for YouTube videos)
-- ──────────────────────────────────────────

CREATE TABLE IF NOT EXISTS transcript_cache (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  youtube_id TEXT UNIQUE NOT NULL,
  transcript JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transcript_cache_youtube_id ON transcript_cache(youtube_id);

-- ──────────────────────────────────────────
-- RPC function for vector similarity search
-- Used by the chat service to find relevant
-- transcript chunks for a given question
-- ──────────────────────────────────────────

CREATE OR REPLACE FUNCTION match_transcript_chunks(
  query_embedding vector(1536),
  match_lecture_id UUID,
  match_count INT DEFAULT 4
)
RETURNS TABLE (
  id UUID,
  lecture_id UUID,
  text TEXT,
  start_time FLOAT,
  end_time FLOAT,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    tc.id,
    tc.lecture_id,
    tc.text,
    tc.start_time,
    tc.end_time,
    1 - (tc.embedding <=> query_embedding) AS similarity
  FROM transcript_chunks tc
  WHERE tc.lecture_id = match_lecture_id
  ORDER BY tc.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- ──────────────────────────────────────────
-- Row Level Security (RLS) Policies
-- ──────────────────────────────────────────

ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE lectures ENABLE ROW LEVEL SECURITY;
ALTER TABLE lecture_outputs ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE transcript_chunks ENABLE ROW LEVEL SECURITY;

-- Users can read/update their own profile
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  USING (auth.uid() = id);

-- Service role can insert users
CREATE POLICY "Service role can insert users"
  ON users FOR INSERT
  WITH CHECK (true);

-- Lectures: users can CRUD their own lectures
CREATE POLICY "Users can view own lectures"
  ON lectures FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own lectures"
  ON lectures FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own lectures"
  ON lectures FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own lectures"
  ON lectures FOR DELETE
  USING (auth.uid() = user_id);

-- Lecture outputs: viewable by lecture owner
CREATE POLICY "Users can view own lecture outputs"
  ON lecture_outputs FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM lectures
      WHERE lectures.id = lecture_outputs.lecture_id
      AND lectures.user_id = auth.uid()
    )
  );

-- Service role can insert/update lecture outputs
CREATE POLICY "Service role can manage lecture outputs"
  ON lecture_outputs FOR ALL
  USING (true)
  WITH CHECK (true);

-- Quiz attempts: users can CRUD their own
CREATE POLICY "Users can manage own quiz attempts"
  ON quiz_attempts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Chat messages: users can CRUD their own
CREATE POLICY "Users can manage own chat messages"
  ON chat_messages FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Transcript chunks: viewable by lecture owner, manageable by service role
CREATE POLICY "Users can view own transcript chunks"
  ON transcript_chunks FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM lectures
      WHERE lectures.id = transcript_chunks.lecture_id
      AND lectures.user_id = auth.uid()
    )
  );

CREATE POLICY "Service role can manage transcript chunks"
  ON transcript_chunks FOR ALL
  USING (true)
  WITH CHECK (true);

-- Transcript cache: only manageable by service role
ALTER TABLE transcript_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role can manage transcript cache"
  ON transcript_cache FOR ALL
  USING (true)
  WITH CHECK (true);
