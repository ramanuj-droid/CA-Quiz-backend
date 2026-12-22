
export interface NewsDataArticle {
  article_id: string;
  title: string;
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
  sentiment?: string;
  duplicate?: boolean;
}

export interface NewsDataResponse {
  status: "success" | "error";
  totalResults?: number;
  results?: NewsDataArticle[];
  nextPage?: string;
  error?: {
    message: string;
    code: string;
  };
}
