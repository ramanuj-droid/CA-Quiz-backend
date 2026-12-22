
import mongoose, { Schema } from "mongoose";
import type { Document, Model } from "mongoose";

export type SupportStatus = "OPEN" | "IN_PROGRESS" | "RESOLVED";

export type SupportSubject =
  | "LOGIN_ISSUE"
  | "ACCOUNT_RELATED"
  | "QUIZ_SUBMISSION"
  | "TECHNICAL_ISSUE"
  | "OTHER";

export interface ISupport extends Document {
  user?: mongoose.Types.ObjectId;
  name: string;
  email: string;
  subject: SupportSubject;
  message: string;
  status: SupportStatus;
  createdAt: Date;
  updatedAt: Date;
}

const supportSchema = new Schema<ISupport>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "Auth",
      default: null,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    subject: {
      type: String,
      required: true,
      enum: [
        "LOGIN_ISSUE",
        "ACCOUNT_RELATED",
        "QUIZ_SUBMISSION",
        "TECHNICAL_ISSUE",
        "OTHER",
      ],
    },

    message: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
    },

    status: {
      type: String,
      enum: ["OPEN", "IN_PROGRESS", "RESOLVED"],
      default: "OPEN",
    },
  },
  {
    timestamps: true,
  }
);

supportSchema.index({ status: 1, createdAt: -1 });
supportSchema.index({ email: 1 });

const Support: Model<ISupport> =
  mongoose.models.Support ||
  mongoose.model<ISupport>("Support", supportSchema);

export default Support;
