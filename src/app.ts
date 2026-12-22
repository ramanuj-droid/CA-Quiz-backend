
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";

import { env } from "./config/env.js";

import authRoutes from "./modules/auth/auth.routes.js";

//admin
import adminUsersRoutes from "./modules/adminUsers/adminUsers.routes.js";
import adminSupportRoutes from "./modules/adminSupport/adminSupport.routes.js";
import dailyCARoutes from "./modules/dailyCA/dailyCA.routes.js";
import leaderboardRoutes from "./modules/leaderboard/leaderboard.routes.js";
import quizAttemptRoutes from "./modules/quizAttempt/quizAttempt.routes.js";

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

//modules
app.use("/api/auth", authRoutes);
app.use("/api/admin/daily-ca", dailyCARoutes);
app.use("/api/leaderboard", leaderboardRoutes);
app.use("/api/quiz-attempt", quizAttemptRoutes);

//admin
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
