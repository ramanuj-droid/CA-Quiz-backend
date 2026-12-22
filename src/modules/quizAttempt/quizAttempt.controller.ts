
import type { Response } from "express";
import type { AuthRequest } from "../../middlewares/auth.middleware.js";

import {
  startQuizAttemptService,
  submitQuizAttemptService,
  getMyAttemptsService,
  getQuizAttemptByIdService,
  getMyPerformanceService,
} from "./quizAttempt.service.js";

// Start quiz attempt
export const startQuizAttemptController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const result = await startQuizAttemptService(
      req.user!.id,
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
    const result = await submitQuizAttemptService(
      req.user!.id,
      req.params.id,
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

// Get user's attempt history
export const getMyAttemptsController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const result = await getMyAttemptsService(
      req.user!.id,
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

// Get single attempt details
export const getQuizAttemptByIdController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const result = await getQuizAttemptByIdService(
      req.user!.id,
      req.params.id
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

// Get user performance
export const getMyPerformanceController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const result = await getMyPerformanceService(req.user!.id);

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
