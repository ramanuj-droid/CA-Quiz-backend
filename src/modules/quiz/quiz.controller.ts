import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";

import Quiz from "./quiz.model.js";

import { generateQuizSchema, submitQuizSchema, checkAnswerSchema,} from "./quiz.validation.js";

import { generateQuizQuestions } from "./quiz.generator.js";

import {  QUIZ_SOURCE_CONFIG,  ALLOWED_QUESTION_COUNTS,} from "./quiz.constants.js";

import type { QuestionCount } from "./quiz.types.js";

// ============================================
// QUESTION COUNT TYPE GUARD
// ============================================

const isQuestionCount = (
  value: number
): value is QuestionCount => {
  return ALLOWED_QUESTION_COUNTS.some(
    (count) => count === value
  );
};

// ============================================
// PUBLIC QUESTIONS
// ============================================

const getPublicQuestions = (questions: any[]) => {
  return questions.map((question) => ({
    questionId: question._id.toString(),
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

    // Ensure question count matches supported QuestionCount type.
    if (!isQuestionCount(questionCount)) {
      return res.status(400).json({
        success: false,
        message: "Question count must be 5, 10 or 20.",
      });
    }

    // Generate questions using Gemini.
    const questions = await generateQuizQuestions(
      exam,
      questionCount
    );

    if (questions.length !== questionCount) {
      return res.status(500).json({
        success: false,
        message:
          "Unable to generate the requested number of questions.",
      });
    }

    // Calculate the source period used by the generator.
    const toDate = new Date();
    const fromDate = new Date(toDate);

    fromDate.setMonth(
      fromDate.getMonth() -
        QUIZ_SOURCE_CONFIG.DEFAULT_PERIOD_MONTHS
    );

    // Persist the complete quiz in MongoDB.
    const quiz = await Quiz.create({
      exam,
      questions,
      questionCount: questions.length,
      sourcePeriod: {
        from: fromDate.toISOString(),
        to: toDate.toISOString(),
      },
      isPublished: true,
    });

    return res.status(201).json({
      success: true,
      message: "Quiz generated successfully.",
      data: {
        quizId: quiz._id.toString(),
        exam: quiz.exam,
        questionCount: quiz.questionCount,
        questions: getPublicQuestions(quiz.questions),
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

    // Validate MongoDB IDs.
    if (
      !mongoose.isValidObjectId(quizId) ||
      !mongoose.isValidObjectId(questionId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz or question ID.",
      });
    }

    // Retrieve quiz from MongoDB.
    const quiz = await Quiz.findOne({
      _id: quizId,
      isPublished: true,
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found.",
      });
    }

    // Find the requested question.
    const question = quiz.questions.find(
      (item) => item._id.toString() === questionId
    );

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found in this quiz.",
      });
    }

    const isCorrect =
      selectedAnswer === question.correctAnswer;

    return res.status(200).json({
      success: true,
      message: "Answer checked successfully.",
      data: {
        isCorrect,
        correctAnswer: question.correctAnswer,
        explanation: question.explanation,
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

    if (!mongoose.isValidObjectId(quizId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid quiz ID.",
      });
    }

    // Retrieve quiz from MongoDB.
    const quiz = await Quiz.findOne({
      _id: quizId,
      isPublished: true,
    });

    if (!quiz) {
      return res.status(404).json({
        success: false,
        message: "Quiz not found.",
      });
    }

    // Validate submitted question IDs.
    const answerIds = new Set<string>();

    for (const answer of answers) {
      if (
        !mongoose.isValidObjectId(answer.questionId) ||
        !quiz.questions.some(
          (question) =>
            question._id.toString() === answer.questionId
        ) ||
        answerIds.has(answer.questionId)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid or duplicate question ID.",
        });
      }

      answerIds.add(answer.questionId);
    }

    // Require an answer entry for every question.
    if (answerIds.size !== quiz.questions.length) {
      return res.status(400).json({
        success: false,
        message:
          "Please submit an answer entry for every question. Use null for unanswered questions.",
      });
    }

    // Calculate results using MongoDB answer keys.
    const totalQuestions = quiz.questions.length;

    let correct = 0;
    let wrong = 0;
    let attempted = 0;

    for (const question of quiz.questions) {
      const submittedAnswer = answers.find(
        (answer) =>
          answer.questionId === question._id.toString()
      );

      if (
        !submittedAnswer ||
        submittedAnswer.selectedAnswer === null
      ) {
        continue;
      }

      attempted++;

      if (
        submittedAnswer.selectedAnswer === question.correctAnswer
      ) {
        correct++;
      } else {
        wrong++;
      }
    }

    const unanswered = totalQuestions - attempted;

    // Current scoring configuration: +1 correct, 0 wrong.
    const score = correct;

    const percentage =
      totalQuestions > 0
        ? Number(
            ((correct / totalQuestions) * 100).toFixed(2)
          )
        : 0;

    return res.status(200).json({
      success: true,
      message: "Quiz submitted successfully.",
      data: {
        quizId: quiz._id.toString(),
        exam: quiz.exam,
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