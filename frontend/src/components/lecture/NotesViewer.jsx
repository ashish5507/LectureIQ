/**
 * LectureIQ — NotesViewer Component
 * Renders structured markdown notes with clickable timestamps
 * and a sticky table of contents sidebar.
 */

import React, { useState, useMemo, useCallback } from 'react';
import ReactMarkdown from 'react-markdown';

export default function NotesViewer({ notes, onTimestampClick }) {
  const [copied, setCopied] = useState(false);

  /**
   * Extract H2 headings for the table of contents.
   */
  const headings = useMemo(() => {
    if (!notes) return [];
    const regex = /^## (.+?)(?:\s*\[(\d+:\d+)\])?$/gm;
    const results = [];
    let match;
    while ((match = regex.exec(notes)) !== null) {
      results.push({
        text: match[1].replace(/\[.*?\]/g, '').trim(),
        timestamp: match[2] || null,
        id: match[1].replace(/[^a-zA-Z0-9]/g, '-').toLowerCase(),
      });
    }
    return results;
  }, [notes]);

  /**
   * Parse timestamp string "MM:SS" to seconds.
   */
  const parseTimestamp = useCallback((ts) => {
    const parts = ts.split(':');
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  }, []);

  /**
   * Handle timestamp click — seeks the player.
   */
  const handleTimestampClick = useCallback((timestamp) => {
    if (onTimestampClick) {
      const seconds = parseTimestamp(timestamp);
      onTimestampClick(seconds);
    }
  }, [onTimestampClick, parseTimestamp]);

  /**
   * Custom renderers for ReactMarkdown to inject timestamp badges.
   */
  const components = useMemo(() => ({
    h2: ({ children }) => {
      const text = String(children);
      const tsMatch = text.match(/\[(\d+:\d+)\]/);
      const cleanText = text.replace(/\[(\d+:\d+)\]/g, '').trim();
      const id = cleanText.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();

      return (
        <h2 id={id} className="flex items-center justify-between gap-3 group">
          <span>{cleanText}</span>
          {tsMatch && (
            <button
              onClick={() => handleTimestampClick(tsMatch[1])}
              className="timestamp-badge opacity-80 group-hover:opacity-100 flex-shrink-0"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              {tsMatch[1]}
            </button>
          )}
        </h2>
      );
    },

    h3: ({ children }) => {
      const text = String(children);
      const tsMatch = text.match(/\[(\d+:\d+)\]/);
      const cleanText = text.replace(/\[(\d+:\d+)\]/g, '').trim();

      return (
        <h3 className="flex items-center gap-2">
          <span>{cleanText}</span>
          {tsMatch && (
            <button
              onClick={() => handleTimestampClick(tsMatch[1])}
              className="timestamp-badge text-[11px] opacity-70 hover:opacity-100"
            >
              {tsMatch[1]}
            </button>
          )}
        </h3>
      );
    },

    p: ({ children }) => {
      return <p>{processInlineTimestamps(children, handleTimestampClick)}</p>;
    },

    li: ({ children }) => {
      return <li>{processInlineTimestamps(children, handleTimestampClick)}</li>;
    },
  }), [handleTimestampClick]);

  if (!notes) {
    return (
      <div className="py-12 text-center">
        <p className="text-[15px] text-muted">No notes available yet.</p>
      </div>
    );
  }

  return (
    <div className="flex gap-8">
      <div className="flex-1 min-w-0">
        <div className="flex justify-end mb-4">
          <button
            onClick={() => {
              navigator.clipboard.writeText(notes);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate bg-white shadow-sm border border-line hover:border-forest/30 rounded transition-all cursor-pointer"
          >
            {copied ? (
              <>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--color-forest)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
                <span className="text-forest">Copied!</span>
              </>
            ) : (
              <>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                  <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                </svg>
                Copy all
              </>
            )}
          </button>
        </div>

        <div className="markdown-content">
          <ReactMarkdown components={components}>{notes}</ReactMarkdown>
        </div>
      </div>

      {headings.length > 0 && (
        <aside className="hidden lg:block w-[240px] flex-shrink-0">
          <div className="sticky top-20">
            <p className="text-xs font-medium uppercase tracking-wider text-muted mb-3">
              Contents
            </p>
            <nav className="space-y-1.5">
              {headings.map((heading, i) => (
                <a
                  key={i}
                  href={`#${heading.id}`}
                  className="block text-sm text-slate hover:text-forest transition-colors py-0.5 truncate no-underline"
                >
                  {heading.text}
                </a>
              ))}
            </nav>
          </div>
        </aside>
      )}
    </div>
  );
}

/**
 * Process children to replace inline [MM:SS] timestamps with clickable badges.
 */
function processInlineTimestamps(children, onClick) {
  if (typeof children === 'string') {
    const parts = children.split(/(\[\d+:\d+\])/g);
    return parts.map((part, i) => {
      const match = part.match(/^\[(\d+:\d+)\]$/);
      if (match) {
        return (
          <button
            key={i}
            onClick={() => onClick(match[1])}
            className="timestamp-badge inline mx-0.5 text-xs"
          >
            {match[1]}
          </button>
        );
      }
      return part;
    });
  }
  return children;
}