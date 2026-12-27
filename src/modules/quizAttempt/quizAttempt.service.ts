import mongoose from "mongoose";
import type { Types } from "mongoose";

import Quiz from "../quiz/quiz.model.js";
import QuizAttempt from "./quizAttempt.model.js";

import { QUIZ_SCORING } from "../quiz/quiz.constants.js";

// ====================== TYPES ====================== //

interface SubmitAnswer {
  questionId: string;
  selectedAnswers: string[];
}

export type AttemptOwner =
  | { userId: string; guestSessionId?: never }
  | { userId?: never; guestSessionId: string };

interface OwnerFilter {
  user: Types.ObjectId | null;
  guestSessionId: string | null;
}

// ====================== OWNER FILTER ====================== //

const getOwnerFilter = (owner: AttemptOwner): OwnerFilter => {
  if (owner.userId) {
    if (!mongoose.isValidObjectId(owner.userId)) {
      throw new Error("Invalid user ID.");
    }

    return {
      user: new mongoose.Types.ObjectId(owner.userId),
      guestSessionId: null,
    };
  }

  if (
    owner.guestSessionId &&
    /^[a-f0-9]{64}$/i.test(owner.guestSessionId)
  ) {
    return {
      user: null,
      guestSessionId: owner.guestSessionId,
    };
  }

  throw new Error("Valid attempt ownership is required.");
};

// ====================== GET OWNED ATTEMPT ====================== //

const getAttempt = async (
  attemptId: string,
  owner: AttemptOwner
) => {
  if (!mongoose.isValidObjectId(attemptId)) {
    throw new Error("Invalid attempt ID.");
  }

  const attempt = await QuizAttempt.findOne({
    _id: attemptId,
    ...getOwnerFilter(owner),
  });

  if (!attempt) {
    throw new Error("Quiz attempt not found.");
  }

  return attempt;
};

// ====================== START QUIZ ATTEMPT ====================== //

export const startQuizAttemptService = async (
  owner: AttemptOwner,
  quizId: string
) => {
  if (!mongoose.isValidObjectId(quizId)) {
    throw new Error("Invalid quiz ID.");
  }

  const ownerFilter = getOwnerFilter(owner);

  const quiz = await Quiz.findOne({
    _id: quizId,
    isPublished: true,
  });

  if (!quiz) {
    throw new Error("Published quiz not found.");
  }

  if (!quiz.questions?.length) {
    throw new Error("This quiz has no questions.");
  }

  // Prevent multiple active attempts for the same owner and quiz.
  const existingAttempt = await QuizAttempt.findOne({
    ...ownerFilter,
    quiz: quiz._id,
    status: "IN_PROGRESS",
  });

  if (existingAttempt) {
    throw new Error(
      "You already have an active attempt for this quiz."
    );
  }

  const attempt = await QuizAttempt.create({
    ...ownerFilter,
    quiz: quiz._id,
    exam: quiz.exam,
    category: "GENERAL",
    totalQuestions: quiz.questions.length,

    // Store the answer key as an attempt snapshot.
    answers: quiz.questions.map((question) => ({
      question: question._id,
      selectedAnswers: [],
      correctAnswers: [question.correctAnswer],
      isCorrect: false,
      pointsAwarded: 0,
    })),
  });

  // Never expose correct answers or explanations here.
  const questions = quiz.questions.map((question) => ({
    _id: question._id,
    question: question.question,
    options: question.options,
    subject: question.subject,
    difficulty: question.difficulty,
  }));

  return {
    attemptId: attempt._id,
    quizId: quiz._id,
    exam: quiz.exam,
    category: "GENERAL",
    totalQuestions: quiz.questions.length,
    startedAt: attempt.startedAt,
    questions,
  };
};

// ====================== SUBMIT QUIZ ATTEMPT ====================== //

export const submitQuizAttemptService = async (
  owner: AttemptOwner,
  attemptId: string,
  submittedAnswers: SubmitAnswer[]
) => {
  const attempt = await getAttempt(attemptId, owner);

  if (attempt.status !== "IN_PROGRESS") {
    throw new Error(
      "This quiz attempt has already been submitted."
    );
  }

  if (!Array.isArray(submittedAnswers)) {
    throw new Error("Answers must be an array.");
  }

  const submittedMap = new Map<string, string[]>();

  for (const answer of submittedAnswers) {
    if (
      !answer ||
      typeof answer.questionId !== "string" ||
      !mongoose.isValidObjectId(answer.questionId) ||
      !Array.isArray(answer.selectedAnswers) ||
      answer.selectedAnswers.some(
        (value) => typeof value !== "string"
      )
    ) {
      throw new Error("Invalid submitted answer format.");
    }

    if (submittedMap.has(answer.questionId)) {
      throw new Error(
        "Duplicate question answers are not allowed."
      );
    }

    // This quiz supports one correct option per question.
    if (answer.selectedAnswers.length > 1) {
      throw new Error(
        "Only one option can be selected per question."
      );
    }

    submittedMap.set(
      answer.questionId,
      answer.selectedAnswers
    );
  }

  const quiz = await Quiz.findById(attempt.quiz);

  if (!quiz) {
    throw new Error("Quiz not found.");
  }

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let totalScore = 0;

  const attemptQuestionIds = new Set(
    attempt.answers.map((answer) =>
      answer.question.toString()
    )
  );

  // Reject answers for questions outside this attempt.
  for (const questionId of submittedMap.keys()) {
    if (!attemptQuestionIds.has(questionId)) {
      throw new Error(
        "Submitted question does not belong to this attempt."
      );
    }
  }

  for (const answer of attempt.answers) {
    const questionId = answer.question.toString();

    const selected =
      submittedMap.get(questionId) || [];

    const question = quiz.questions.find(
      (item) => item._id.toString() === questionId
    );

    if (!question) {
      throw new Error(
        "A question in this attempt no longer exists."
      );
    }

    // Explicitly use string values for runtime option validation.
    const validOptionValues = new Set<string>(
      question.options.map((option) => option.value)
    );

    if (
      selected.some(
        (value) => !validOptionValues.has(value)
      )
    ) {
      throw new Error(
        "One or more selected options are invalid."
      );
    }

    const uniqueSelected = [...new Set(selected)];

    const isUnanswered = uniqueSelected.length === 0;
    const correct = answer.correctAnswers;

    const isCorrect =
      !isUnanswered &&
      uniqueSelected.length === correct.length &&
      uniqueSelected.every((value) =>
        correct.includes(value)
      );

    let pointsAwarded = 0;

    if (isUnanswered) {
      unansweredCount++;
    } else if (isCorrect) {
      correctCount++;
      pointsAwarded = QUIZ_SCORING.CORRECT;
    } else {
      incorrectCount++;
      pointsAwarded = QUIZ_SCORING.WRONG;
    }

    answer.selectedAnswers = uniqueSelected;
    answer.isCorrect = isCorrect;
    answer.pointsAwarded = pointsAwarded;

    totalScore += pointsAwarded;
  }

  const accuracy =
    attempt.totalQuestions > 0
      ? Number(
          (
            (correctCount / attempt.totalQuestions) *
            100
          ).toFixed(2)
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
      (completedAt.getTime() -
        attempt.startedAt.getTime()) /
        1000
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

// ====================== GET REGISTERED USER ATTEMPT HISTORY ====================== //

export const getMyAttemptsService = async (
  userId: string,
  query: {
    page?: string;
    limit?: string;
  }
) => {
  const ownerFilter = getOwnerFilter({ userId });

  const page = Math.max(1, Number(query.page) || 1);

  const limit = Math.min(
    100,
    Math.max(1, Number(query.limit) || 10)
  );

  const skip = (page - 1) * limit;

  const filter = {
    ...ownerFilter,
  };

  const [attempts, total] = await Promise.all([
    QuizAttempt.find(filter)
      .populate("quiz", "exam questionCount")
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

// ====================== GET ATTEMPT DETAILS ====================== //

export const getQuizAttemptByIdService = async (
  owner: AttemptOwner,
  attemptId: string
) => {
  const attempt = await getAttempt(attemptId, owner);

  const quiz = await Quiz.findById(attempt.quiz)
    .select("exam questions")
    .lean();

  const questionMap = new Map(
    (quiz?.questions || []).map((question) => [
      question._id.toString(),
      question,
    ])
  );

  const isCompleted = attempt.status === "COMPLETED";

  return {
    attemptId: attempt._id,

    quiz: quiz
      ? {
          _id: quiz._id,
          exam: quiz.exam,
        }
      : null,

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
      const question = questionMap.get(
        answer.question.toString()
      );

      return {
        questionId: answer.question,
        question: question?.question || "Question unavailable",
        options: question?.options || [],
        selectedAnswers: answer.selectedAnswers,

        // Reveal the answer key and explanation only after submission.
        ...(isCompleted
          ? {
              correctAnswers: answer.correctAnswers,
              explanation: question?.explanation || "",
            }
          : {}),

        isCorrect: isCompleted ? answer.isCorrect : null,
        pointsAwarded: isCompleted
          ? answer.pointsAwarded
          : 0,
      };
    }),
  };
};

// ====================== GET REGISTERED USER PERFORMANCE ====================== //

export const getMyPerformanceService = async (
  userId: string
) => {
  const ownerFilter = getOwnerFilter({ userId });

  const result = await QuizAttempt.aggregate([
    {
      $match: {
        ...ownerFilter,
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