
import mongoose, { Document, Model, Schema } from "mongoose";

export type UserRole = "USER" | "ADMIN";

export type ExamPreference =
  | "UPSC"
  | "SSC"
  | "BANKING"
  | "RAILWAY"
  | "STATE_PSC"
  | "DEFENCE"
  | "TEACHING"
  | "OTHER";

export interface IAuth extends Document {
  username: string;
  email: string;
  password: string;
  role: UserRole;
  examPreference?: ExamPreference;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const authSchema = new Schema<IAuth>(
  {
    username: {
      type: String,
      required: [true, "Username is required"],
      trim: true,
      minlength: 3,
      maxlength: 30,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false,
    },

    role: {
      type: String,
      enum: ["USER", "ADMIN"],
      default: "USER",
      required: true,
    },

    examPreference: {
      type: String,
      enum: [
        "UPSC",
        "SSC",
        "BANKING",
        "RAILWAY",
        "STATE_PSC",
        "DEFENCE",
        "TEACHING",
        "OTHER",
      ],
      default: "OTHER",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Auth: Model<IAuth> =
  mongoose.models.Auth ||
  mongoose.model<IAuth>("Auth", authSchema);

export default Auth;
