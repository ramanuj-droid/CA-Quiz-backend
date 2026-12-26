
import type { Response } from "express";

import {
  registerService,
  loginService,
  logoutService,
} from "./auth.service.js";

import type { AuthRequest } from "../../middlewares/auth.middleware.js";
import { env } from "../../config/env.js";

// Cookie configuration
const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
};

// Register
export const registerController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const user = await registerService(req.body);

    res.status(201).json({
      success: true,
      message: "Registration successful.",
      data: user,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Registration failed.",
    });
  }
};

// Login
export const loginController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const result = await loginService(req.body);

    res.cookie("token", result.token, cookieOptions);

    res.status(200).json({
      success: true,
      message: "Login successful.",
      data: result.user,
    });
  } catch (error) {
    res.status(401).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Login failed.",
    });
  }
};

// Get Current Authenticated User
export const getMeController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required. Please login.",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Authenticated user fetched successfully.",
      data: req.user,
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Failed to fetch authenticated user.",
    });
  }
};

// Logout
export const logoutController = async (
  _req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const result = await logoutService();

    res.clearCookie("token", {
      httpOnly: true,
      secure: env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch {
    res.status(500).json({
      success: false,
      message: "Logout failed.",
    });
  }
};
