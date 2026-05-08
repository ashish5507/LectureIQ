/**
 * LectureIQ — Quiz Hook
 * Manages quiz state: question selection, shuffling, answering, and scoring.
 */

import { useState, useCallback, useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { quizAPI } from '../lib/api';
import toast from 'react-hot-toast';

/**
 * Shuffle an array using Fisher-Yates algorithm.
 */
function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * @param {string} lectureId - UUID of the lecture
 * @param {Array} quizQuestions - Array of quiz question objects
 */
export function useQuiz(lectureId, quizQuestions = []) {
  const queryClient = useQueryClient();

  const [phase, setPhase] = useState('start'); // 'start', 'quiz', 'results'
  const [questionCount, setQuestionCount] = useState(10);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [answers, setAnswers] = useState([]);

  const [activeQuestions, setActiveQuestions] = useState([]);

  /**
   * Start a new quiz with the selected number of questions.
   */
  const startQuiz = useCallback((count) => {
    const numQuestions = Math.min(count, quizQuestions.length);
    const shuffled = shuffleArray(quizQuestions).slice(0, numQuestions);
    setActiveQuestions(shuffled);
    setQuestionCount(numQuestions);
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowFeedback(false);
    setAnswers([]);
    setPhase('quiz');
  }, [quizQuestions]);

  /**
   * Get the current question.
   */
  const currentQuestion = useMemo(() => {
    return activeQuestions[currentIndex] || null;
  }, [activeQuestions, currentIndex]);

  /**
   * Select an answer for the current question.
   */
  const selectAnswer = useCallback((answer) => {
    if (showFeedback) return; // Can't change after revealing

    setSelectedAnswer(answer);
    setShowFeedback(true);

    const isCorrect = answer === currentQuestion?.correct_answer;

    setAnswers((prev) => [
      ...prev,
      {
        question_index: currentIndex,
        selected_answer: answer,
        is_correct: isCorrect,
        correct_answer: currentQuestion?.correct_answer || '',
        topic: currentQuestion?.topic || '',
        source_timestamp: currentQuestion?.source_timestamp || '',
      },
    ]);
  }, [showFeedback, currentQuestion, currentIndex]);

  /**
   * Move to the next question or finish the quiz.
   */
  const nextQuestion = useCallback(() => {
    if (currentIndex >= activeQuestions.length - 1) {
      setPhase('results');
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setShowFeedback(false);
    }
  }, [currentIndex, activeQuestions.length]);

  /**
   * Calculate the final score.
   */
  const score = useMemo(() => {
    return answers.filter((a) => a.is_correct).length;
  }, [answers]);

  /**
   * Get wrong answers with topics for the results screen.
   */
  const wrongAnswers = useMemo(() => {
    return answers
      .filter((a) => !a.is_correct)
      .map((a) => ({
        ...a,
        question: activeQuestions[a.question_index]?.question || '',
        explanation: activeQuestions[a.question_index]?.explanation || '',
      }));
  }, [answers, activeQuestions]);

  /**
   * Performance breakdown by topic.
   */
  const topicPerformance = useMemo(() => {
    const topics = {};
    answers.forEach((a) => {
      const topic = a.topic || 'General';
      if (!topics[topic]) {
        topics[topic] = { correct: 0, total: 0 };
      }
      topics[topic].total += 1;
      if (a.is_correct) topics[topic].correct += 1;
    });
    return Object.entries(topics).map(([topic, data]) => ({
      topic,
      correct: data.correct,
      total: data.total,
      percentage: Math.round((data.correct / data.total) * 100),
    }));
  }, [answers]);

  /**
   * Save quiz attempt to the server.
   */
  const saveAttemptMutation = useMutation({
    mutationFn: (data) => quizAPI.submitAttempt(lectureId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['quiz-attempts', lectureId] });
    },
    onError: (error) => {
      toast.error('Failed to save quiz results');
    },
  });

  const saveAttempt = useCallback(() => {
    saveAttemptMutation.mutate({
      answers,
      score,
      total_questions: activeQuestions.length,
    });
  }, [answers, score, activeQuestions.length, saveAttemptMutation]);

  /**
   * Retake the quiz (reshuffles questions).
   */
  const retakeQuiz = useCallback(() => {
    startQuiz(questionCount);
  }, [startQuiz, questionCount]);

  /**
   * Reset to start screen.
   */
  const resetQuiz = useCallback(() => {
    setPhase('start');
    setCurrentIndex(0);
    setSelectedAnswer(null);
    setShowFeedback(false);
    setAnswers([]);
    setActiveQuestions([]);
  }, []);

  /**
   * Fetch past quiz attempts.
   */
  const attemptsQuery = useQuery({
    queryKey: ['quiz-attempts', lectureId],
    queryFn: () => quizAPI.getAttempts(lectureId),
    enabled: !!lectureId,
  });

  return {
    phase,
    questionCount,
    currentIndex,
    currentQuestion,
    selectedAnswer,
    showFeedback,
    activeQuestions,
    answers,
    score,
    wrongAnswers,
    topicPerformance,

    startQuiz,
    selectAnswer,
    nextQuestion,
    saveAttempt,
    retakeQuiz,
    resetQuiz,
    setQuestionCount,

    pastAttempts: attemptsQuery.data || [],
    isLoadingAttempts: attemptsQuery.isLoading,
    isSaving: saveAttemptMutation.isPending,
  };
}
