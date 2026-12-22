
import type { Response } from "express";

import type { AuthRequest } from "../../middlewares/auth.middleware.js";

import {
  getLeaderboardOverviewService,
  getTopThreeService,
  getLeaderboardService,
  getMyRankService,
} from "./leaderboard.service.js";

// Get leaderboard overview
export const getLeaderboardOverviewController = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const result = await getLeaderboardOverviewService();

    res.status(200).json({
      success: true,
      message: "Leaderboard overview fetched successfully.",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch leaderboard overview.",
    });
  }
};

// Get top three students
export const getTopThreeController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const result = await getTopThreeService({
      period: req.query.period as string,
      exam: req.query.exam as string,
    });

    res.status(200).json({
      success: true,
      message: "Top three students fetched successfully.",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch top students.",
    });
  }
};

// Get leaderboard
export const getLeaderboardController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const result = await getLeaderboardService({
      period: req.query.period as string,
      exam: req.query.exam as string,
      page: req.query.page as string,
      limit: req.query.limit as string,
      search: req.query.search as string,
    });

    res.status(200).json({
      success: true,
      message: "Leaderboard fetched successfully.",
      data: result.rankings,
      pagination: result.pagination,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch leaderboard.",
    });
  }
};

// Get current user's rank
export const getMyRankController = async (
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

    const result = await getMyRankService(req.user.id, {
      period: req.query.period as string,
      exam: req.query.exam as string,
    });

    res.status(200).json({
      success: true,
      message: result
        ? "Your rank fetched successfully."
        : "You have not appeared on this leaderboard yet.",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch your rank.",
    });
  }
};
