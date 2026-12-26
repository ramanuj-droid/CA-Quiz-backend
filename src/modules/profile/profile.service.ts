
import Auth from "../auth/auth.model.js";

const VALID_EXAM_PREFERENCES = [
  "UPSC",
  "SSC",
  "BANKING",
  "RAILWAY",
  "STATE_PSC",
  "DEFENCE",
  "TEACHING",
  "OTHER",
] as const;

// Get logged-in user's profile
export const getMyProfileService = async (userId: string) => {
  const user = await Auth.findById(userId).select(
    "username email role examPreference isActive createdAt updatedAt"
  );

  if (!user) {
    throw new Error("User profile not found.");
  }

  return {
    id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
    examPreference: user.examPreference,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};

// Update logged-in user's profile
export const updateMyProfileService = async (
  userId: string,
  data: {
    username?: string;
    examPreference?: string;
  }
) => {
  const updateData: {
    username?: string;
    examPreference?: (typeof VALID_EXAM_PREFERENCES)[number];
  } = {};

  if (data.username !== undefined) {
    const username = data.username.trim();

    if (username.length < 3 || username.length > 30) {
      throw new Error("Username must be between 3 and 30 characters.");
    }

    updateData.username = username;
  }

  if (data.examPreference !== undefined) {
    const examPreference = data.examPreference.toUpperCase();

    if (
      !VALID_EXAM_PREFERENCES.includes(
        examPreference as (typeof VALID_EXAM_PREFERENCES)[number]
      )
    ) {
      throw new Error("Invalid exam preference.");
    }

    updateData.examPreference =
      examPreference as (typeof VALID_EXAM_PREFERENCES)[number];
  }

  if (Object.keys(updateData).length === 0) {
    throw new Error("Please provide at least one field to update.");
  }

  const user = await Auth.findByIdAndUpdate(
    userId,
    { $set: updateData },
    {
      new: true,
      runValidators: true,
    }
  ).select("username email role examPreference isActive createdAt updatedAt");

  if (!user) {
    throw new Error("User profile not found.");
  }

  return {
    id: user._id,
    username: user.username,
    email: user.email,
    role: user.role,
    examPreference: user.examPreference,
    isActive: user.isActive,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};
