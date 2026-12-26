
import { env } from "../../config/env.js";

import type {
  NewsDataResponse,
  DailyCAArticle,
  DailyCAQuery,
} from "./dailyCA.types.js";

const NEWSDATA_BASE_URL = "https://newsdata.io/api/1/latest";
const ARTICLES_PER_PAGE = 5;

// Map website categories to NewsData.io categories
const CATEGORY_MAP: Record<string, string> = {
  national: "domestic",
  international: "world",
  economy: "business",
  science: "science",
  science_technology: "technology",
  technology: "technology",
  sports: "sports",
  environment: "environment",
  politics: "politics",
  business: "business",
  health: "health",
  education: "education",
  entertainment: "entertainment",
};

export const getDailyCANewsService = async (
  params: DailyCAQuery
) => {
  if (!env.NEWSDATA_API_KEY) {
    throw new Error(
      "NEWSDATA_API_KEY is missing in environment variables."
    );
  }

  const url = new URL(NEWSDATA_BASE_URL);

  // Default news settings
  url.searchParams.set("country", "in");
  url.searchParams.set("language", "en");
  url.searchParams.set("apikey", env.NEWSDATA_API_KEY);
  url.searchParams.set("size", String(ARTICLES_PER_PAGE));

  // Category mapping
  if (params.category) {
    const requestedCategory = params.category.toLowerCase();

    const providerCategory = CATEGORY_MAP[requestedCategory];

    if (providerCategory) {
      url.searchParams.set("category", providerCategory);
    } else {
      console.warn(
        `Unsupported Daily CA category: ${params.category}`
      );
    }
  }

  // Optional keyword search
  if (params.q?.trim()) {
    url.searchParams.set("q", params.q.trim());
  }

  // NewsData.io pagination cursor
  if (params.page) {
    url.searchParams.set("page", params.page);
  }

  let response: Response;

  try {
    response = await fetch(url.toString());
  } catch (error) {
    console.error("NewsData.io Network Error:", error);

    throw new Error(
      "Unable to connect to NewsData.io. Please try again later."
    );
  }

  let result: NewsDataResponse;

  try {
    result = (await response.json()) as NewsDataResponse;
  } catch {
    console.error(
      "NewsData.io returned an invalid JSON response."
    );

    throw new Error(
      `NewsData.io returned an invalid response. HTTP ${response.status}.`
    );
  }

  // Handle provider errors
  if (!response.ok || result.status !== "success") {
    console.error("NewsData.io API Error:", {
      httpStatus: response.status,
      providerResponse: result,
    });

    throw new Error(
      result.error?.message ||
        `NewsData.io request failed. HTTP ${response.status}.`
    );
  }

  // Normalize provider articles
  const articles: DailyCAArticle[] = (
    result.results || []
  ).map((article) => ({
    articleId: article.article_id,
    title: article.title || "Untitled article",
    description: article.description || "",
    imageUrl: article.image_url || null,
    sourceName:
      article.source_name ||
      article.source_id ||
      "Unknown source",
    sourceUrl: article.link,
    publishedAt: article.pubDate,
    category: article.category || [],
  }));

  return {
    articles,
    pagination: {
      nextPage: result.nextPage || null,
      hasNextPage: Boolean(result.nextPage),
    },
  };
};
