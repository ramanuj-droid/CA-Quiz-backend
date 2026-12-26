
export interface NewsDataArticle {
  article_id: string;
  title: string | null;
  link: string;
  description: string | null;
  image_url: string | null;
  source_id: string;
  source_name: string;
  source_url: string;
  language: string;
  country: string[];
  category: string[];
  keywords: string[] | null;
  creator: string[] | null;
  pubDate: string;
  pubDateTZ: string;
}

export interface NewsDataResponse {
  status: "success" | "error";
  totalResults?: number;
  results?: NewsDataArticle[];
  nextPage?: string | null;
  error?: {
    message: string;
    code: string;
  };
}

// Normalized article returned by our backend
export interface DailyCAArticle {
  articleId: string;
  title: string;
  description: string;
  imageUrl: string | null;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  category: string[];
}

// Query parameters accepted by our API
export interface DailyCAQuery {
  category?: string;
  q?: string;
  page?: string;
}

// Response returned by our backend
export interface DailyCAResponse {
  success: boolean;
  data: DailyCAArticle[];
  pagination: {
    currentPage: number;
    nextPage: string | null;
    hasNextPage: boolean;
  };
}
