
import mongoose from "mongoose";
import Auth from "../auth/auth.model.js";
import QuizAttempt from "../quizAttempt/quizAttempt.model.js";

type LeaderboardPeriod = "weekly" | "monthly" | "all-time";

type LeaderboardExam =
  | "OVERALL"
  | "UPSC"
  | "SSC"
  | "BANKING"
  | "RAILWAY"
  | "STATE_PSC"
  | "DEFENCE"
  | "TEACHING";

interface LeaderboardQuery {
  period?: string;
  exam?: string;
  page?: string;
  limit?: string;
  search?: string;
}

const getPeriodDate = (period: LeaderboardPeriod): Date | null => {
  const now = new Date();

  if (period === "weekly") {
    const date = new Date(now);
    date.setDate(date.getDate() - 7);
    return date;
  }

  if (period === "monthly") {
    const date = new Date(now);
    date.setMonth(date.getMonth() - 1);
    return date;
  }

  return null;
};

// Common leaderboard aggregation
const getLeaderboardData = async (
  query: LeaderboardQuery = {}
) => {
  const period = (query.period || "all-time") as LeaderboardPeriod;
  const exam = (query.exam || "OVERALL") as LeaderboardExam;

  const allowedPeriods = ["weekly", "monthly", "all-time"];
  const allowedExams = [
    "OVERALL",
    "UPSC",
    "SSC",
    "BANKING",
    "RAILWAY",
    "STATE_PSC",
    "DEFENCE",
    "TEACHING",
  ];

  if (!allowedPeriods.includes(period)) {
    throw new Error("Invalid leaderboard period.");
  }

  if (!allowedExams.includes(exam)) {
    throw new Error("Invalid exam filter.");
  }

  const match: Record<string, unknown> = {};

  const startDate = getPeriodDate(period);

  if (startDate) {
    match.completedAt = { $gte: startDate };
  }

  if (exam !== "OVERALL") {
    match.exam = exam;
  }

  const rankings = await QuizAttempt.aggregate([
    { $match: match },

    {
      $group: {
        _id: "$user",
        points: { $sum: "$score" },
        quizzes: { $sum: 1 },
        correctAnswers: { $sum: "$correctAnswers" },
        totalQuestions: { $sum: "$totalQuestions" },
        lastActivity: { $max: "$completedAt" },
      },
    },

    {
      $addFields: {
        accuracy: {
          $cond: [
            { $gt: ["$totalQuestions", 0] },
            {
              $multiply: [
                {
                  $divide: [
                    "$correctAnswers",
                    "$totalQuestions",
                  ],
                },
                100,
              ],
            },
            0,
          ],
        },
      },
    },

    { $sort: { points: -1, accuracy: -1, quizzes: -1 } },
  ]);

  if (!rankings.length) return [];

  const userIds = rankings.map((item) => item._id);

  const users = await Auth.find({
    _id: { $in: userIds },
    role: "USER",
    isActive: true,
  })
    .select("username email examPreference")
    .lean();

  const userMap = new Map(
    users.map((user) => [user._id.toString(), user])
  );

  const validRankings = rankings.filter((item) =>
    userMap.has(item._id.toString())
  );

  return Promise.all(
    validRankings.map(async (item, index) => {
      const user = userMap.get(item._id.toString())!;

      return {
        rank: index + 1,
        userId: item._id,
        username: user.username,
        email: user.email,
        exam: user.examPreference || "OTHER",
        points: item.points,
        quizzes: item.quizzes,
        accuracy: Number(item.accuracy.toFixed(1)),
        streak: 0,
      };
    })
  );
};

// Get leaderboard overview
export const getLeaderboardOverviewService = async () => {
  const [totalStudents, quizStats] = await Promise.all([
    Auth.countDocuments({
      role: "USER",
      isActive: true,
    }),

    QuizAttempt.aggregate([
      {
        $group: {
          _id: null,
          totalQuizzes: { $sum: 1 },
          totalPoints: { $sum: "$score" },
        },
      },
    ]),
  ]);

  return {
    totalStudents,
    quizzesAttempted: quizStats[0]?.totalQuizzes || 0,
    totalPoints: quizStats[0]?.totalPoints || 0,
  };
};

// Get top three students
export const getTopThreeService = async (query: LeaderboardQuery) => {
  const rankings = await getLeaderboardData(query);
  return rankings.slice(0, 3);
};

// Get paginated leaderboard
export const getLeaderboardService = async (
  query: LeaderboardQuery
) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));

  let rankings = await getLeaderboardData(query);

  if (query.search?.trim()) {
    const search = query.search.trim().toLowerCase();

    rankings = rankings.filter(
      (item) =>
        item.username.toLowerCase().includes(search) ||
        item.email.toLowerCase().includes(search)
    );
  }

  const totalStudents = rankings.length;
  const skip = (page - 1) * limit;

  return {
    rankings: rankings.slice(skip, skip + limit),
    pagination: {
      totalStudents,
      currentPage: page,
      totalPages: Math.ceil(totalStudents / limit),
      limit,
    },
  };
};

// Get logged-in user's rank
export const getMyRankService = async (
  userId: string,
  query: LeaderboardQuery
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID.");
  }

  const rankings = await getLeaderboardData(query);

  const myRank = rankings.find(
    (item) => item.userId.toString() === userId
  );

  if (!myRank) {
    return null;
  }

  return myRank;
};
