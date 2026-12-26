import type { ExamType, QuestionCount, } from "./quiz.types.js";

export const EXAM_CONFIG: Record< ExamType,  {  label: string;  searchKeywords: string[]; }> = {
  UPSC: {
    label: "UPSC",
    searchKeywords: [
      "India government policies",
      "Indian economy",
      "environment and biodiversity India",
      "international relations India",
      "science and technology India",
      "Indian geography",
    ],
  },

  SSC_CGL: {
    label: "SSC CGL",
    searchKeywords: [
      "India national current affairs",
      "Indian economy",
      "government schemes India",
      "science and technology India",
      "important appointments India",
      "awards and honours India",
    ],
  },

  SSC_CHSL: {
    label: "SSC CHSL",
    searchKeywords: [
      "India current affairs",
      "government schemes India",
      "sports news India",
      "important days India",
      "awards and honours India",
      "national news India",
    ],
  },

  SSC_MTS: {
    label: "SSC MTS",
    searchKeywords: [
      "India current affairs",
      "national news India",
      "sports news India",
      "government initiatives India",
      "important appointments India",
      "awards India",
    ],
  },

  BANKING: {
    label: "Banking",
    searchKeywords: [
      "Reserve Bank of India RBI",
      "Indian banking sector",
      "monetary policy India",
      "Indian economy financial news",
      "banking regulations India",
      "financial inclusion India",
    ],
  },

  RAILWAY: {
    label: "Railway",
    searchKeywords: [
      "Indian Railways news",
      "Indian railway projects",
      "railway infrastructure India",
      "railway ministry India",
      "Indian transport infrastructure",
      "railway technology India",
    ],
  },
};

export const ALLOWED_QUESTION_COUNTS: QuestionCount[] = [  5,  10,  20,];
export const QUIZ_SCORING = { CORRECT: 1, WRONG: 0, UNANSWERED: 0, } as const;

export const QUIZ_SOURCE_CONFIG = {  COUNTRY: "in",  LANGUAGE: "en",
  DEFAULT_PERIOD_MONTHS: 12,  SORT_BY: "publishedAt",
} as const;

export const QUIZ_DIFFICULTY = [  "EASY",  "MEDIUM",  "HARD", ] as const;
export const QUIZ_OPTION_VALUES = [  "A",  "B",  "C",  "D", ] as const;