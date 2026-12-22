
import { Router } from "express";

import {
  registerController,
  loginController,
  logoutController,
} from "./auth.controller.js";

import { protect } from "../../middlewares/auth.middleware.js";

const router = Router();

// Register
router.post("/register", registerController);

// Login
router.post("/login", loginController);

// Logout
router.post("/logout", protect, logoutController);

export default router;
