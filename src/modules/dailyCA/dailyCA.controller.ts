
import type { Request, Response } from "express";

import { getDailyCANewsService } from "./dailyCA.service.js";

export const getDailyCANewsController = async (
  req: Request,
  res: Response
) => {
  try {
    const result = await getDailyCANewsService({
      category:
        typeof req.query.category === "string"
          ? req.query.category
          : undefined,

      q:
        typeof req.query.q === "string"
          ? req.query.q
          : undefined,

      page:
        typeof req.query.page === "string"
          ? req.query.page
          : undefined,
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
