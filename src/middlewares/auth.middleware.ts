import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import Auth from "../modules/auth/auth.model.js";
import type { UserRole } from "../modules/auth/auth.model.js";
import { env } from "../config/env.js";

interface JwtPayload {
  id: string;
}

export interface AuthRequest extends Request {
  user?: {
    id: string;
    _id: string;
    username: string;
    email: string;
    role: UserRole;
    isActive: boolean;
  };
}

// Verify JWT and authenticate user (login required)
export const protect = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      res.status(401).json({
        success: false,
        message: "Authentication required. Please login.",
      });
      return;
    }

    const decoded = jwt.verify(
      token,
      env.JWT_SECRET
    ) as JwtPayload;

    const user = await Auth.findById(decoded.id);

    if (!user) {
      res.status(401).json({
        success: false,
        message: "User not found. Please login again.",
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        success: false,
        message: "Your account has been deactivated.",
      });
      return;
    }

    req.user = {
      id: user._id.toString(),
      _id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: "Session expired. Please login again.",
      });
      return;
    }

    res.status(401).json({
      success: false,
      message: "Invalid authentication token.",
    });
  }
};

// Optional authentication (allows guests)
export const optionalProtect = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = req.cookies?.token;

    // No token means guest access.
    if (!token) {
      next();
      return;
    }

    const decoded = jwt.verify(
      token,
      env.JWT_SECRET
    ) as JwtPayload;

    const user = await Auth.findById(decoded.id);

    if (!user) {
      res.status(401).json({
        success: false,
        message: "User not found. Please login again.",
      });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({
        success: false,
        message: "Your account has been deactivated.",
      });
      return;
    }

    req.user = {
      id: user._id.toString(),
      _id: user._id.toString(),
      username: user.username,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      res.status(401).json({
        success: false,
        message: "Session expired. Please login again.",
      });
      return;
    }

    res.status(401).json({
      success: false,
      message: "Invalid authentication token.",
    });
  }
};

// Authorize ADMIN only
export const adminOnly = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  if (req.user.role !== "ADMIN") {
    res.status(403).json({
      success: false,
      message: "Access denied. Admin privileges required.",
    });
    return;
  }

  next();
};

// Authorize USER only
export const userOnly = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Authentication required.",
    });
    return;
  }

  if (req.user.role !== "USER") {
    res.status(403).json({
      success: false,
      message: "Access denied. User privileges required.",
    });
    return;
  }

  next();
};