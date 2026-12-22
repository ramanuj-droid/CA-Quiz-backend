
import { Router } from "express";

import {
  getLeaderboardOverviewController,
  getTopThreeController,
  getLeaderboardController,
  getMyRankController,
} from "./leaderboard.controller.js";

import { protect } from "../../middlewares/auth.middleware.js";

const router = Router();

// Public leaderboard overview
router.get("/overview", getLeaderboardOverviewController);

// Public top three
router.get("/top-three", getTopThreeController);

// Public leaderboard rankings
router.get("/", getLeaderboardController);

// Logged-in user's rank
router.get("/my-rank", protect, getMyRankController);

export default router;
