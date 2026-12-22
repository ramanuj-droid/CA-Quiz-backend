
import { GoogleGenAI } from "@google/genai";
import { env } from "./env.js";

let geminiClient: GoogleGenAI | null = null;

export const getGeminiClient = (): GoogleGenAI => {
  if (!env.GEMINI_API_KEY) {
    throw new Error(
      "GEMINI_API_KEY is missing from environment variables."
    );
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({
      apiKey: env.GEMINI_API_KEY,
    });
  }

  return geminiClient;
};

export const GEMINI_MODEL = env.GEMINI_MODEL;
