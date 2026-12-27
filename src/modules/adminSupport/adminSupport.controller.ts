import type { Request, Response } from "express";

import {
  getAllSupportService,
  getSupportKpiService,
  updateSupportStatusService,
  deleteSupportService,
} from "./adminSupport.service.js";

import {  createGuestSupportService,  createUserSupportService,} from "./support.service.js";
import type {  SupportStatus,  SupportSubject, } from "./adminSupport.model.js";
import type { AuthRequest } from "../../middlewares/auth.middleware.js";

const ALLOWED_SUBJECTS: SupportSubject[] = [  "LOGIN_ISSUE",  "ACCOUNT_RELATED",  "QUIZ_SUBMISSION",  "TECHNICAL_ISSUE",  "OTHER",];
const ALLOWED_STATUSES: SupportStatus[] = [  "OPEN",  "IN_PROGRESS",  "RESOLVED",];

// ==========================================
// GUEST SUPPORT SUBMISSION
// ==========================================

export const createGuestSupportController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { name, email, subject, message } = req.body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !subject ||
      !message?.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "All fields are required.",
      });
      return;
    }

    if (!ALLOWED_SUBJECTS.includes(subject)) {
      res.status(400).json({
        success: false,
        message: "Invalid support subject.",
      });
      return;
    }

    const result = await createGuestSupportService({
      name: name.trim(),
      email: email.trim(),
      subject,
      message: message.trim(),
    });

    res.status(201).json({
      success: true,
      message: "Support request submitted successfully.",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to submit support request.",
    });
  }
};

// ==========================================
// LOGGED-IN USER SUPPORT SUBMISSION
// ==========================================

export const createUserSupportController = async (
  req: AuthRequest,
  res: Response
): Promise<void> => {
  try {
    const { subject, message } = req.body;

    if (!subject || !message?.trim()) {
      res.status(400).json({
        success: false,
        message: "Subject and message are required.",
      });
      return;
    }

    if (!ALLOWED_SUBJECTS.includes(subject)) {
      res.status(400).json({
        success: false,
        message: "Invalid support subject.",
      });
      return;
    }

    if (!req.user) {
      res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
      return;
    }

    const result = await createUserSupportService(
      {
        id: req.user.id,
        username: req.user.username,
        email: req.user.email,
      },
      {
        subject,
        message: message.trim(),
      }
    );

    res.status(201).json({
      success: true,
      message: "Support request submitted successfully.",
      data: result,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to submit support request.",
    });
  }
};

// ==========================================
// ADMIN - GET ALL SUPPORT TICKETS
// ==========================================

export const getAllSupportController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await getAllSupportService({
      page: req.query.page as string,
      limit: req.query.limit as string,
      search: req.query.search as string,
    });

    res.status(200).json({
      success: true,
      message: "Support tickets fetched successfully.",
      data: result.tickets,
      pagination: result.pagination,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch support tickets.",
    });
  }
};

// ==========================================
// ADMIN - GET SUPPORT KPI
// ==========================================

export const getSupportKpiController = async (
  _req: Request,
  res: Response
): Promise<void> => {
  try {
    const result = await getSupportKpiService();

    res.status(200).json({
      success: true,
      message: "Support KPI fetched successfully.",
      data: result,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message:
        error instanceof Error
          ? error.message
          : "Failed to fetch support KPI.",
    });
  }
};

// ==========================================
// ADMIN - UPDATE SUPPORT STATUS
// ==========================================

export const updateSupportStatusController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const { status } = req.body;

    if (!ALLOWED_STATUSES.includes(status)) {
      res.status(400).json({
        success: false,
        message: "Invalid support ticket status.",
      });
      return;
    }

    const ticketId = req.params.id;

    if (typeof ticketId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid support ticket ID.",
      });
      return;
    }

    const result = await updateSupportStatusService(
      ticketId,
      status
    );

    res.status(200).json({
      success: true,
      message: "Support ticket status updated successfully.",
      data: result,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update support ticket.";

    const statusCode =
      message === "Invalid ticket ID." ? 400 :
      message === "Support ticket not found." ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

// ==========================================
// ADMIN - DELETE SUPPORT TICKET
// ==========================================

export const deleteSupportController = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const ticketId = req.params.id;

    if (typeof ticketId !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid support ticket ID.",
      });
      return;
    }

    const result = await deleteSupportService(ticketId);

    res.status(200).json({
      success: true,
      message: result.message,
      data: {
        id: result.id,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Failed to delete support ticket.";

    const statusCode =
      message === "Invalid ticket ID." ? 400 :
      message === "Support ticket not found." ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};