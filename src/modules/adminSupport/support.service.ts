
import Support from "./adminSupport.model.js";
import type { SupportSubject } from "./adminSupport.model.js";

// ==========================================
// GUEST USER SUPPORT SUBMISSION
// ==========================================

export const createGuestSupportService = async (data: {
  name: string;
  email: string;
  subject: SupportSubject;
  message: string;
}) => {
  const { name, email, subject, message } = data;

  const ticket = await Support.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    subject,
    message: message.trim(),
    status: "OPEN",
  });

  return {
    id: ticket._id,
    name: ticket.name,
    email: ticket.email,
    subject: ticket.subject,
    message: ticket.message,
    status: ticket.status,
    createdAt: ticket.createdAt,
  };
};

// ==========================================
// LOGGED-IN USER SUPPORT SUBMISSION
// ==========================================

export const createUserSupportService = async (
  user: {
    id: string;
    username: string;
    email: string;
  },
  data: {
    subject: SupportSubject;
    message: string;
  }
) => {
  const ticket = await Support.create({
    user: user.id,
    name: user.username,
    email: user.email,
    subject: data.subject,
    message: data.message.trim(),
    status: "OPEN",
  });

  return {
    id: ticket._id,
    name: ticket.name,
    email: ticket.email,
    subject: ticket.subject,
    message: ticket.message,
    status: ticket.status,
    createdAt: ticket.createdAt,
  };
};
