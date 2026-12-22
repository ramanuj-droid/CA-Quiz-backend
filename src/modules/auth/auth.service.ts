
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import Auth from "./auth.model.js";
import { env } from "../../config/env.js";

// Generate JWT token
const generateToken = (userId: string): string => {
  return jwt.sign(
    { id: userId },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions["expiresIn"] }
  );
};

// Register user
export const registerService = async (data: {
  username: string;
  email: string;
  password: string;
  examPreference?: string;
}) => {
  const { username, email, password, examPreference } = data;

  const existingUser = await Auth.findOne({
    email: email.toLowerCase().trim(),
  });

  if (existingUser) {
    throw new Error("Email already registered.");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await Auth.create({
    username,
    email: email.toLowerCase().trim(),
    password: hashedPassword,
    examPreference: examPreference || "OTHER",
    role: "USER",
  });

  return {
    id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
    examPreference: user.examPreference,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
};

// Login user
export const loginService = async (data: {
  email: string;
  password: string;
}) => {
  const { email, password } = data;

  const user = await Auth.findOne({
    email: email.toLowerCase().trim(),
  }).select("+password");

  if (!user) {
    throw new Error("Invalid email or password.");
  }

  if (!user.isActive) {
    throw new Error("Your account has been deactivated.");
  }

  const isPasswordValid = await bcrypt.compare(
    password,
    user.password
  );

  if (!isPasswordValid) {
    throw new Error("Invalid email or password.");
  }

  const token = generateToken(user._id.toString());

  return {
    token,
    user: {
      id: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      examPreference: user.examPreference,
      isActive: user.isActive,
    },
  };
};

// Logout user
export const logoutService = async () => {
  return {
    message: "Logged out successfully.",
  };
};
