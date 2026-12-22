
import mongoose from "mongoose";

import DailyCA from "./dailyCA.model.js";
import type {
  DailyCACategory,
  DailyCAStatus,
} from "./dailyCA.model.js";

import { fetchLatestNewsService } from "./news.service.js";

// Import NewsData articles into MongoDB as drafts
export const importNewsService = async (params?: {
  category?: string;
  page?: string;
}) => {
  const result = await fetchLatestNewsService(params);

  let imported = 0;
  let skipped = 0;

  for (const article of result.articles) {
    const existing = await DailyCA.exists({
      articleId: article.article_id,
    });

    if (existing) {
      skipped++;
      continue;
    }

    await DailyCA.create({
      articleId: article.article_id,
      title: article.title,
      description: article.description || "",
      sourceUrl: article.link,
      sourceName: article.source_name,
      imageUrl: article.image_url,
      publishedAt: new Date(article.pubDate),
      status: "DRAFT",
    });

    imported++;
  }

  return {
    totalFetched: result.articles.length,
    imported,
    skipped,
    nextPage: result.nextPage,
  };
};

// Get stored articles with pagination and filters
export const getAllDailyCAService = async (query: {
  page?: string;
  limit?: string;
  search?: string;
  category?: string;
  status?: string;
}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const filter: Record<string, unknown> = {};

  if (query.search?.trim()) {
    filter.$or = [
      { title: { $regex: query.search.trim(), $options: "i" } },
      { sourceName: { $regex: query.search.trim(), $options: "i" } },
    ];
  }

  if (query.category) {
    filter.category = query.category;
  }

  if (query.status) {
    filter.status = query.status;
  }

  const [articles, totalArticles] = await Promise.all([
    DailyCA.find(filter)
      .sort({ publishedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    DailyCA.countDocuments(filter),
  ]);

  return {
    articles,
    pagination: {
      totalArticles,
      currentPage: page,
      totalPages: Math.ceil(totalArticles / limit),
      limit,
    },
  };
};

// Get single article
export const getDailyCAByIdService = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid article ID.");
  }

  const article = await DailyCA.findById(id);

  if (!article) {
    throw new Error("Article not found.");
  }

  return article;
};

// Update AI-generated content or article details
export const updateDailyCAService = async (
  id: string,
  data: {
    title?: string;
    description?: string;
    category?: DailyCACategory;
    aiSummary?: string;
    examRelevance?: string;
    keyPoints?: string[];
    status?: DailyCAStatus;
  }
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid article ID.");
  }

  const article = await DailyCA.findByIdAndUpdate(
    id,
    data,
    { new: true, runValidators: true }
  );

  if (!article) {
    throw new Error("Article not found.");
  }

  return article;
};

// Delete article
export const deleteDailyCAService = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid article ID.");
  }

  const article = await DailyCA.findByIdAndDelete(id);

  if (!article) {
    throw new Error("Article not found.");
  }

  return {
    id: article._id,
    message: "Article deleted successfully.",
  };
};
