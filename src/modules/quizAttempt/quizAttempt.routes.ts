
import { Router } from "express";

import {
  startQuizAttemptController,
  submitQuizAttemptController,
  getMyAttemptsController,
  getQuizAttemptByIdController,
  getMyPerformanceController,
} from "./quizAttempt.controller.js";

import { protect } from "../../middlewares/auth.middleware.js";

const router = Router();

// All quiz attempt routes require login
router.use(protect);

// Start a quiz
router.post("/start", startQuizAttemptController);

// Submit answers
router.post("/:id/submit", submitQuizAttemptController);

// Get user's attempt history
router.get("/my", getMyAttemptsController);

// Get user's performance statistics
router.get("/performance", getMyPerformanceController);

// Get individual attempt details
router.get("/:id", getQuizAttemptByIdController);

export default router;
