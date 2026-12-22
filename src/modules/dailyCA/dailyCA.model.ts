
import mongoose, { Schema } from "mongoose";
import type { Document, Model } from "mongoose";

export type DailyCACategory =
  | "NATIONAL"
  | "INTERNATIONAL"
  | "ECONOMY"
  | "SCIENCE_TECHNOLOGY"
  | "ENVIRONMENT"
  | "DEFENCE"
  | "SPORTS"
  | "AWARDS_APPOINTMENTS"
  | "REPORTS_INDEXES"
  | "OTHER";

export type DailyCAStatus =
  | "DRAFT"
  | "PUBLISHED"
  | "ARCHIVED";

export interface IDailyCA extends Document {
  articleId: string;
  title: string;
  description: string;
  sourceUrl: string;
  sourceName: string;
  imageUrl: string | null;
  publishedAt: Date;

  category: DailyCACategory;
  aiSummary: string;
  examRelevance: string;
  keyPoints: string[];

  status: DailyCAStatus;
  createdAt: Date;
  updatedAt: Date;
}

const dailyCASchema = new Schema<IDailyCA>(
  {
    articleId: {
      type: String,
      required: true,
      unique: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      default: "",
    },

    sourceUrl: {
      type: String,
      required: true,
    },

    sourceName: {
      type: String,
      required: true,
    },

    imageUrl: {
      type: String,
      default: null,
    },

    publishedAt: {
      type: Date,
      required: true,
    },

    category: {
      type: String,
      enum: [
        "NATIONAL",
        "INTERNATIONAL",
        "ECONOMY",
        "SCIENCE_TECHNOLOGY",
        "ENVIRONMENT",
        "DEFENCE",
        "SPORTS",
        "AWARDS_APPOINTMENTS",
        "REPORTS_INDEXES",
        "OTHER",
      ],
      default: "OTHER",
    },

    aiSummary: {
      type: String,
      default: "",
    },

    examRelevance: {
      type: String,
      default: "",
    },

    keyPoints: {
      type: [String],
      default: [],
    },

    status: {
      type: String,
      enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      default: "DRAFT",
    },
  },
  {
    timestamps: true,
  }
);

dailyCASchema.index({ status: 1, publishedAt: -1 });
dailyCASchema.index({ category: 1, publishedAt: -1 });

const DailyCA: Model<IDailyCA> =
  mongoose.models.DailyCA ||
  mongoose.model<IDailyCA>("DailyCA", dailyCASchema);

export default DailyCA;
