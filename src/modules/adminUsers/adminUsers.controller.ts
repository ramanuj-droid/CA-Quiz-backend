
import type { Request, Response } from "express";

import {
  getAllUsersService,
  getUsersKpiService,
  deleteUserService,
} from "./adminUsers.service.js";

// Get all users
export const getAllUsersController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await getAllUsersService({
      page: req.query.page as string,
      limit: req.query.limit as string,
      search: req.query.search as string,
    });

    res.status(200).json({
      success: true,
      message: "Users fetched successfully.",
      data: result.users,
      pagination: result.pagination,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch users.",
    });
  }
};

// Get users KPI
export const getUsersKpiController = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await getUsersKpiService();

    res.status(200).json({
      success: true,
      message: "Users KPI fetched successfully.",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch users KPI.",
    });
  }
};

// Delete user
export const deleteUserController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await deleteUserService(req.params.id);

    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        id: result.id,
        email: result.email,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to delete user.";

    const statusCode =
      message === "Invalid user ID." ? 400 :
      message === "User not found." ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
