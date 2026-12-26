
import mongoose, { Schema } from "mongoose";
import type { Document, Model } from "mongoose";

import type {
  ExamType,
  GeneratedQuestion,
} from "./quiz.types.js";

export interface IQuizQuestion extends GeneratedQuestion {
  _id: mongoose.Types.ObjectId;
}

export interface IQuiz extends Document {
  exam: ExamType;
  questions: IQuizQuestion[];
  questionCount: number;

  sourcePeriod: {
    from: string;
    to: string;
  };

  isPublished: boolean;

  createdAt: Date;
  updatedAt: Date;
}

const quizOptionSchema = new Schema(
  {
    value: {
      type: String,
      enum: ["A", "B", "C", "D"],
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
    },
  },
  { _id: false }
);

const quizQuestionSchema = new Schema<IQuizQuestion>({
  question: {
    type: String,
    required: true,
    trim: true,
  },

  options: {
    type: [quizOptionSchema],
    required: true,
    validate: {
      validator: (options: unknown[]) =>
        options.length === 4,
      message: "Each question must have exactly four options.",
    },
  },

  correctAnswer: {
    type: String,
    enum: ["A", "B", "C", "D"],
    required: true,
  },

  explanation: {
    type: String,
    required: true,
    trim: true,
  },

  subject: {
    type: String,
    required: true,
    trim: true,
  },

  difficulty: {
    type: String,
    enum: ["EASY", "MEDIUM", "HARD"],
    required: true,
  },
});

const quizSchema = new Schema<IQuiz>(
  {
    exam: {
      type: String,
      enum: [
        "UPSC",
        "SSC_CGL",
        "SSC_CHSL",
        "SSC_MTS",
        "BANKING",
        "RAILWAY",
      ],
      required: true,
      index: true,
    },

    questions: {
      type: [quizQuestionSchema],
      required: true,
      validate: {
        validator: (questions: unknown[]) =>
          questions.length > 0,
        message: "Quiz must contain at least one question.",
      },
    },

    questionCount: {
      type: Number,
      required: true,
      enum: [5, 10, 20],
    },

    sourcePeriod: {
      from: {
        type: String,
        required: true,
      },
      to: {
        type: String,
        required: true,
      },
    },

    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

quizSchema.index({ exam: 1, createdAt: -1 });

const Quiz: Model<IQuiz> =
  mongoose.models.Quiz ||
  mongoose.model<IQuiz>("Quiz", quizSchema);

export default Quiz;
