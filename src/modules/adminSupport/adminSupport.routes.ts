
import { Router } from "express";

import {
  getAllSupportController,
  getSupportKpiController,
  updateSupportStatusController,
  deleteSupportController,
  createGuestSupportController,
  createUserSupportController,
} from "./adminSupport.controller.js";

import {
  protect,
  adminOnly,
} from "../../middlewares/auth.middleware.js";

const router = Router();

// ==========================================
// PUBLIC SUPPORT API
// ==========================================

// Guest support submission
router.post("/guest", createGuestSupportController);

// ==========================================
// LOGGED-IN USER SUPPORT API
// ==========================================

// Authenticated user support submission
router.post("/", protect, createUserSupportController);

// ==========================================
// ADMIN SUPPORT APIs
// ==========================================

router.use(protect, adminOnly);

// Get all support tickets
router.get("/", getAllSupportController);

// Get support KPI
router.get("/kpi", getSupportKpiController);

// Update support ticket status
router.patch("/:id", updateSupportStatusController);

// Delete support ticket
router.delete("/:id", deleteSupportController);

export default router;
