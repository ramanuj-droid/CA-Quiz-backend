import type { Request, Response } from "express";
import { getDailyCANewsService } from "./dailyCA.service.js";

export const getDailyCANewsController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const category =
      typeof req.query.category === "string" ? req.query.category : undefined;

    const q =
      typeof req.query.q === "string" ? req.query.q : undefined;

    const page =
      typeof req.query.page === "string" ? req.query.page : undefined;

    const result = await getDailyCANewsService({
      ...(category !== undefined && { category }),
      ...(q !== undefined && { q }),
      ...(page !== undefined && { page }),
    });

    res.status(200).json({
      success: true,
      message: "Daily current affairs fetched successfully.",
      data: result.articles,
      pagination: result.pagination,
    });
  } catch (error) {
    console.error("Daily CA Controller Error:", error);

    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch daily current affairs.",
    });
  }
};