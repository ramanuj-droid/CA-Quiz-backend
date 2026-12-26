
import { Router } from "express";

import {
  generateQuizController,
  checkAnswerController,
  submitQuizController,
} from "./quiz.controller.js";

const router = Router();

// Public route: Generate a new quiz
router.post(
  "/generate",
  generateQuizController
);

// Public route: Check an individual answer
router.post(
  "/check-answer",
  checkAnswerController
);

// Public route: Submit completed quiz
router.post(
  "/submit",
  submitQuizController
);

export default router;
