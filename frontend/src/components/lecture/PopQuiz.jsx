/**
 * LectureIQ — PopQuiz Component
 * Interactive quiz with start screen, question flow,
 * feedback, and results with performance breakdown.
 */

import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { useQuiz } from '../../hooks/useQuiz';

export default function PopQuiz({ lectureId, quizQuestions = [], onTimestampClick }) {
  const {
    phase,
    currentIndex,
    currentQuestion,
    selectedAnswer,
    showFeedback,
    activeQuestions,
    score,
    wrongAnswers,
    topicPerformance,
    startQuiz,
    selectAnswer,
    nextQuestion,
    saveAttempt,
    retakeQuiz,
    isSaving,
  } = useQuiz(lectureId, quizQuestions);

  useEffect(() => {
    if (phase === 'results') {
      saveAttempt();
    }
  }, [phase]);

  if (!quizQuestions.length) {
    return (
      <div className="py-12 text-center">
        <p className="text-sm text-muted">No quiz questions available yet.</p>
      </div>
    );
  }

  if (phase === 'start') {
    return (
      <div className="max-w-[400px] mx-auto py-12 text-center">
        <div className="w-14 h-14 bg-forest/10 rounded-xl flex items-center justify-center mx-auto mb-5">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-forest)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        </div>
        <h3 className="text-xl font-medium text-ink mb-2">
          Test your knowledge
        </h3>
        <p className="text-sm text-slate mb-8">
          {quizQuestions.length} questions available. Choose how many you want.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
          {[5, 10, 15].filter(n => n <= quizQuestions.length).map((count) => (
            <button
              key={count}
              onClick={() => startQuiz(count)}
              className="px-5 py-2.5 text-sm font-medium text-ink bg-white border border-line rounded-md hover:border-forest/40 transition-colors cursor-pointer shadow-sm"
            >
              {count} questions
            </button>
          ))}
          {quizQuestions.length > 5 && (
            <button
              onClick={() => startQuiz(quizQuestions.length)}
              className="px-5 py-2.5 text-sm font-medium text-forest bg-forest/10 border border-transparent rounded-md hover:bg-forest/20 transition-colors cursor-pointer"
            >
              All ({quizQuestions.length})
            </button>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'quiz' && currentQuestion) {
    const progress = ((currentIndex + 1) / activeQuestions.length) * 100;
    const correctLetter = currentQuestion.correct_answer;

    return (
      <div className="max-w-[600px] mx-auto py-6">
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm font-medium text-slate">
              Question {currentIndex + 1} of {activeQuestions.length}
            </span>
            <Badge color={
              currentQuestion.difficulty === 'easy' ? 'green' :
              currentQuestion.difficulty === 'hard' ? 'red' : 'yellow'
            } size="sm">
              {currentQuestion.difficulty}
            </Badge>
          </div>
          <div className="h-2 bg-sand rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-forest rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        <h3 className="text-xl font-medium text-ink mb-8 leading-relaxed">
          {currentQuestion.question}
        </h3>

        <div className="space-y-4 mb-8">
          {(currentQuestion.options || []).map((opt, i) => {
            const letter = String.fromCharCode(65 + i);
            const isSelected = selectedAnswer === letter;
            const isCorrect = letter === correctLetter;
            const showCorrect = showFeedback && isCorrect;
            const showWrong = showFeedback && isSelected && !isCorrect;

            return (
              <motion.button
                key={i}
                whileTap={{ scale: showFeedback ? 1 : 0.98 }}
                onClick={() => selectAnswer(letter)}
                disabled={showFeedback}
                className={`
                  w-full text-left px-5 py-4 rounded-xl
                  border-2 transition-all duration-200
                  cursor-pointer disabled:cursor-default
                  ${showCorrect
                    ? 'border-forest bg-forest/5'
                    : showWrong
                    ? 'border-red bg-red/5'
                    : isSelected
                    ? 'border-forest bg-forest/5 shadow-sm'
                    : 'border-line hover:border-forest/40 bg-white shadow-sm'
                  }
                `}
              >
                <div className="flex items-center gap-4">
                  <span className={`
                    w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 transition-colors
                    ${showCorrect
                      ? 'bg-forest text-white'
                      : showWrong
                      ? 'bg-red text-white'
                      : isSelected
                      ? 'bg-forest text-white'
                      : 'bg-sand text-slate border border-line'
                    }
                  `}>
                    {showCorrect ? '✓' : showWrong ? '✕' : letter}
                  </span>
                  <span className={`text-base ${
                    showCorrect ? 'text-forest font-medium' :
                    showWrong ? 'text-red font-medium' :
                    'text-ink'
                  }`}>
                    {typeof opt === 'string' ? opt.replace(/^[A-D]\.\s*/, '') : opt}
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {showFeedback && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {selectedAnswer === correctLetter ? (
              <div className="p-4 bg-forest/10 border border-forest/20 rounded-xl">
                <p className="text-sm text-forest font-medium mb-1">Correct! ✓</p>
                {currentQuestion.explanation && (
                  <p className="text-sm text-forest/80">{currentQuestion.explanation}</p>
                )}
              </div>
            ) : (
              <div className="p-4 bg-red/10 border border-red/20 rounded-xl">
                <p className="text-sm text-red font-medium mb-1">
                  Incorrect. The answer is {correctLetter}.
                </p>
                {currentQuestion.explanation && (
                  <p className="text-sm text-red/80">{currentQuestion.explanation}</p>
                )}
                {currentQuestion.source_timestamp && (
                  <button
                    onClick={() => onTimestampClick?.(currentQuestion.source_timestamp)}
                    className="mt-3 timestamp-badge text-xs"
                  >
                    Re-watch at [{currentQuestion.source_timestamp}]
                  </button>
                )}
              </div>
            )}

            <div className="flex justify-end pt-2">
              <Button onClick={nextQuestion} variant="primary" size="lg">
                {currentIndex >= activeQuestions.length - 1 ? 'See results' : 'Next question'}
              </Button>
            </div>
          </motion.div>
        )}
      </div>
    );
  }

  if (phase === 'results') {
    const pct = Math.round((score / activeQuestions.length) * 100);
    const scoreColor = pct >= 80 ? 'var(--color-forest)' : pct >= 50 ? 'var(--color-amber)' : 'var(--color-red)';

    return (
      <div className="max-w-[600px] mx-auto py-8">
        <div className="text-center mb-10">
          <p className="text-5xl font-semibold mb-2" style={{ color: scoreColor }}>
            {score}/{activeQuestions.length}
          </p>
          <p className="text-base text-slate font-medium">
            You scored {pct}%
          </p>
        </div>

        {topicPerformance.length > 0 && (
          <div className="mb-10 bg-white border border-line rounded-xl p-6 shadow-sm">
            <h4 className="text-base font-medium text-ink mb-4">
              Performance by topic
            </h4>
            <div className="space-y-4">
              {topicPerformance.map((tp, i) => (
                <div key={i} className="flex items-center gap-4">
                  <span className="text-sm text-slate w-[180px] truncate font-medium">
                    {tp.topic}
                  </span>
                  <div className="flex-1 h-2.5 bg-sand rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-1000"
                      style={{
                        width: `${tp.percentage}%`,
                        backgroundColor: tp.percentage >= 80 ? 'var(--color-forest)' : tp.percentage >= 50 ? 'var(--color-amber)' : 'var(--color-red)',
                      }}
                    />
                  </div>
                  <span className="text-xs font-medium text-muted w-[50px] text-right">
                    {tp.correct}/{tp.total}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {wrongAnswers.length > 0 && (
          <div className="mb-10">
            <h4 className="text-base font-medium text-ink mb-4">
              Questions to review
            </h4>
            <div className="space-y-4">
              {wrongAnswers.map((wa, i) => (
                <div key={i} className="p-4 border border-line bg-white rounded-xl shadow-sm">
                  <p className="text-sm text-ink font-medium mb-3 leading-relaxed">{wa.question}</p>
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="text-xs font-medium text-red bg-red/10 px-2 py-1 rounded">
                      Your answer: {wa.selected_answer}
                    </span>
                    <span className="text-xs font-medium text-forest bg-forest/10 px-2 py-1 rounded">
                      Correct: {wa.correct_answer}
                    </span>
                    {wa.source_timestamp && (
                      <button
                        onClick={() => onTimestampClick?.(wa.source_timestamp)}
                        className="timestamp-badge text-xs"
                      >
                        Re-watch [{wa.source_timestamp}]
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-center gap-3">
          <Button onClick={retakeQuiz} variant="primary" size="lg">
            Retake quiz
          </Button>
        </div>
      </div>
    );
  }

  return null;
}
