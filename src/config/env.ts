import dotenv from "dotenv";
dotenv.config();

const requiredEnv = [ "MONGODB_URI", "JWT_SECRET",
] as const;

for (const key of requiredEnv) {
  if (!process.env[key]) {
    throw new Error(
      `Missing required environment variable: ${key}`
    );
  }
}

export const env = {
  NODE_ENV: process.env.NODE_ENV || "development",

  PORT: Number(process.env.PORT) || 5000,

  CLIENT_URL:
    process.env.CLIENT_URL || "http://localhost:3000",

  // Database
  MONGODB_URI: process.env.MONGODB_URI!,

  // Authentication
  JWT_SECRET: process.env.JWT_SECRET!,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",

  // Quiz - GNews API
  GNEWS_API_KEY: process.env.GNEWS_API_KEY || "",
  GNEWS_BASE_URL:
    process.env.GNEWS_BASE_URL || "https://gnews.io/api/v4",

  // Daily CA - NewsData.io API
  NEWSDATA_API_KEY: process.env.NEWSDATA_API_KEY || "",

  // Gemini API - Quiz Question Generation
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || "",
  GEMINI_MODEL:
    process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
};