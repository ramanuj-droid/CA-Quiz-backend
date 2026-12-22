
import type { Request, Response } from "express";

import {
  importNewsService,
  getAllDailyCAService,
  getDailyCAByIdService,
  updateDailyCAService,
  deleteDailyCAService,
} from "./dailyCA.service.js";

// Import news from NewsData.io
export const importNewsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await importNewsService({
      category: req.query.category as string,
      page: req.query.page as string,
    });

    res.status(200).json({
      success: true,
      message: "News import completed successfully.",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to import news.",
    });
  }
};

// Get all Daily CA articles
export const getAllDailyCAController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await getAllDailyCAService({
      page: req.query.page as string,
      limit: req.query.limit as string,
      search: req.query.search as string,
      category: req.query.category as string,
      status: req.query.status as string,
    });

    res.status(200).json({
      success: true,
      message: "Daily CA articles fetched successfully.",
      data: result.articles,
      pagination: result.pagination,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch articles.",
    });
  }
};

// Get single Daily CA article
export const getDailyCAByIdController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const article = await getDailyCAByIdService(req.params.id);

    res.status(200).json({
      success: true,
      message: "Daily CA article fetched successfully.",
      data: article,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to fetch article.";

    const statusCode =
      message === "Invalid article ID." ? 400 :
      message === "Article not found." ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Update Daily CA article
export const updateDailyCAController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const article = await updateDailyCAService(
      req.params.id,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Daily CA article updated successfully.",
      data: article,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update article.";

    const statusCode =
      message === "Invalid article ID." ? 400 :
      message === "Article not found." ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// Delete Daily CA article
export const deleteDailyCAController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await deleteDailyCAService(req.params.id);

    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        id: result.id,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to delete article.";

    const statusCode =
      message === "Invalid article ID." ? 400 :
      message === "Article not found." ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
