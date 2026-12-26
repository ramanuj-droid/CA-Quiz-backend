
import { Router } from "express";

import {
  getDailyCANewsController,
} from "./dailyCA.controller.js";

const router = Router();

// GET /api/daily-ca
router.get("/", getDailyCANewsController);

export default router;
