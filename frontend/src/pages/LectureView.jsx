import React, { useState, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useLecture, useDeleteLecture, useUpdateLectureTitle, useDownloadPDF } from '../hooks/useLecture';
import { SkeletonContent } from '../components/ui/EmptyState';
import Tabs from '../components/ui/Tabs';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import AudioPlayer from '../components/lecture/AudioPlayer';
import YouTubePlayer from '../components/lecture/YouTubePlayer';
import NotesViewer from '../components/lecture/NotesViewer';
import ExamQuestions from '../components/lecture/ExamQuestions';
import PopQuiz from '../components/lecture/PopQuiz';
import LectureChat from '../components/lecture/LectureChat';
import GapsDetector from '../components/lecture/GapsDetector';

const TABS = [
  { id: 'notes', label: 'Notes' },
  { id: 'questions', label: 'Exam Questions' },
  { id: 'quiz', label: 'Pop Quiz' },
  { id: 'chat', label: 'Ask Lecture' },
  { id: 'gaps', label: 'Gaps' },
];

export default function LectureView({ lectureId }) {
  const [activeTab, setActiveTab] = useState('notes');
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const playerRef = useRef(null);
  const playerContainerRef = useRef(null);

  const { data: lecture, isLoading, error } = useLecture(lectureId);
  const deleteMutation = useDeleteLecture();
  const updateTitleMutation = useUpdateLectureTitle();
  const downloadPDFMutation = useDownloadPDF();

  const handleTimestampClick = useCallback((timestampOrSeconds) => {
    let seconds;
    if (typeof timestampOrSeconds === 'string') {
      const parts = timestampOrSeconds.split(':');
      seconds = parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
    } else {
      seconds = timestampOrSeconds;
    }
    playerRef.current?.seekTo(seconds);

    if (playerContainerRef.current) {
      setTimeout(() => {
        playerContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    }
  }, []);

  const handleStartEditTitle = () => {
    setEditTitle(lecture?.title || '');
    setIsEditingTitle(true);
  };

  const handleSaveTitle = () => {
    if (editTitle.trim() && editTitle !== lecture?.title) {
      updateTitleMutation.mutate({ id: lectureId, title: editTitle.trim() });
    }
    setIsEditingTitle(false);
  };

  const handleDelete = () => {
    deleteMutation.mutate(lectureId);
    setShowDeleteModal(false);
  };

  const formatDuration = (seconds) => {
    if (!seconds) return '';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    if (h > 0) return `${h}h ${m}m`;
    return `${m}min`;
  };

  const formatDate = (dateStr) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    } catch { return ''; }
  };

  if (isLoading) return <div className="glass-panel p-8 rounded-2xl shadow-sm"><SkeletonContent /></div>;
  if (error) return <div className="py-16 text-center text-red bg-white rounded-2xl border border-line">Failed to load lecture data.</div>;
  if (!lecture) return null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-8 bg-gradient-to-b from-white to-cream p-6 rounded-2xl border border-line shadow-premium relative z-20">
        <div className="flex-1 min-w-0 w-full">
          {isEditingTitle ? (
            <div className="flex items-center gap-2 w-full">
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onBlur={handleSaveTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveTitle();
                  if (e.key === 'Escape') setIsEditingTitle(false);
                }}
                autoFocus
                className="text-3xl font-bold text-ink bg-white border-2 border-forest rounded-lg px-3 py-1 focus:outline-none w-full shadow-inner"
              />
            </div>
          ) : (
            <h2
              onClick={handleStartEditTitle}
              className="text-3xl font-bold text-ink cursor-text hover:text-forest transition-colors tracking-tight truncate w-full"
              title="Click to edit title"
            >
              {lecture.title}
            </h2>
          )}
          <div className="flex items-center gap-3 mt-4 flex-wrap">
            {lecture.duration_seconds > 0 && (
              <Badge color="default" size="sm" className="bg-white shadow-sm border border-line">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mr-1 opacity-70"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                {formatDuration(lecture.duration_seconds)}
              </Badge>
            )}
            <Badge color="default" size="sm" className="bg-white shadow-sm border border-line">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mr-1 opacity-70"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
              {formatDate(lecture.created_at)}
            </Badge>
            <Badge color="accent" size="sm" className="shadow-sm">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="mr-1 opacity-70"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
              {lecture.source_type === 'youtube' ? 'YouTube' :
                lecture.source_type === 'video_file' ? 'Video File' : 'Audio File'}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end md:self-auto w-full md:w-auto justify-end">
          {lecture.status === 'ready' && (
            <Button
              variant="secondary"
              size="sm"
              className="bg-white shadow-sm hover:shadow-md"
              onClick={() => downloadPDFMutation.mutate({ id: lectureId, title: lecture.title })}
              loading={downloadPDFMutation.isPending}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Export PDF
            </Button>
          )}
          <Button variant="danger" size="sm" className="shadow-sm" onClick={() => setShowDeleteModal(true)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
            </svg>
            Delete
          </Button>
        </div>
      </div>

      {lecture.status === 'processing' && (
        <div className="py-24 text-center bg-white border border-line rounded-2xl shadow-premium relative z-10">
          <div className="w-12 h-12 border-4 border-forest/20 border-t-forest rounded-full animate-spin mx-auto mb-6 shadow-sm" />
          <p className="text-lg font-bold text-ink mb-2">Analyzing your lecture...</p>
          <p className="text-sm text-slate max-w-sm mx-auto">Our models are generating your transcript, notes, and study materials. This usually takes about a minute.</p>
        </div>
      )}

      {lecture.status === 'error' && (
        <div className="py-20 text-center bg-white border border-red/20 rounded-2xl shadow-premium relative z-10">
          <div className="w-16 h-16 bg-red/10 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-sm border border-red/20">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="var(--color-red)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="15" y1="9" x2="9" y2="15" /><line x1="9" y1="9" x2="15" y2="15" /></svg>
          </div>
          <p className="text-xl font-bold text-red mb-3">Processing Failed</p>
          <p className="text-base text-slate max-w-md mx-auto bg-sand p-4 rounded-lg border border-line">
            {lecture.error_message || 'An unexpected error occurred while processing this lecture.'}
          </p>
        </div>
      )}

      {lecture.status === 'ready' && (
        <>
          <div ref={playerContainerRef} className="scroll-mt-24 relative z-10">
            {lecture.source_type === 'youtube' ? (
              <YouTubePlayer ref={playerRef} url={lecture.source_url} />
            ) : lecture.file_path ? (
              <div className="mb-10 p-2 rounded-3xl glass-panel shadow-premium">
                <AudioPlayer ref={playerRef} src={lecture.file_path} type={lecture.source_type === 'video_file' ? 'video' : 'audio'} />
              </div>
            ) : null}
          </div>

          <div className="bg-white rounded-2xl border border-line shadow-premium overflow-hidden relative z-10">
            <div className="bg-cream/50 px-2 pt-2 border-b border-line">
              <Tabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />
            </div>

            <div className="p-8">
              {activeTab === 'notes' && <NotesViewer notes={lecture.structured_notes} onTimestampClick={handleTimestampClick} />}
              {activeTab === 'questions' && <ExamQuestions questions={lecture.exam_questions || []} examStyleQuestions={lecture.exam_style_questions || []} hasExamPapers={lecture.has_exam_papers} onTimestampClick={handleTimestampClick} />}
              {activeTab === 'quiz' && <PopQuiz lectureId={lectureId} quizQuestions={lecture.quiz_questions || []} onTimestampClick={handleTimestampClick} />}
              {activeTab === 'chat' && <LectureChat lectureId={lectureId} lectureTitle={lecture.title} onTimestampClick={handleTimestampClick} />}
              {activeTab === 'gaps' && <GapsDetector gaps={lecture.gaps_analysis} hasUserNotes={lecture.has_user_notes} lectureId={lectureId} onTimestampClick={handleTimestampClick} />}
            </div>
          </div>
        </>
      )}

      <Modal isOpen={showDeleteModal} onClose={() => setShowDeleteModal(false)} title="Delete Workspace" size="md">
        <p className="text-base text-slate mb-8 leading-relaxed">
          Are you sure you want to delete <strong className="text-ink">"{lecture.title}"</strong>?
          <br /><br />
          This action cannot be undone. All notes, questions, quiz attempts, and chat history will be permanently removed.
        </p>
        <div className="flex items-center justify-end gap-4 border-t border-line pt-6 mt-2">
          <Button variant="ghost" size="md" onClick={() => setShowDeleteModal(false)}>Cancel</Button>
          <Button variant="danger" size="md" onClick={handleDelete} loading={deleteMutation.isPending} className="shadow-sm">Delete Permanently</Button>
        </div>
      </Modal>
    </motion.div>
  );
}