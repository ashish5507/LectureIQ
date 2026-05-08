/**
 * LectureIQ — FileDropzone Component
 * Drag-and-drop file upload zone for lecture media files.
 */

import React, { useState, useRef, useCallback } from 'react';

const ALLOWED_EXTENSIONS = ['mp4', 'mov', 'mkv', 'mp3', 'wav', 'm4a'];
const MAX_SIZE_MB = 500;

export default function FileDropzone({ file, onFileSelect, disabled = false }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const validateFile = useCallback((f) => {
    const ext = f.name.split('.').pop()?.toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      return `Unsupported file type .${ext}`;
    }
    if (f.size > MAX_SIZE_MB * 1024 * 1024) {
      return `File too large (max ${MAX_SIZE_MB}MB)`;
    }
    return null;
  }, []);

  const handleFile = useCallback((f) => {
    const error = validateFile(f);
    if (error) {
      alert(error);
      return;
    }
    onFileSelect(f);
  }, [validateFile, onFileSelect]);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled) return;
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }, [disabled, handleFile]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleClick = useCallback(() => {
    if (!disabled) fileInputRef.current?.click();
  }, [disabled]);

  const handleInputChange = useCallback((e) => {
    const f = e.target.files[0];
    if (f) handleFile(f);
  }, [handleFile]);

  const formatSize = (bytes) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (file) {
    return (
      <div className="border border-line rounded-xl p-5 bg-white shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-forest/5 rounded-lg flex items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-forest)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-base font-medium text-ink truncate mb-1">
              {file.name}
            </p>
            <p className="text-sm text-muted">
              {formatSize(file.size)}
            </p>
          </div>
          <button
            onClick={() => onFileSelect(null)}
            disabled={disabled}
            className="p-2 text-muted hover:text-red hover:bg-red/10 rounded-md transition-colors cursor-pointer border-none bg-transparent disabled:opacity-50"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".mp4,.mov,.mkv,.mp3,.wav,.m4a"
        onChange={handleInputChange}
        className="hidden"
      />
      <div
        onClick={handleClick}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        className={`
          border-2 border-dashed rounded-xl
          flex flex-col items-center justify-center
          py-14 px-6
          cursor-pointer bg-white
          transition-all duration-200 shadow-sm
          ${disabled ? 'opacity-50 cursor-not-allowed' : ''}
          ${
            isDragging
              ? 'border-forest bg-forest/5'
              : 'border-line hover:border-forest/40 hover:bg-sand/50'
          }
        `}
      >
        <div className="mb-4 text-slate">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>
        <p className="text-lg font-medium text-ink mb-2">
          Drag your lecture here
        </p>
        <p className="text-sm text-slate mb-4">
          or click to browse
        </p>
        <p className="text-xs text-muted">
          Supports: MP4, MOV, MP3, WAV, M4A — up to 500MB
        </p>
      </div>
    </>
  );
}
