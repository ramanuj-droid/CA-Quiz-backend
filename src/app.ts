import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";

// Authentication
import authRoutes from "./modules/auth/auth.routes.js";
import profileRoutes from "./modules/profile/profile.routes.js";

// Admin modules
import adminUsersRoutes from "./modules/adminUsers/adminUsers.routes.js";
import adminSupportRoutes from "./modules/adminSupport/adminSupport.routes.js";

// Public modules
import dailyCARoutes from "./modules/dailyCA/dailyCA.routes.js";
import leaderboardRoutes from "./modules/leaderboard/leaderboard.routes.js";
import quizRoutes from "./modules/quiz/quiz.routes.js";

// Quiz Attempts
import quizAttemptRoutes from "./modules/quizAttempt/quizAttempt.routes.js";

// Application
const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: env.CLIENT_URL,
    credentials: true,
  })
);

// Request parsing
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));

// Cookie parser
app.use(cookieParser());

// HTTP request logger
if (env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Authentication routes
app.use("/api/auth", authRoutes);
app.use("/api/profile", profileRoutes);

// Public/user-facing routes
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/quiz", quizRoutes);

// Quiz Attempt routes
app.use("/api/quiz-attempts", quizAttemptRoutes);

// Daily Current Affairs
app.use("/api/daily-ca", dailyCARoutes);

// Admin routes
app.use("/api/admin/users", adminUsersRoutes);
app.use("/api/support", adminSupportRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "CurrentAffairQuiz API is running",
    environment: env.NODE_ENV,
  });
});

export default app;