
import { Router } from "express";

import {
  importNewsController,
  getAllDailyCAController,
  getDailyCAByIdController,
  updateDailyCAController,
  deleteDailyCAController,
} from "./dailyCA.controller.js";

import {
  protect,
  adminOnly,
} from "../../middlewares/auth.middleware.js";

const router = Router();

// All Daily CA admin routes require ADMIN authentication
router.use(protect, adminOnly);

// Import news from NewsData.io
router.post("/import", importNewsController);

// Get all articles
router.get("/", getAllDailyCAController);

// Get single article
router.get("/:id", getDailyCAByIdController);

// Update article / publish article
router.patch("/:id", updateDailyCAController);

// Delete article
router.delete("/:id", deleteDailyCAController);

export default router;
