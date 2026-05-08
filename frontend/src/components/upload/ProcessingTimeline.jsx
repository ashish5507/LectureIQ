/**
 * LectureIQ — ProcessingTimeline Component
 * Animated step-by-step progress display during lecture processing.
 * Each step shows spinner (in-progress) or check (complete).
 */

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const PIPELINE_STEPS = [
  { key: 'extracting_audio', label: 'Extracting audio' },
  { key: 'transcribing', label: 'Transcribing lecture' },
  { key: 'detecting_emphasis', label: 'Detecting emphasis' },
  { key: 'generating_notes', label: 'Generating notes' },
  { key: 'creating_questions', label: 'Creating questions' },
  { key: 'building_quiz', label: 'Building quiz' },
  { key: 'detecting_gaps', label: 'Analyzing gaps' },
];

export default function ProcessingTimeline({ steps = [], hasNotes = false, error = null }) {
  const stepMap = {};
  steps.forEach((s) => {
    stepMap[s.step] = s;
  });

  const visibleSteps = PIPELINE_STEPS.filter((s) => {
    if (s.key === 'detecting_gaps' && !hasNotes) return false;
    return true;
  });

  const isComplete = stepMap['complete']?.status === 'ready';

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="space-y-0 bg-white border border-line rounded-xl p-6 shadow-sm">
        {visibleSteps.map((step, index) => {
          const data = stepMap[step.key];
          const status = data?.status || 'pending';

          return (
            <motion.div
              key={step.key}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05, duration: 0.2 }}
              className="flex items-center gap-5 py-3 relative"
            >
              <div className="w-8 h-8 flex items-center justify-center flex-shrink-0 z-10 bg-white">
                {status === 'complete' ? (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
                    className="w-7 h-7 rounded-full bg-forest flex items-center justify-center shadow-sm"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </motion.div>
                ) : status === 'in_progress' ? (
                  <div className="w-7 h-7 rounded-full border-2 border-forest border-t-transparent animate-spin" />
                ) : status === 'error' ? (
                  <div className="w-7 h-7 rounded-full bg-red flex items-center justify-center shadow-sm">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </div>
                ) : (
                  <div className="w-7 h-7 rounded-full border-2 border-line bg-sand" />
                )}
              </div>

              <div className="flex-1">
                <p className={`text-base ${
                  status === 'complete'
                    ? 'text-forest font-medium'
                    : status === 'in_progress'
                    ? 'text-ink font-medium'
                    : status === 'error'
                    ? 'text-red font-medium'
                    : 'text-muted'
                }`}>
                  {step.label}
                  {status === 'in_progress' && (
                    <span className="text-slate font-normal ml-1">...</span>
                  )}
                </p>
              </div>

              {index < visibleSteps.length - 1 && (
                <div className="absolute left-[15px] top-[34px] w-[2px] h-[30px] bg-line z-0" />
              )}
            </motion.div>
          );
        })}
      </div>

      {error && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 p-4 bg-red/5 border border-red/20 rounded-xl"
        >
          <p className="text-sm text-red font-medium mb-1">Processing failed</p>
          <p className="text-sm text-red/70">{error}</p>
        </motion.div>
      )}

      {isComplete && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 p-4 bg-forest/5 border border-forest/20 rounded-xl text-center shadow-sm"
        >
          <p className="text-base text-forest font-medium">
            Your lecture is ready! 🎉
          </p>
        </motion.div>
      )}
    </div>
  );
}
