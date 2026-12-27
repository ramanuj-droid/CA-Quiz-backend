import { env } from "../../config/env.js";

import {  EXAM_CONFIG,  QUIZ_SOURCE_CONFIG, } from "./quiz.constants.js";

import type {  ExamType,  GNewsArticle,  GNewsResponse,} from "./quiz.types.js";

const REQUEST_TIMEOUT = 15000;
const ARTICLES_PER_KEYWORD = 10;

// GNews Free plan: keep requests at least 1 second apart.
const REQUEST_DELAY = 1200;

class QuizServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "QuizServiceError";
  }
}

/**
 * Delay execution between GNews requests.
 */
const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Fetch articles from GNews for one search keyword.
 */
const fetchNewsByKeyword = async (
  keyword: string,
  from: string,
  to: string
): Promise<GNewsArticle[]> => {
  const url = new URL(`${env.GNEWS_BASE_URL}/search`);

  url.searchParams.set("q", keyword);
  url.searchParams.set("lang", QUIZ_SOURCE_CONFIG.LANGUAGE);
  url.searchParams.set("country", QUIZ_SOURCE_CONFIG.COUNTRY);
  url.searchParams.set("from", from);
  url.searchParams.set("to", to);
  url.searchParams.set("max", String(ARTICLES_PER_KEYWORD));
  url.searchParams.set("sortby", QUIZ_SOURCE_CONFIG.SORT_BY);

  try {
    const response = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "X-Api-Key": env.GNEWS_API_KEY,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT),
    });

    if (!response.ok) {
      const errorBody = await response.text();

      console.error("GNews API error:", {
        status: response.status,
        keyword,
        response: errorBody,
      });

      throw new QuizServiceError(
        `GNews request failed with status ${response.status}.`
      );
    }

    const data = (await response.json()) as GNewsResponse;

    return Array.isArray(data.articles)
      ? data.articles
      : [];
  } catch (error: unknown) {
    if (error instanceof QuizServiceError) {
      throw error;
    }

    if (
      error instanceof Error &&
      error.name === "TimeoutError"
    ) {
      throw new QuizServiceError(
        "GNews API request timed out."
      );
    }

    throw new QuizServiceError(
      "Unable to connect to GNews API."
    );
  }
};

/**
 * Remove duplicate articles using URL and title.
 */
const removeDuplicateArticles = (
  articles: GNewsArticle[]
): GNewsArticle[] => {
  const uniqueArticles = new Map<string, GNewsArticle>();

  for (const article of articles) {
    const normalizedUrl = article.url?.trim().toLowerCase();
    const normalizedTitle = article.title?.trim().toLowerCase();

    if (!normalizedUrl || !normalizedTitle) {
      continue;
    }

    const key = normalizedUrl || normalizedTitle;

    if (!uniqueArticles.has(key)) {
      uniqueArticles.set(key, article);
    }
  }

  return Array.from(uniqueArticles.values());
};

/**
 * Validate article publication date.
 */
const filterArticlesByDate = (
  articles: GNewsArticle[],
  fromDate: Date,
  toDate: Date
): GNewsArticle[] => {
  return articles.filter((article) => {
    const publishedDate = new Date(article.publishedAt);

    if (Number.isNaN(publishedDate.getTime())) {
      return false;
    }

    return publishedDate >= fromDate && publishedDate <= toDate;
  });
};

/**
 * Normalize articles before passing them to Gemini.
 */
const normalizeArticles = (
  articles: GNewsArticle[]
): GNewsArticle[] => {
  return articles.map((article) => ({
    title: article.title.trim(),
    description: article.description?.trim() || null,
    content: article.content?.trim() || null,
    url: article.url,
    image: article.image || null,
    publishedAt: article.publishedAt,
    source: {
      name: article.source?.name || "Unknown",
      url: article.source?.url || "",
    },
  }));
};

/**
 * Fetch current-affairs articles for a selected exam.
 */
export const getCurrentAffairsArticles = async (
  exam: ExamType
): Promise<GNewsArticle[]> => {
  if (!env.GNEWS_API_KEY) {
    throw new QuizServiceError(
      "GNews API key is not configured."
    );
  }

  const examConfig = EXAM_CONFIG[exam];

  if (!examConfig) {
    throw new QuizServiceError(
      "Invalid exam selected."
    );
  }

  const toDate = new Date();

  const fromDate = new Date(toDate);
  fromDate.setMonth(
    fromDate.getMonth() -
      QUIZ_SOURCE_CONFIG.DEFAULT_PERIOD_MONTHS
  );

  const from = fromDate.toISOString();
  const to = toDate.toISOString();

  try {
    const allArticles: GNewsArticle[] = [];

    // Fetch articles one at a time with a rate-limit delay.
    for (
      let index = 0;
      index < examConfig.searchKeywords.length;
      index++
    ) {
      const keyword = examConfig.searchKeywords[index];

      // Protect against undefined array values.
      if (keyword === undefined) {
        continue;
      }

      console.log(
        `Fetching GNews articles (${index + 1}/${examConfig.searchKeywords.length}): ${keyword}`
      );

      const articles = await fetchNewsByKeyword(
        keyword,
        from,
        to
      );

      allArticles.push(...articles);

      // Wait before sending the next request.
      if (index < examConfig.searchKeywords.length - 1) {
        await delay(REQUEST_DELAY);
      }
    }

    const uniqueArticles =
      removeDuplicateArticles(allArticles);

    const filteredArticles = filterArticlesByDate(
      uniqueArticles,
      fromDate,
      toDate
    );

    return normalizeArticles(filteredArticles);
  } catch (error: unknown) {
    if (error instanceof QuizServiceError) {
      throw error;
    }

    throw new QuizServiceError(
      "Failed to fetch current-affairs articles."
    );
  }
};