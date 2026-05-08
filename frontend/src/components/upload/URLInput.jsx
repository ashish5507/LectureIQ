/**
 * LectureIQ — URLInput Component
 * Large input field for pasting YouTube or video URLs.
 */

import React from 'react';

export default function URLInput({ value, onChange, disabled = false }) {
  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      onChange(text);
    } catch {
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative">
        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
          placeholder="https://youtube.com/watch?v=..."
          className="w-full px-5 py-4 pr-24 text-base text-ink bg-white border border-line rounded-xl placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-forest/20 focus:border-forest transition-all disabled:opacity-50 shadow-sm"
        />
        <button
          onClick={handlePaste}
          disabled={disabled}
          className="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-2 text-sm font-medium text-forest bg-forest/10 hover:bg-forest/20 rounded-lg transition-colors cursor-pointer disabled:opacity-50 border-none"
        >
          Paste
        </button>
      </div>
      <p className="text-sm text-muted">
        Supported: YouTube, Vimeo, any direct video URL
      </p>
    </div>
  );
}
