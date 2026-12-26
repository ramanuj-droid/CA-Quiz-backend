
import { z } from "zod";

import {
  ALLOWED_QUESTION_COUNTS,
} from "./quiz.constants.js";

// ============================================
// CONSTANTS
// ============================================

const EXAM_TYPES = [
  "UPSC",
  "SSC_CGL",
  "SSC_CHSL",
  "SSC_MTS",
  "BANKING",
  "RAILWAY",
] as const;

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/;

// ============================================
// REUSABLE VALIDATORS
// ============================================

const objectIdSchema = z
  .string()
  .trim()
  .regex(
    OBJECT_ID_REGEX,
    "Invalid MongoDB ObjectId."
  );

// ============================================
// GENERATE QUIZ VALIDATION
// ============================================

export const generateQuizSchema = z.object({
  exam: z.enum(EXAM_TYPES, {
    message: "Please select a valid examination.",
  }),

  questionCount: z
    .number({
      message: "Question count must be a number.",
    })
    .int("Question count must be an integer.")
    .refine(
      (value) =>
        ALLOWED_QUESTION_COUNTS.includes(
          value as 5 | 10 | 20
        ),
      {
        message: "Question count must be 5, 10 or 20.",
      }
    ),
});

// ============================================
// CHECK ANSWER VALIDATION
// ============================================

export const checkAnswerSchema = z.object({
  quizId: objectIdSchema,

  questionId: objectIdSchema,

  selectedAnswer: z.enum(["A", "B", "C", "D"], {
    message: "Please select a valid answer.",
  }),
});

// ============================================
// SUBMIT QUIZ VALIDATION
// ============================================

export const submitQuizSchema = z.object({
  quizId: objectIdSchema,

  answers: z
    .array(
      z.object({
        questionId: objectIdSchema,

        selectedAnswer: z
          .enum(["A", "B", "C", "D"])
          .nullable(),
      })
    )
    .min(1, "At least one answer is required."),
});

// ============================================
// TYPES
// ============================================

export type GenerateQuizInput = z.infer<
  typeof generateQuizSchema
>;

export type CheckAnswerInput = z.infer<
  typeof checkAnswerSchema
>;

export type SubmitQuizInput = z.infer<
  typeof submitQuizSchema
>;
