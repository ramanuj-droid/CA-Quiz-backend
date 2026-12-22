
import mongoose from "mongoose";
import Auth from "../auth/auth.model.js";

// Get all users with search and pagination
export const getAllUsersService = async (query: {
  page?: string;
  limit?: string;
  search?: string;
}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;

  const search = query.search?.trim();

  const filter: Record<string, unknown> = {
    role: "USER",
  };

  if (search) {
    filter.$or = [
      { username: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
      ...(mongoose.Types.ObjectId.isValid(search)
        ? [{ _id: search }]
        : []),
    ];
  }

  const [users, totalUsers] = await Promise.all([
    Auth.find(filter)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Auth.countDocuments(filter),
  ]);

  return {
    users,
    pagination: {
      totalUsers,
      currentPage: page,
      totalPages: Math.ceil(totalUsers / limit),
      limit,
    },
  };
};

// Get users KPI
export const getUsersKpiService = async () => {
  const [totalUsers, activeUsers, inactiveUsers] = await Promise.all([
    Auth.countDocuments({ role: "USER" }),
    Auth.countDocuments({ role: "USER", isActive: true }),
    Auth.countDocuments({ role: "USER", isActive: false }),
  ]);

  return {
    totalUsers,
    activeUsers,
    inactiveUsers,
  };
};

// Delete user
export const deleteUserService = async (userId: string) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID.");
  }

  const deletedUser = await Auth.findOneAndDelete({
    _id: userId,
    role: "USER",
  });

  if (!deletedUser) {
    throw new Error("User not found.");
  }

  return {
    id: deletedUser._id,
    email: deletedUser.email,
    message: "User deleted successfully.",
  };
};
