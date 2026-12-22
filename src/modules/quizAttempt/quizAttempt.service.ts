
import mongoose from "mongoose";

import Quiz from "../quiz/quiz.model.js";
import QuizAttempt from "./quizAttempt.model.js";

import type { Types } from "mongoose";

interface SubmitAnswer {
  questionId: string;
  selectedAnswers: string[];
}

interface QuizQuestion {
  _id: Types.ObjectId;
  question: string;
  options: Array<{
    value: string;
    label: string;
  }>;
  correctAnswers: string[];
}

interface QuizDocument {
  _id: Types.ObjectId;
  exam: string;
  category: string;
  durationMinutes: number;
  marksPerQuestion: number;
  negativeMarks: number;
  isPublished: boolean;
  questions: QuizQuestion[];
}

const getUserId = (userId: string) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID.");
  }

  return new mongoose.Types.ObjectId(userId);
};

const getAttempt = async (attemptId: string, userId: string) => {
  if (!mongoose.Types.ObjectId.isValid(attemptId)) {
    throw new Error("Invalid attempt ID.");
  }

  const attempt = await QuizAttempt.findOne({
    _id: attemptId,
    user: getUserId(userId),
  });

  if (!attempt) {
    throw new Error("Quiz attempt not found.");
  }

  return attempt;
};

// Start quiz attempt
export const startQuizAttemptService = async (
  userId: string,
  quizId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(quizId)) {
    throw new Error("Invalid quiz ID.");
  }

  const quiz = (await Quiz.findOne({
    _id: quizId,
    isPublished: true,
  }).lean()) as unknown as QuizDocument | null;

  if (!quiz) {
    throw new Error("Published quiz not found.");
  }

  if (!quiz.questions?.length) {
    throw new Error("This quiz has no questions.");
  }

  const existingAttempt = await QuizAttempt.findOne({
    user: getUserId(userId),
    quiz: quiz._id,
    status: "IN_PROGRESS",
  });

  if (existingAttempt) {
    throw new Error("You already have an active attempt for this quiz.");
  }

  const attempt = await QuizAttempt.create({
    user: getUserId(userId),
    quiz: quiz._id,
    exam: quiz.exam,
    category: quiz.category || "GENERAL",
    totalQuestions: quiz.questions.length,
    answers: quiz.questions.map((question) => ({
      question: question._id,
      selectedAnswers: [],
      correctAnswers: question.correctAnswers,
      isCorrect: false,
      pointsAwarded: 0,
    })),
  });

  // Never send correct answers to the frontend.
  const questions = quiz.questions.map((question) => ({
    _id: question._id,
    question: question.question,
    options: question.options,
  }));

  return {
    attemptId: attempt._id,
    quizId: quiz._id,
    exam: quiz.exam,
    category: quiz.category,
    durationMinutes: quiz.durationMinutes,
    totalQuestions: quiz.questions.length,
    startedAt: attempt.startedAt,
    questions,
  };
};

// Submit answers and calculate score on backend
export const submitQuizAttemptService = async (
  userId: string,
  attemptId: string,
  submittedAnswers: SubmitAnswer[]
) => {
  const attempt = await getAttempt(attemptId, userId);

  if (attempt.status !== "IN_PROGRESS") {
    throw new Error("This quiz attempt has already been submitted.");
  }

  if (!Array.isArray(submittedAnswers)) {
    throw new Error("Answers must be an array.");
  }

  const submittedMap = new Map<string, string[]>();

  for (const answer of submittedAnswers) {
    if (
      !answer.questionId ||
      !Array.isArray(answer.selectedAnswers) ||
      answer.selectedAnswers.some((value) => typeof value !== "string")
    ) {
      throw new Error("Invalid submitted answer format.");
    }

    if (submittedMap.has(answer.questionId)) {
      throw new Error("Duplicate question answers are not allowed.");
    }

    submittedMap.set(
      answer.questionId,
      answer.selectedAnswers
    );
  }

  const quiz = await Quiz.findById(attempt.quiz).lean() as unknown as
    | QuizDocument
    | null;

  if (!quiz) {
    throw new Error("Quiz not found.");
  }

  const marksPerQuestion = Number(quiz.marksPerQuestion) || 1;
  const negativeMarks = Number(quiz.negativeMarks) || 0;

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let totalScore = 0;

  for (const answer of attempt.answers) {
    const questionId = answer.question.toString();
    const selected = submittedMap.get(questionId) || [];

    const question = quiz.questions.find(
      (item) => item._id.toString() === questionId
    );

    if (!question) {
      throw new Error("A question in this attempt no longer exists.");
    }

    const validOptionValues = new Set(
      question.options.map((option) => option.value)
    );

    if (selected.some((value) => !validOptionValues.has(value))) {
      throw new Error("One or more selected options are invalid.");
    }

    const uniqueSelected = [...new Set(selected)].sort();
    const correct = [...answer.correctAnswers].sort();

    const isUnanswered = uniqueSelected.length === 0;

    const isCorrect =
      !isUnanswered &&
      uniqueSelected.length === correct.length &&
      uniqueSelected.every((value, index) => value === correct[index]);

    let pointsAwarded = 0;

    if (isUnanswered) {
      unansweredCount++;
    } else if (isCorrect) {
      correctCount++;
      pointsAwarded = marksPerQuestion;
    } else {
      incorrectCount++;
      pointsAwarded = -negativeMarks;
    }

    answer.selectedAnswers = uniqueSelected;
    answer.isCorrect = isCorrect;
    answer.pointsAwarded = pointsAwarded;

    totalScore += pointsAwarded;
  }

  // Reject answers for questions that do not belong to this attempt.
  const attemptQuestionIds = new Set(
    attempt.answers.map((answer) => answer.question.toString())
  );

  for (const questionId of submittedMap.keys()) {
    if (!attemptQuestionIds.has(questionId)) {
      throw new Error("Submitted question does not belong to this attempt.");
    }
  }

  const accuracy =
    attempt.totalQuestions > 0
      ? Number(
          ((correctCount / attempt.totalQuestions) * 100).toFixed(2)
        )
      : 0;

  const completedAt = new Date();

  attempt.correctAnswers = correctCount;
  attempt.incorrectAnswers = incorrectCount;
  attempt.unanswered = unansweredCount;
  attempt.score = totalScore;
  attempt.accuracy = accuracy;
  attempt.completedAt = completedAt;
  attempt.timeTaken = Math.max(
    0,
    Math.floor(
      (completedAt.getTime() - attempt.startedAt.getTime()) / 1000
    )
  );
  attempt.status = "COMPLETED";

  await attempt.save();

  return {
    attemptId: attempt._id,
    totalQuestions: attempt.totalQuestions,
    correctAnswers: correctCount,
    incorrectAnswers: incorrectCount,
    unanswered: unansweredCount,
    score: totalScore,
    accuracy,
    timeTaken: attempt.timeTaken,
    status: attempt.status,
  };
};

// Get logged-in user's attempt history
export const getMyAttemptsService = async (
  userId: string,
  query: {
    page?: string;
    limit?: string;
  }
) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter = { user: getUserId(userId) };

  const [attempts, total] = await Promise.all([
    QuizAttempt.find(filter)
      .populate("quiz", "title exam category")
      .select("-answers.correctAnswers")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    QuizAttempt.countDocuments(filter),
  ]);

  return {
    attempts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get attempt details
export const getQuizAttemptByIdService = async (
  userId: string,
  attemptId: string
) => {
  const attempt = await getAttempt(attemptId, userId);

  const quiz = await Quiz.findById(attempt.quiz)
    .select("title questions")
    .lean();

  const questionMap = new Map(
    (quiz?.questions || []).map((question: any) => [
      question._id.toString(),
      question,
    ])
  );

  return {
    attemptId: attempt._id,
    quiz,
    status: attempt.status,
    score: attempt.score,
    accuracy: attempt.accuracy,
    totalQuestions: attempt.totalQuestions,
    correctAnswers: attempt.correctAnswers,
    incorrectAnswers: attempt.incorrectAnswers,
    unanswered: attempt.unanswered,
    startedAt: attempt.startedAt,
    completedAt: attempt.completedAt,
    timeTaken: attempt.timeTaken,
    answers: attempt.answers.map((answer) => {
      const question = questionMap.get(answer.question.toString()) as
        | {
            question: string;
            options: Array<{ value: string; label: string }>;
            explanation?: string;
          }
        | undefined;

      return {
        questionId: answer.question,
        question: question?.question || "Question unavailable",
        options: question?.options || [],
        selectedAnswers: answer.selectedAnswers,
        correctAnswers: answer.correctAnswers,
        isCorrect: answer.isCorrect,
        pointsAwarded: answer.pointsAwarded,
        explanation: question?.explanation || "",
      };
    }),
  };
};

// Get user's performance statistics
export const getMyPerformanceService = async (userId: string) => {
  const result = await QuizAttempt.aggregate([
    {
      $match: {
        user: getUserId(userId),
        status: "COMPLETED",
      },
    },
    {
      $group: {
        _id: null,
        totalAttempts: { $sum: 1 },
        totalQuestions: { $sum: "$totalQuestions" },
        correctAnswers: { $sum: "$correctAnswers" },
        totalPoints: { $sum: "$score" },
        averageAccuracy: { $avg: "$accuracy" },
      },
    },
  ]);

  const stats = result[0];

  return {
    totalAttempts: stats?.totalAttempts || 0,
    totalQuestions: stats?.totalQuestions || 0,
    correctAnswers: stats?.correctAnswers || 0,
    totalPoints: stats?.totalPoints || 0,
    averageAccuracy: Number(
      (stats?.averageAccuracy || 0).toFixed(2)
    ),
  };
};
