import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import Auth from "./auth.model.js";
import type { ExamPreference } from "./auth.model.js";
import { env } from "../../config/env.js";

//=============== GENERATE JWT TOKEN =======================

const generateToken = (userId: string): string => {
  const options: jwt.SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as NonNullable<
      jwt.SignOptions["expiresIn"]
    >,
  };

  return jwt.sign(
    { id: userId },
    env.JWT_SECRET,
    options
  );
};


//================ REGISTER USER =======================

export const registerService = async (data: {
  username: string;
  email: string;
  password: string;
  examPreference?: ExamPreference;
}) => {
  const {
    username,
    email,
    password,
    examPreference,
  } = data;

  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await Auth.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw new Error("Email already registered.");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = new Auth({
    username: username.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    examPreference: examPreference ?? "OTHER",
    role: "USER",
  });

  await user.save();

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

// ============= LOGIN USER ====================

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

//============== LOGOUT USER =======================

export const logoutService = async () => {
  return {
    message: "Logged out successfully.",
  };
};