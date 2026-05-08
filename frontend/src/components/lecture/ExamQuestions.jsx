/**
 * LectureIQ — ExamQuestions Component
 * Displays generated exam questions with filter bar and answer reveal.
 */

import React, { useState, useMemo } from 'react';
import Badge from '../ui/Badge';

export default function ExamQuestions({
  questions = [],
  examStyleQuestions = [],
  hasExamPapers = false,
  onTimestampClick,
}) {
  const [filter, setFilter] = useState('all'); // all, mcq, short, long
  const [mode, setMode] = useState('standard'); // standard, exam_style
  const [revealedAnswers, setRevealedAnswers] = useState({});

  const activeQuestions = mode === 'exam_style' && examStyleQuestions.length > 0
    ? examStyleQuestions
    : questions;

  const filteredQuestions = useMemo(() => {
    if (filter === 'all') return activeQuestions;
    return activeQuestions.filter((q) => q.type === filter);
  }, [activeQuestions, filter]);

  const toggleAnswer = (index) => {
    setRevealedAnswers((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const difficultyColor = (d) => {
    if (d === 'easy') return 'green';
    if (d === 'medium') return 'yellow';
    if (d === 'hard') return 'red';
    return 'default';
  };

  const typeLabel = (t) => {
    if (t === 'mcq') return 'MCQ';
    if (t === 'short') return 'Short Answer';
    if (t === 'long') return 'Long Answer';
    return t;
  };

  if (!questions.length) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-muted">No questions generated yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          {['all', 'mcq', 'short', 'long'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border-none cursor-pointer transition-colors ${filter === f
                  ? 'bg-forest/10 text-forest'
                  : 'bg-sand text-slate hover:bg-line'
                }`}
            >
              {f === 'all' ? 'All' : typeLabel(f)}
            </button>
          ))}
        </div>

        {hasExamPapers && examStyleQuestions.length > 0 && (
          <div className="flex items-center gap-1 bg-sand rounded-lg p-1">
            <button
              onClick={() => setMode('standard')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border-none cursor-pointer transition-colors ${mode === 'standard'
                  ? 'bg-white text-ink shadow-sm'
                  : 'text-slate hover:text-ink'
                }`}
            >
              Standard questions
            </button>
            <button
              onClick={() => setMode('exam_style')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border-none cursor-pointer transition-colors ${mode === 'exam_style'
                  ? 'bg-white text-ink shadow-sm'
                  : 'text-slate hover:text-ink'
                }`}
            >
              Exam-style questions
            </button>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {filteredQuestions.map((q, index) => (
          <div
            key={index}
            className="border border-line rounded-xl p-5 bg-white shadow-sm"
          >
            <div className="flex items-start gap-3 mb-3">
              <span className="flex-shrink-0 w-7 h-7 bg-sand rounded-md flex items-center justify-center text-xs font-semibold text-slate">
                {index + 1}
              </span>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Badge color="accent" size="sm">{typeLabel(q.type)}</Badge>
                  <Badge color={difficultyColor(q.difficulty)} size="sm">
                    {q.difficulty}
                  </Badge>
                </div>
                <p className="text-base text-ink font-medium leading-relaxed">
                  {q.question}
                </p>
              </div>
            </div>

            {q.type === 'mcq' && q.options && (
              <div className="ml-10 space-y-2 mb-3">
                {q.options.map((opt, oi) => {
                  const letter = String.fromCharCode(65 + oi);
                  const isCorrect = revealedAnswers[index] && q.correct_answer === letter;
                  return (
                    <div
                      key={oi}
                      className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm border ${isCorrect
                          ? 'border-forest/30 bg-forest/5 text-forest font-medium'
                          : revealedAnswers[index] ? 'border-transparent text-slate' : 'border-transparent text-ink hover:bg-sand'
                        }`}
                    >
                      <span className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs flex-shrink-0 transition-colors ${isCorrect
                          ? 'border-forest bg-forest text-white'
                          : 'border-line text-slate'
                        }`}>
                        {isCorrect ? '✓' : letter}
                      </span>
                      <span>{typeof opt === 'string' ? opt.replace(/^[A-D]\.\s*/, '') : opt}</span>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="ml-10 flex items-center justify-between mt-4">
              <button
                onClick={() => toggleAnswer(index)}
                className="text-sm font-medium text-forest hover:text-forest-dark border-none bg-transparent cursor-pointer transition-colors"
              >
                {revealedAnswers[index]
                  ? 'Hide answer'
                  : q.type === 'mcq' ? 'Reveal answer' : 'Show model answer'
                }
              </button>

              {q.source_timestamp && (
                <button
                  onClick={() => onTimestampClick?.(q.source_timestamp)}
                  className="timestamp-badge text-xs"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polygon points="5 3 19 12 5 21 5 3" />
                  </svg>
                  {q.source_timestamp}
                </button>
              )}
            </div>

            {revealedAnswers[index] && q.type !== 'mcq' && (
              <div className="ml-10 mt-4 p-4 bg-sand rounded-lg border border-line">
                <p className="text-xs font-medium uppercase tracking-wider text-muted mb-2">
                  Model Answer
                </p>
                <p className="text-sm text-ink leading-relaxed">
                  {q.model_answer || q.correct_answer || "No model answer provided by the generator."}
                </p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}