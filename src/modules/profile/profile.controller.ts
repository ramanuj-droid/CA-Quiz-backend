import type { Response } from "express";

import {  getMyProfileService,  updateMyProfileService, } from "./profile.service.js";
import type { AuthRequest } from "../../middlewares/auth.middleware.js";

// ============ GET MY PROFILE ,GET /api/profile/me ==================

export const getMyProfileController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const profile = await getMyProfileService(userId);

    res.status(200).json({
      success: true,
      message: "Profile fetched successfully.",
      data: profile,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch profile.";

    const statusCode = message === "User profile not found." ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// ==================== UPDATE MY PROFILE , PATCH /api/profile/me ====================

export const updateMyProfileController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const profile = await updateMyProfileService(
      userId,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: profile,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update profile.";

    const statusCode =
      message === "User profile not found." ? 404
        : message === "Please provide at least one field to update." ||
            message === "Invalid exam preference." ||
            message.startsWith("Username must") ? 400 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};