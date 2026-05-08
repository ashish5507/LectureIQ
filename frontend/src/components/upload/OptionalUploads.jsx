/**
 * LectureIQ — OptionalUploads Component
 * Collapsible section for uploading student notes and past exam papers.
 */

import React, { useState, useRef } from 'react';

export default function OptionalUploads({
  userNotes,
  onUserNotesChange,
  userNotesFile,
  onUserNotesFileChange,
  examPapers,
  onExamPapersChange,
  disabled = false,
}) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [notesMode, setNotesMode] = useState('file'); // 'file' or 'paste'
  const notesFileRef = useRef(null);
  const examFileRef = useRef(null);

  const formatSize = (bytes) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="border border-line rounded-xl overflow-hidden bg-white shadow-sm">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        disabled={disabled}
        className="w-full flex items-center justify-between px-6 py-5 bg-sand/30 hover:bg-sand transition-colors cursor-pointer border-none text-left disabled:opacity-50"
      >
        <div className="flex items-center gap-4">
          <svg
            className={`text-slate transition-transform duration-200 ${isExpanded ? 'rotate-90' : ''}`}
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
          <span className="text-base font-medium text-ink">
            Add optional context
          </span>
          <span className="text-xs text-muted bg-line/30 border border-line px-2 py-0.5 rounded-full font-medium">
            recommended
          </span>
        </div>
      </button>

      {isExpanded && (
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-line">
          <div className="border border-line rounded-xl p-5 bg-cream/30">
            <h4 className="text-base font-medium text-ink mb-1">
              Upload your notes
            </h4>
            <p className="text-sm text-slate mb-5">
              We will detect what you missed
            </p>

            <div className="flex gap-2 mb-4">
              <button
                onClick={() => setNotesMode('file')}
                className={`px-4 py-1.5 text-sm rounded-md border-none cursor-pointer transition-colors ${
                  notesMode === 'file'
                    ? 'bg-forest/10 text-forest font-medium'
                    : 'bg-sand text-slate hover:bg-line/50'
                }`}
              >
                Upload file
              </button>
              <button
                onClick={() => setNotesMode('paste')}
                className={`px-4 py-1.5 text-sm rounded-md border-none cursor-pointer transition-colors ${
                  notesMode === 'paste'
                    ? 'bg-forest/10 text-forest font-medium'
                    : 'bg-sand text-slate hover:bg-line/50'
                }`}
              >
                Paste text
              </button>
            </div>

            {notesMode === 'file' ? (
              <>
                <input
                  ref={notesFileRef}
                  type="file"
                  accept=".pdf,.docx,.txt"
                  onChange={(e) => onUserNotesFileChange(e.target.files[0] || null)}
                  className="hidden"
                />
                {userNotesFile ? (
                  <div className="flex items-center gap-3 p-3 bg-white border border-line rounded-lg shadow-sm">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-forest)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                    <span className="text-sm text-ink flex-1 truncate font-medium">
                      {userNotesFile.name}
                    </span>
                    <button
                      onClick={() => onUserNotesFileChange(null)}
                      className="text-muted hover:text-red hover:bg-red/10 p-1 rounded transition-colors border-none bg-transparent cursor-pointer"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => notesFileRef.current?.click()}
                    disabled={disabled}
                    className="w-full py-4 border-2 border-dashed border-line rounded-lg text-sm text-slate hover:border-forest/40 hover:bg-white transition-all cursor-pointer bg-transparent disabled:opacity-50"
                  >
                    PDF, DOCX, or TXT
                  </button>
                )}
              </>
            ) : (
              <textarea
                value={userNotes}
                onChange={(e) => onUserNotesChange(e.target.value)}
                disabled={disabled}
                placeholder="Or paste your notes here..."
                rows={4}
                className="w-full px-4 py-3 text-sm bg-white border border-line rounded-lg placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest resize-none disabled:opacity-50 shadow-sm transition-all"
              />
            )}
          </div>

          <div className="border border-line rounded-xl p-5 bg-cream/30">
            <h4 className="text-base font-medium text-ink mb-1">
              Upload past exam papers
            </h4>
            <p className="text-sm text-slate mb-5">
              We generate questions in your professor's style
            </p>

            <input
              ref={examFileRef}
              type="file"
              accept=".pdf"
              multiple
              onChange={(e) => {
                const files = Array.from(e.target.files || []);
                onExamPapersChange([...examPapers, ...files].slice(0, 3));
              }}
              className="hidden"
            />

            {examPapers.length > 0 && (
              <div className="space-y-2 mb-4">
                {examPapers.map((paper, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-white border border-line rounded-lg shadow-sm">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--color-forest)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                    <span className="text-sm text-ink flex-1 truncate font-medium">
                      {paper.name}
                    </span>
                    <span className="text-xs text-muted">
                      {formatSize(paper.size)}
                    </span>
                    <button
                      onClick={() => {
                        const updated = examPapers.filter((_, idx) => idx !== i);
                        onExamPapersChange(updated);
                      }}
                      className="text-muted hover:text-red hover:bg-red/10 p-1 rounded transition-colors border-none bg-transparent cursor-pointer"
                    >
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                    </button>
                  </div>
                ))}
              </div>
            )}

            {examPapers.length < 3 && (
              <button
                onClick={() => examFileRef.current?.click()}
                disabled={disabled}
                className="w-full py-4 border-2 border-dashed border-line rounded-lg text-sm text-slate hover:border-forest/40 hover:bg-white transition-all cursor-pointer bg-transparent disabled:opacity-50"
              >
                {examPapers.length > 0 ? 'Add another PDF' : 'PDF files (up to 3)'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
