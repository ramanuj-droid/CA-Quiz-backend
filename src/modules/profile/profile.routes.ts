
import { Router } from "express";

import {
  getMyProfileController,
  updateMyProfileController,
} from "./profile.controller.js";

import { protect } from "../../middlewares/auth.middleware.js";

const router = Router();

// All profile routes require authentication
router.use(protect);

// Get logged-in user's profile
router.get("/me", getMyProfileController);

// Update logged-in user's profile
router.patch("/me", updateMyProfileController);

export default router;
