/**
 * LectureIQ — Upload Page
 * Lecture upload flow with URL/file tabs, optional uploads,
 * and processing timeline.
 */

import React, { useState, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import URLInput from '../components/upload/URLInput';
import FileDropzone from '../components/upload/FileDropzone';
import OptionalUploads from '../components/upload/OptionalUploads';
import ProcessingTimeline from '../components/upload/ProcessingTimeline';
import { useCreateLectureFromURL, useCreateLectureFromFile } from '../hooks/useLecture';
import { useSSE } from '../hooks/useSSE';
import useStore from '../store/useStore';

export default function Upload() {
  const navigate = useNavigate();
  const { setCurrentLectureId } = useStore();

  const [activeTab, setActiveTab] = useState('url'); // 'url' | 'file'

  const [url, setUrl] = useState('');

  const [file, setFile] = useState(null);

  const [userNotes, setUserNotes] = useState('');
  const [userNotesFile, setUserNotesFile] = useState(null);
  const [examPapers, setExamPapers] = useState([]);

  const [processingId, setProcessingId] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createFromURL = useCreateLectureFromURL();
  const createFromFile = useCreateLectureFromFile();

  const { steps, isComplete, error: sseError } = useSSE(
    processingId,
    {
      onComplete: () => {
        setTimeout(() => {
          setCurrentLectureId(processingId);
          navigate('/dashboard');
        }, 1500);
      },
    }
  );

  const handleSubmit = useCallback(async () => {
    setIsSubmitting(true);

    try {
      let result;

      if (activeTab === 'url') {
        if (!url.trim()) return;
        result = await createFromURL.mutateAsync({
          url: url.trim(),
          user_notes: userNotes || undefined,
        });
      } else {
        if (!file) return;
        const formData = new FormData();
        formData.append('file', file);

        if (userNotesFile) {
          formData.append('user_notes_file', userNotesFile);
        } else if (userNotes) {
          formData.append('user_notes_text', userNotes);
        }

        examPapers.forEach((paper, i) => {
          formData.append(`exam_paper_${i + 1}`, paper);
        });

        result = await createFromFile.mutateAsync(formData);
      }

      if (result?.id) {
        setProcessingId(result.id);
      }
    } catch {
    } finally {
      setIsSubmitting(false);
    }
  }, [activeTab, url, file, userNotes, userNotesFile, examPapers, createFromURL, createFromFile]);

  const isFormValid = activeTab === 'url' ? url.trim().length > 0 : !!file;

  if (processingId) {
    return (
      <div className="min-h-screen bg-cream flex flex-col">
        <div className="px-6 py-4 border-b border-line bg-white shrink-0">
          <div className="max-w-6xl mx-auto">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 text-sm text-slate hover:text-ink transition-colors no-underline font-medium"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              Back to dashboard
            </Link>
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center px-6">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-8"
          >
            <h2 className="text-2xl font-semibold text-ink mb-2">
              Analyzing your lecture
            </h2>
            <p className="text-base text-slate">
              This usually takes less than a minute
            </p>
          </motion.div>

          <ProcessingTimeline
            steps={steps}
            hasNotes={!!(userNotes || userNotesFile)}
            error={sseError}
          />

          {sseError && (
            <Button
              variant="primary"
              size="md"
              onClick={() => {
                setProcessingId(null);
                setIsSubmitting(false);
              }}
              className="mt-6"
            >
              Try again
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream">
      <div className="px-6 py-4 border-b border-line bg-white sticky top-0 z-10">
        <div className="max-w-6xl mx-auto">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-sm text-slate hover:text-ink transition-colors no-underline font-medium"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Back to dashboard
          </Link>
        </div>
      </div>

      <div className="max-w-[640px] mx-auto px-6 py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="text-3xl font-semibold text-ink mb-2">
            Upload a lecture
          </h1>
          <p className="text-base text-slate mb-10">
            Video, audio, or a YouTube link
          </p>

          <div className="flex items-center gap-1 p-1 bg-sand rounded-lg mb-8 w-fit border border-line">
            <button
              onClick={() => setActiveTab('url')}
              className={`px-4 py-2 text-sm font-medium rounded-md border-none cursor-pointer transition-all ${
                activeTab === 'url'
                  ? 'bg-white text-ink shadow-sm'
                  : 'text-slate hover:text-ink'
              }`}
            >
              Paste URL
            </button>
            <button
              onClick={() => setActiveTab('file')}
              className={`px-4 py-2 text-sm font-medium rounded-md border-none cursor-pointer transition-all ${
                activeTab === 'file'
                  ? 'bg-white text-ink shadow-sm'
                  : 'text-slate hover:text-ink'
              }`}
            >
              Upload File
            </button>
          </div>

          <div className="mb-8">
            {activeTab === 'url' ? (
              <URLInput
                value={url}
                onChange={setUrl}
                disabled={isSubmitting}
              />
            ) : (
              <FileDropzone
                file={file}
                onFileSelect={setFile}
                disabled={isSubmitting}
              />
            )}
          </div>

          <div className="mb-10">
            <OptionalUploads
              userNotes={userNotes}
              onUserNotesChange={setUserNotes}
              userNotesFile={userNotesFile}
              onUserNotesFileChange={setUserNotesFile}
              examPapers={examPapers}
              onExamPapersChange={setExamPapers}
              disabled={isSubmitting}
            />
          </div>

          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={handleSubmit}
            loading={isSubmitting}
            disabled={!isFormValid}
          >
            Analyze lecture
          </Button>
        </motion.div>
      </div>
    </div>
  );
}
