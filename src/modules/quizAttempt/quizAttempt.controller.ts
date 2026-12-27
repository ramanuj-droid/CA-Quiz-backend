import type { Response } from "express";
import { randomBytes } from "crypto";

import type { AuthRequest } from "../../middlewares/auth.middleware.js";

import {
  startQuizAttemptService,
  submitQuizAttemptService,
  getMyAttemptsService,
  getQuizAttemptByIdService,
  getMyPerformanceService,
  type AttemptOwner,
} from "./quizAttempt.service.js";

const GUEST_COOKIE_NAME = "ca_guest_session";
const GUEST_COOKIE_MAX_AGE = 30 * 24 * 60 * 60 * 1000;

// Get authenticated user or guest ownership.
const getAttemptOwner = (
  req: AuthRequest,
  res: Response
): AttemptOwner => {
  if (req.user) {
    return {
      userId: req.user.id,
    };
  }

  let guestSessionId = req.cookies?.[GUEST_COOKIE_NAME];

  if (
    typeof guestSessionId !== "string" ||
    !/^[a-f0-9]{64}$/i.test(guestSessionId)
  ) {
    guestSessionId = randomBytes(32).toString("hex");

    res.cookie(GUEST_COOKIE_NAME, guestSessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: GUEST_COOKIE_MAX_AGE,
      path: "/api/quiz-attempts",
    });
  }

  return {
    guestSessionId,
  };
};

// Start quiz attempt
export const startQuizAttemptController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const owner = getAttemptOwner(req, res);

    const result = await startQuizAttemptService(
      owner,
      req.body.quizId
    );

    res.status(201).json({
      success: true,
      message: "Quiz attempt started successfully.",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to start quiz attempt.",
    });
  }
};

// Submit quiz attempt
export const submitQuizAttemptController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const attemptId = req.params.id;

    if (typeof attemptId !== "string" || !attemptId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid quiz attempt ID.",
      });
      return;
    }

    const owner = getAttemptOwner(req, res);

    const result = await submitQuizAttemptService(
      owner,
      attemptId,
      req.body.answers
    );

    res.status(200).json({
      success: true,
      message: "Quiz submitted successfully.",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to submit quiz.";

    const statusCode =
      message === "Quiz attempt not found." ||
      message === "Quiz not found."
        ? 404
        : message === "This quiz attempt has already been submitted."
          ? 409
          : 400;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Get user's attempt history (authenticated only)
export const getMyAttemptsController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const result = await getMyAttemptsService(
      req.user.id,
      {
        page: req.query.page as string,
        limit: req.query.limit as string,
      }
    );

    res.status(200).json({
      success: true,
      message: "Quiz attempt history fetched successfully.",
      data: result.attempts,
      pagination: result.pagination,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch attempt history.",
    });
  }
};

// Get single attempt details (authenticated only)
export const getQuizAttemptByIdController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const attemptId = req.params.id;

    if (typeof attemptId !== "string" || !attemptId.trim()) {
      res.status(400).json({
        success: false,
        message: "Invalid quiz attempt ID.",
      });
      return;
    }

    const result = await getQuizAttemptByIdService(
      {
        userId: req.user.id,
      },
      attemptId
    );

    res.status(200).json({
      success: true,
      message: "Quiz attempt details fetched successfully.",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch attempt details.";

    const statusCode =
      message === "Quiz attempt not found." ? 404 : 400;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Get user performance (authenticated only)
export const getMyPerformanceController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const result = await getMyPerformanceService(req.user.id);

    res.status(200).json({
      success: true,
      message: "Performance statistics fetched successfully.",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch performance.",
    });
  }
};