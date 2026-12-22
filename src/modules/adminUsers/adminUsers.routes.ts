
import { Router } from "express";

import {
  getAllUsersController,
  getUsersKpiController,
  deleteUserController,
} from "./adminUsers.controller.js";

import {
  protect,
  adminOnly,
} from "../../middlewares/auth.middleware.js";

const router = Router();

// All admin user routes require ADMIN authentication
router.use(protect, adminOnly);

// Get all users
router.get("/", getAllUsersController);

// Get users KPI
router.get("/kpi", getUsersKpiController);

// Delete user
router.delete("/:id", deleteUserController);

export default router;
