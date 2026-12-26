
import { Router } from "express";

import {
  registerController,
  loginController,
  getMeController,
  logoutController,
} from "./auth.controller.js";

import { protect } from "../../middlewares/auth.middleware.js";

const router = Router();

// Register
router.post("/register", registerController);

// Login
router.post("/login", loginController);

// Get Current Authenticated User
router.get("/me", protect, getMeController);

// Logout
router.post("/logout", protect, logoutController);

export default router;
