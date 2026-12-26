import type { Request, Response, NextFunction } from "express";
import { randomUUID } from "node:crypto";

import {  generateQuizSchema,  submitQuizSchema,  checkAnswerSchema,} from "./quiz.validation.js";

import { generateQuizQuestions } from "./quiz.generator.js";

import type {
  GeneratedQuestion,
  OptionValue,
} from "./quiz.types.js";

interface StoredQuiz {
  answers: Map<string, OptionValue>;
  explanations: Map<string, string>;
  expiresAt: number;
}

const quizSessions = new Map<string, StoredQuiz>();

const QUIZ_SESSION_TTL = 60 * 60 * 1000;

// ============================================
// CLEAN EXPIRED SESSIONS
// ============================================

const cleanExpiredSessions = () => {
  const now = Date.now();

  for (const [quizId, session] of quizSessions.entries()) {
    if (session.expiresAt <= now) {
      quizSessions.delete(quizId);
    }
  }
};

// ============================================
// PUBLIC QUESTIONS
// ============================================

const getPublicQuestions = (
  questions: GeneratedQuestion[]
) => {
  return questions.map((question, index) => ({
    questionId: `q${index + 1}`,
    question: question.question,
    options: question.options,
    subject: question.subject,
    difficulty: question.difficulty,
  }));
};

// ============================================
// GENERATE QUIZ - PUBLIC
// ============================================

export const generateQuizController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = generateQuizSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz request.",
        errors: validation.error.flatten(),
      });
    }

    const { exam, questionCount } = validation.data;

    const questions = await generateQuizQuestions(
      exam,
      questionCount
    );

    if (questions.length !== questionCount) {
      return res.status(500).json({
        success: false,
        message: "Unable to generate the requested number of questions.",
      });
    }

    const quizId = randomUUID();

    const answerKey = new Map<string, OptionValue>();
    const explanations = new Map<string, string>();

    questions.forEach((question, index) => {
      const questionId = `q${index + 1}`;

      answerKey.set(questionId, question.correctAnswer);
      explanations.set(questionId, question.explanation);
    });

    cleanExpiredSessions();

    quizSessions.set(quizId, {
      answers: answerKey,
      explanations,
      expiresAt: Date.now() + QUIZ_SESSION_TTL,
    });

    return res.status(201).json({
      success: true,
      message: "Quiz generated successfully.",
      data: {
        quizId,
        exam,
        questionCount: questions.length,
        questions: getPublicQuestions(questions),
        expiresIn: QUIZ_SESSION_TTL / 1000,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// CHECK ANSWER - PUBLIC
// ============================================

export const checkAnswerController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = checkAnswerSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid answer-check request.",
        errors: validation.error.flatten(),
      });
    }

    const {
      quizId,
      questionId,
      selectedAnswer,
    } = validation.data;

    cleanExpiredSessions();

    const session = quizSessions.get(quizId);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Quiz session not found or expired.",
      });
    }

    const correctAnswer = session.answers.get(questionId);

    if (!correctAnswer) {
      return res.status(404).json({
        success: false,
        message: "Question not found in this quiz.",
      });
    }

    const explanation = session.explanations.get(questionId);

    if (!explanation) {
      return res.status(500).json({
        success: false,
        message: "Explanation unavailable for this question.",
      });
    }

    const isCorrect = selectedAnswer === correctAnswer;

    return res.status(200).json({
      success: true,
      message: "Answer checked successfully.",
      data: {
        isCorrect,
        correctAnswer,
        explanation,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ============================================
// SUBMIT QUIZ - PUBLIC
// ============================================

export const submitQuizController = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const validation = submitQuizSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz submission.",
        errors: validation.error.flatten(),
      });
    }

    const { quizId, answers } = validation.data;

    cleanExpiredSessions();

    const session = quizSessions.get(quizId);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: "Quiz session not found or expired.",
      });
    }

    const answerIds = new Set<string>();

    for (const answer of answers) {
      if (
        !session.answers.has(answer.questionId) ||
        answerIds.has(answer.questionId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid or duplicate question ID.",
        });
      }

      answerIds.add(answer.questionId);
    }

    if (answerIds.size !== session.answers.size) {
      return res.status(400).json({
        success: false,
        message:
          "Please submit an answer entry for every question. Use null for unanswered questions.",
      });
    }

    const totalQuestions = session.answers.size;

    let correct = 0;
    let wrong = 0;
    let attempted = 0;

    for (const [questionId, correctAnswer] of session.answers) {
      const submittedAnswer = answers.find(
        (answer) => answer.questionId === questionId
      );

      if (
        !submittedAnswer ||
        submittedAnswer.selectedAnswer === null
      ) {
        continue;
      }

      attempted++;

      if (submittedAnswer.selectedAnswer === correctAnswer) {
        correct++;
      } else {
        wrong++;
      }
    }

    const unanswered = totalQuestions - attempted;

    const score = correct;

    const percentage =
      totalQuestions > 0
        ? Number(
            ((correct / totalQuestions) * 100).toFixed(2)
          )
        : 0;

    // Delete session after successful submission.
    quizSessions.delete(quizId);

    return res.status(200).json({
      success: true,
      message: "Quiz submitted successfully.",
      data: {
        totalQuestions,
        attempted,
        correct,
        wrong,
        unanswered,
        score,
        percentage,
      },
    });
  } catch (error) {
    next(error);
  }
};