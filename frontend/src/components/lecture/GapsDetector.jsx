/**
 * LectureIQ — GapsDetector Component
 * Displays gaps analysis comparing professor emphasis vs student notes.
 * Shows locked state when no notes were uploaded.
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import Badge from '../ui/Badge';
import Button from '../ui/Button';

export default function GapsDetector({ gaps, hasUserNotes, lectureId, onTimestampClick }) {
  const navigate = useNavigate();

  if (!hasUserNotes) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center border border-line rounded-xl bg-white shadow-sm">
        <div className="w-16 h-16 bg-sand rounded-2xl flex items-center justify-center mb-6">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-slate)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        </div>
        <h3 className="text-xl font-medium text-ink mb-3">
          Upload your notes to unlock this
        </h3>
        <p className="text-base text-slate max-w-md mx-auto mb-8 leading-relaxed">
          Go back to the upload page and add your notes to see what you missed from the lecture.
        </p>
        <Button
          variant="primary"
          size="lg"
          onClick={() => navigate('/upload')}
        >
          Add your notes
        </Button>
      </div>
    );
  }

  if (!gaps || gaps.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center border border-line rounded-xl bg-white shadow-sm">
        <div className="w-16 h-16 bg-forest/10 rounded-2xl flex items-center justify-center mb-6">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--color-forest)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
        </div>
        <h3 className="text-xl font-medium text-ink mb-3">
          Your notes look great!
        </h3>
        <p className="text-base text-slate max-w-md mx-auto">
          No significant gaps detected. Your notes cover the professor's key points well.
        </p>
      </div>
    );
  }

  const gapCount = gaps.length;
  const bannerColor = gapCount <= 2 ? 'var(--color-forest)' : gapCount <= 5 ? 'var(--color-amber)' : 'var(--color-red)';
  const bannerBg = gapCount <= 2 ? 'var(--color-forest)' : gapCount <= 5 ? 'var(--color-amber)' : 'var(--color-red)';

  const relevanceColor = (rel) => {
    if (rel === 'high') return 'red';
    if (rel === 'medium') return 'yellow';
    return 'green';
  };

  return (
    <div className="space-y-6">
      <div
        className="px-6 py-4 rounded-xl shadow-sm"
        style={{ backgroundColor: `${bannerBg}10`, border: `1px solid ${bannerBg}30` }}
      >
        <p className="text-base font-medium" style={{ color: bannerColor }}>
          You missed {gapCount} important concept{gapCount !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="space-y-4">
        {gaps.map((gap, index) => (
          <div
            key={index}
            className="border border-line rounded-xl p-6 bg-white shadow-sm"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <h4 className="text-base font-medium text-ink flex-1 leading-snug">
                {gap.missed_concept}
              </h4>
              <Badge color={relevanceColor(gap.exam_relevance)} size="sm">
                {gap.exam_relevance} relevance
              </Badge>
            </div>

            {gap.importance_reason && (
              <p className="text-sm text-slate mb-4 leading-relaxed">
                {gap.importance_reason}
              </p>
            )}

            {gap.lecture_quote && (
              <blockquote className="border-l-[3px] border-forest pl-4 py-1 my-4 bg-forest/5 rounded-r-md">
                <p className="text-sm text-slate italic leading-relaxed">
                  &ldquo;{gap.lecture_quote}&rdquo;
                </p>
              </blockquote>
            )}

            {gap.timestamp && (
              <div className="mt-4">
                <button
                  onClick={() => {
                    const parts = gap.timestamp.split(':');
                    const seconds = parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
                    onTimestampClick?.(seconds);
                  }}
                  className="timestamp-badge text-xs"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  Professor said this at [{gap.timestamp}]
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
