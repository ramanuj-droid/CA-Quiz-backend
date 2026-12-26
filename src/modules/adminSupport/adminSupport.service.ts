
import mongoose from "mongoose";

import Support from "./adminSupport.model.js";
import type {
  SupportSubject,
  SupportStatus,
} from "./adminSupport.model.js";

// Get all support tickets with search and pagination
export const getAllSupportService = async (query: {
  page?: string;
  limit?: string;
  search?: string;
}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const search = query.search?.trim();

  const filter: Record<string, unknown> = {};

  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      { subject: { $regex: search, $options: "i" } },
      { message: { $regex: search, $options: "i" } },
      ...(mongoose.Types.ObjectId.isValid(search)
        ? [{ _id: search }]
        : []),
    ];
  }

  const [tickets, totalTickets] = await Promise.all([
    Support.find(filter)
      .populate("user", "username email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Support.countDocuments(filter),
  ]);

  return {
    tickets,
    pagination: {
      totalTickets,
      currentPage: page,
      totalPages: Math.ceil(totalTickets / limit),
      limit,
    },
  };
};

// Get support KPI
export const getSupportKpiService = async () => {
  const [totalTickets, openTickets, resolvedTickets] =
    await Promise.all([
      Support.countDocuments(),
      Support.countDocuments({ status: "OPEN" }),
      Support.countDocuments({ status: "RESOLVED" }),
    ]);

  return {
    totalTickets,
    openTickets,
    resolvedTickets,
  };
};

// Update support ticket status
export const updateSupportStatusService = async (
  ticketId: string,
  status: SupportStatus
) => {
  if (!mongoose.Types.ObjectId.isValid(ticketId)) {
    throw new Error("Invalid ticket ID.");
  }

  const allowedStatuses: SupportStatus[] = [
    "OPEN",
    "IN_PROGRESS",
    "RESOLVED",
  ];

  if (!allowedStatuses.includes(status)) {
    throw new Error("Invalid support ticket status.");
  }

  const updatedTicket = await Support.findByIdAndUpdate(
    ticketId,
    { status },
    {
      new: true,
      runValidators: true,
    }
  );

  if (!updatedTicket) {
    throw new Error("Support ticket not found.");
  }

  return updatedTicket;
};

// Delete support ticket
export const deleteSupportService = async (ticketId: string) => {
  if (!mongoose.Types.ObjectId.isValid(ticketId)) {
    throw new Error("Invalid ticket ID.");
  }

  const deletedTicket = await Support.findByIdAndDelete(ticketId);

  if (!deletedTicket) {
    throw new Error("Support ticket not found.");
  }

  return {
    id: deletedTicket._id,
    message: "Support ticket deleted successfully.",
  };
};
