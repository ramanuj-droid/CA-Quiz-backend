import mongoose, { Schema } from "mongoose";
import type { Document, Model, Types } from "mongoose";

export type QuizAttemptStatus = | "IN_PROGRESS" | "COMPLETED" | "ABANDONED";

export interface IAttemptAnswer {
  question: Types.ObjectId;
  selectedAnswers: string[];
  correctAnswers: string[];
  isCorrect: boolean;
  pointsAwarded: number;
}

export interface IQuizAttempt extends Document {
  user: Types.ObjectId | null;
  guestSessionId: string | null;

  quiz: Types.ObjectId;
  exam: string;
  category: string;

  answers: IAttemptAnswer[];

  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  unanswered: number;

  score: number;
  accuracy: number;

  startedAt: Date;
  completedAt?: Date;
  timeTaken: number;

  status: QuizAttemptStatus;
  createdAt: Date;
  updatedAt: Date;
}

//======== ATTEMPT ANSWER SCHEMA =======================

const attemptAnswerSchema = new Schema<IAttemptAnswer>(
  {
    question: {
      type: Schema.Types.ObjectId,
      required: true,
    },

    selectedAnswers: {
      type: [String],
      default: [],
    },

    correctAnswers: {
      type: [String],
      required: true,
    },

    isCorrect: {
      type: Boolean,
      default: false,
    },

    pointsAwarded: {
      type: Number,
      default: 0,
    },
  },
  { _id: false }
);


//================ QUIZ ATTEMPT SCHEMA =======================

const quizAttemptSchema = new Schema<IQuizAttempt>(
  {
    // Registered user ID.
    user: {
      type: Schema.Types.ObjectId,
      ref: "Auth",
      default: null,
      index: true,
      validate: {
        validator: function (
          this: IQuizAttempt,
          value: Types.ObjectId | null
        ) {
          return Boolean(value) !== Boolean(this.guestSessionId);
        },
        message:
          "An attempt must belong to either a registered user or a guest session.",
      },
    },

    // Secure guest session identifier.
    guestSessionId: {
      type: String,
      default: null,
      index: true,
      validate: {
        validator: function (
          this: IQuizAttempt,
          value: string | null
        ) {
          return Boolean(value) !== Boolean(this.user);
        },
        message:
          "An attempt must belong to either a registered user or a guest session.",
      },
    },

    quiz: {
      type: Schema.Types.ObjectId,
      ref: "Quiz",
      required: true,
      index: true,
    },

    exam: {
      type: String,
      required: true,
    },

    category: {
      type: String,
      default: "GENERAL",
    },

    answers: {
      type: [attemptAnswerSchema],
      default: [],
    },

    totalQuestions: {
      type: Number,
      required: true,
      min: 1,
    },

    correctAnswers: {
      type: Number,
      default: 0,
      min: 0,
    },

    incorrectAnswers: {
      type: Number,
      default: 0,
      min: 0,
    },

    unanswered: {
      type: Number,
      default: 0,
      min: 0,
    },

    score: {
      type: Number,
      default: 0,
    },

    accuracy: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    startedAt: {
      type: Date,
      default: Date.now,
    },

    completedAt: {
      type: Date,
    },

    timeTaken: {
      type: Number,
      default: 0,
      min: 0,
    },

    status: {
      type: String,
      enum: ["IN_PROGRESS", "COMPLETED", "ABANDONED"],
      default: "IN_PROGRESS",
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

//====================== INDEXES ======================

quizAttemptSchema.index({ user: 1, completedAt: -1, });
quizAttemptSchema.index({ guestSessionId: 1, completedAt: -1, });
quizAttemptSchema.index({ status: 1, completedAt: -1,});
quizAttemptSchema.index({ quiz: 1, status: 1,});

//====================== MODEL ======================

const QuizAttempt: Model<IQuizAttempt> =
  mongoose.models.QuizAttempt ||
  mongoose.model<IQuizAttempt>( "QuizAttempt", quizAttemptSchema );

export default QuizAttempt;