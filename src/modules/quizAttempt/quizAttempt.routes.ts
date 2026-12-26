import { Router } from "express";

import {
  startQuizAttemptController,
  submitQuizAttemptController,
  getMyAttemptsController,
  getQuizAttemptByIdController,
  getMyPerformanceController,
} from "./quizAttempt.controller.js";

import { protect, optionalProtect,} from "../../middlewares/auth.middleware.js";

const router = Router();

// Start a quiz (supports guests and logged-in users)
router.post("/start", optionalProtect, startQuizAttemptController);

// Submit answers (supports guests and logged-in users)
router.post("/:id/submit", optionalProtect, submitQuizAttemptController);

// The following routes require authentication
router.get("/my", protect, getMyAttemptsController);

router.get("/performance", protect, getMyPerformanceController);

router.get("/:id", protect, getQuizAttemptByIdController);

export default router;
