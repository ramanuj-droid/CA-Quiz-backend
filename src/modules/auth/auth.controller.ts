
import type { Request, Response } from "express";

import {
  registerService,
  loginService,
  logoutService,
} from "./auth.service.js";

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
  req: Request,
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
  req: Request,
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

// Logout
export const logoutController = async (
  _req: Request,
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
