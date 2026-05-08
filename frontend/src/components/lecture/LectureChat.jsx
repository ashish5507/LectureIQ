/**
 * LectureIQ — LectureChat Component
 * Chat interface for asking questions about the lecture.
 * Uses RAG over transcript chunks for grounded answers.
 */

import React, { useState, useRef, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chatAPI } from '../../lib/api';
import Button from '../ui/Button';

const SUGGESTED_QUESTIONS = [
  'Summarize the key points',
  'What were the most important concepts?',
  'What should I focus on for the exam?',
  'Explain the main topic in simple terms',
];

export default function LectureChat({ lectureId, lectureTitle, onTimestampClick }) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState('');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['chat', lectureId],
    queryFn: () => chatAPI.history(lectureId),
    enabled: !!lectureId,
  });

  const sendMutation = useMutation({
    mutationFn: (msg) => chatAPI.send(lectureId, msg),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chat', lectureId] });
      setMessage('');
    },
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sendMutation.isPending]);

  const handleSend = () => {
    const trimmed = message.trim();
    if (!trimmed || sendMutation.isPending) return;
    sendMutation.mutate(trimmed);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSuggestion = (q) => {
    setMessage(q);
    sendMutation.mutate(q);
  };

  /**
   * Render message content with clickable timestamps.
   */
  const renderContent = (text) => {
    const parts = text.split(/(\[\d+:\d+\])/g);
    return parts.map((part, i) => {
      const match = part.match(/^\[(\d+:\d+)\]$/);
      if (match) {
        return (
          <button
            key={i}
            onClick={() => {
              const ts = match[1];
              const p = ts.split(':');
              const seconds = parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
              onTimestampClick?.(seconds);
            }}
            className="timestamp-badge inline mx-0.5 text-xs"
          >
            {match[1]}
          </button>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className="flex flex-col h-[600px] border border-line rounded-xl bg-white shadow-sm overflow-hidden">
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-6">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 border-2 border-forest border-t-transparent rounded-full animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full py-8">
            <div className="w-14 h-14 bg-forest/5 rounded-2xl flex items-center justify-center mb-5">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-forest)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
            </div>
            <p className="text-base font-medium text-ink mb-2">
              Ask anything about this lecture
            </p>
            <p className="text-sm text-slate mb-8 text-center max-w-sm">
              Get answers grounded strictly in what was taught.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              {SUGGESTED_QUESTIONS.map((q, i) => (
                <button
                  key={i}
                  onClick={() => handleSuggestion(q)}
                  disabled={sendMutation.isPending}
                  className="px-4 py-2 text-sm font-medium text-slate bg-sand hover:bg-line hover:text-ink rounded-full transition-colors border-none cursor-pointer disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] px-5 py-3.5 rounded-2xl ${
                  msg.role === 'user'
                    ? 'bg-forest text-white rounded-br-sm'
                    : 'bg-sand border border-transparent text-ink rounded-bl-sm'
                }`}
              >
                <p className="text-sm leading-relaxed whitespace-pre-wrap">
                  {msg.role === 'assistant' ? renderContent(msg.content) : msg.content}
                </p>
              </div>
            </div>
          ))
        )}

        {sendMutation.isPending && (
          <div className="flex justify-start">
            <div className="bg-sand border border-transparent rounded-2xl rounded-bl-sm px-5 py-4">
              <div className="flex gap-2">
                <span className="w-2 h-2 bg-muted rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-2 h-2 bg-muted rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-2 h-2 bg-muted rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-line bg-cream/30 px-4 py-4">
        <div className="flex items-end gap-3 bg-white border border-line rounded-xl p-2 focus-within:border-forest/50 focus-within:ring-2 focus-within:ring-forest/10 transition-all">
          <textarea
            ref={inputRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about this lecture..."
            rows={1}
            className="flex-1 px-3 py-2 text-sm bg-transparent border-none placeholder:text-muted focus:outline-none resize-none"
            style={{ minHeight: '40px', maxHeight: '120px' }}
          />
          <Button
            variant="primary"
            size="md"
            onClick={handleSend}
            disabled={!message.trim() || sendMutation.isPending}
            loading={sendMutation.isPending}
            className="shrink-0 rounded-lg !px-3"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </Button>
        </div>
      </div>
    </div>
  );
}
