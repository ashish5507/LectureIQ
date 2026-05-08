/**
 * LectureIQ — AudioPlayer Component
 * Custom HTML5 audio/video player with timestamp bookmarks.
 */

import React, { useRef, useState, useEffect, useCallback, forwardRef, useImperativeHandle } from 'react';

const AudioPlayer = forwardRef(function AudioPlayer({ src, type = 'audio', bookmarks = [] }, ref) {
  const mediaRef = useRef(null);
  const progressRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [playbackRate, setPlaybackRate] = useState(1);

  useImperativeHandle(ref, () => ({
    seekTo: (time) => {
      if (mediaRef.current) {
        mediaRef.current.currentTime = time;
        if (!isPlaying) {
          mediaRef.current.play();
          setIsPlaying(true);
        }
      }
    },
  }));

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const togglePlay = useCallback(() => {
    if (!mediaRef.current) return;
    if (isPlaying) {
      mediaRef.current.pause();
    } else {
      mediaRef.current.play();
    }
    setIsPlaying(!isPlaying);
  }, [isPlaying]);

  const handleTimeUpdate = useCallback(() => {
    if (mediaRef.current) {
      setCurrentTime(mediaRef.current.currentTime);
    }
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (mediaRef.current) {
      setDuration(mediaRef.current.duration);
    }
  }, []);

  const handleProgressClick = useCallback((e) => {
    if (!progressRef.current || !mediaRef.current) return;
    const rect = progressRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = x / rect.width;
    mediaRef.current.currentTime = pct * duration;
  }, [duration]);

  const handleVolumeChange = useCallback((e) => {
    const v = parseFloat(e.target.value);
    setVolume(v);
    if (mediaRef.current) mediaRef.current.volume = v;
  }, []);

  const cycleSpeed = useCallback(() => {
    const speeds = [0.5, 0.75, 1, 1.25, 1.5, 2];
    const idx = speeds.indexOf(playbackRate);
    const next = speeds[(idx + 1) % speeds.length];
    setPlaybackRate(next);
    if (mediaRef.current) mediaRef.current.playbackRate = next;
  }, [playbackRate]);

  const skip = useCallback((seconds) => {
    if (mediaRef.current) {
      mediaRef.current.currentTime = Math.max(0, Math.min(duration, mediaRef.current.currentTime + seconds));
    }
  }, [duration]);

  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="bg-white border border-[#E5E4DF] rounded-[8px] p-4">
      {type === 'video' ? (
        <video
          ref={mediaRef}
          src={src}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />
      ) : (
        <audio
          ref={mediaRef}
          src={src}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      <div
        ref={progressRef}
        onClick={handleProgressClick}
        className="relative h-2 bg-[#F2F1EE] rounded-full cursor-pointer mb-4 group"
      >
        <div
          className="absolute top-0 left-0 h-full bg-[#1C3F2B] rounded-full transition-[width] duration-100"
          style={{ width: `${progress}%` }}
        />

        <div
          className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-[#1C3F2B] rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ left: `${progress}%`, marginLeft: '-6px' }}
        />

        {bookmarks.map((bm, i) => {
          const pos = duration > 0 ? (bm.time / duration) * 100 : 0;
          return (
            <div
              key={i}
              className="absolute top-1/2 -translate-y-1/2 w-1 h-3 bg-[#1C3F2B]/40 rounded-full"
              style={{ left: `${pos}%` }}
              title={bm.label || formatTime(bm.time)}
            />
          );
        })}
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={() => skip(-10)}
          className="p-1.5 text-[#6B6B63] hover:text-[#1A1A18] transition-colors border-none bg-transparent cursor-pointer"
          title="Back 10s"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="1 4 1 10 7 10" />
            <path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
          </svg>
        </button>

        <button
          onClick={togglePlay}
          className="w-9 h-9 flex items-center justify-center bg-[#1C3F2B] text-white rounded-full hover:bg-[#152E20] transition-colors border-none cursor-pointer"
        >
          {isPlaying ? (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" />
              <rect x="14" y="4" width="4" height="16" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
          )}
        </button>

        <button
          onClick={() => skip(10)}
          className="p-1.5 text-[#6B6B63] hover:text-[#1A1A18] transition-colors border-none bg-transparent cursor-pointer"
          title="Forward 10s"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10" />
            <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
        </button>

        <span className="text-[13px] text-[#6B6B63] font-mono min-w-[90px]">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <div className="flex-1" />

        <button
          onClick={cycleSpeed}
          className="px-2 py-1 text-[12px] font-medium text-[#6B6B63] bg-[#F2F1EE] rounded-[4px] hover:bg-[#E5E4DF] transition-colors border-none cursor-pointer"
        >
          {playbackRate}x
        </button>

        <div className="flex items-center gap-1.5">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#6B6B63" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
            <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
          </svg>
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={handleVolumeChange}
            className="w-16 h-1 accent-[#1C3F2B]"
          />
        </div>
      </div>
    </div>
  );
});

export default AudioPlayer;
