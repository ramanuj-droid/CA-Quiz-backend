
import type { Request, Response } from "express";

import {
  getMyProfileService,
  updateMyProfileService,
} from "./profile.service.js";

// GET /api/profile/me
export const getMyProfileController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const profile = await getMyProfileService(userId);

    return res.status(200).json({
      success: true,
      message: "Profile fetched successfully.",
      data: profile,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to fetch profile.";

    const statusCode =
      message === "User profile not found." ? 404 : 500;

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// PATCH /api/profile/me
export const updateMyProfileController = async (
  req: Request,
  res: Response
) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const profile = await updateMyProfileService(userId, req.body);

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: profile,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update profile.";

    const statusCode =
      message === "User profile not found."
        ? 404
        : message === "Please provide at least one field to update." ||
            message === "Invalid exam preference." ||
            message.startsWith("Username must")
          ? 400
          : 500;

    return res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
