
import { env } from "../../config/env.js";

import type {
  NewsDataArticle,
  NewsDataResponse,
} from "./news.types.js";

const NEWSDATA_BASE_URL = "https://newsdata.io/api/1/latest";

// Fetch latest Indian news
export const fetchLatestNewsService = async (params?: {
  category?: string;
  page?: string;
}) => {
  if (!env.NEWSDATA_API_KEY) {
    throw new Error("NEWSDATA_API_KEY is missing.");
  }

  const url = new URL(NEWSDATA_BASE_URL);

  url.searchParams.set("country", "in");
  url.searchParams.set("language", "en");
  url.searchParams.set("apikey", env.NEWSDATA_API_KEY);

  if (params?.category) {
    url.searchParams.set("category", params.category);
  }

  if (params?.page) {
    url.searchParams.set("page", params.page);
  }

  const response = await fetch(url.toString());

  const data = (await response.json()) as NewsDataResponse;

  if (!response.ok || data.status !== "success") {
    throw new Error(
      data.error?.message || "Failed to fetch news from NewsData.io."
    );
  }

  const articles: NewsDataArticle[] = (data.results || []).map(
    (article) => ({
      ...article,
      title: article.title || "Untitled article",
      description: article.description || null,
      image_url: article.image_url || null,
    })
  );

  return {
    totalResults: data.totalResults || 0,
    articles,
    nextPage: data.nextPage || null,
  };
};
