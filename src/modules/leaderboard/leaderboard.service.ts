
import mongoose from "mongoose";
import Auth from "../auth/auth.model.js";
import QuizAttempt from "../quizAttempt/quizAttempt.model.js";

type LeaderboardPeriod = "weekly" | "monthly" | "all-time";

type LeaderboardExam =  | "OVERALL"  | "UPSC"  | "SSC"  | "BANKING"  | "RAILWAY"  | "STATE_PSC"  | "DEFENCE"  | "TEACHING";

interface LeaderboardQuery { period?: string; exam?: string; page?: string; limit?: string; search?: string;}

interface RankingRecord {
  _id: mongoose.Types.ObjectId;
  points: number;
  quizzes: number;
  correctAnswers: number;
  totalQuestions: number;
  accuracy: number;
}

const ALLOWED_PERIODS: LeaderboardPeriod[] = [  "weekly",  "monthly",  "all-time",];

const ALLOWED_EXAMS: LeaderboardExam[] = [  "OVERALL",  "UPSC",  "SSC",  "BANKING",  "RAILWAY",  "STATE_PSC",  "DEFENCE",  "TEACHING",];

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

const getValidatedFilters = (query: LeaderboardQuery) => {
  const period = (query.period || "all-time") as LeaderboardPeriod;
  const exam = (query.exam || "OVERALL") as LeaderboardExam;

  if (!ALLOWED_PERIODS.includes(period)) {
    throw new Error("Invalid leaderboard period.");
  }

  if (!ALLOWED_EXAMS.includes(exam)) {
    throw new Error("Invalid exam filter.");
  }

  return { period, exam };
};

// Get consecutive activity streaks in IST.
const getStreakMap = async (
  userIds: mongoose.Types.ObjectId[]
): Promise<Map<string, number>> => {
  if (!userIds.length) return new Map();

  const activity = await QuizAttempt.aggregate([
    {
      $match: {
        user: { $in: userIds },
        status: "COMPLETED",
        completedAt: { $ne: null },
      },
    },
    {
      $group: {
        _id: "$user",
        dates: {
          $addToSet: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$completedAt",
              timezone: "Asia/Kolkata",
            },
          },
        },
      },
    },
  ]);

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const todayDate = new Date(`${today}T00:00:00.000Z`);

  const streakMap = new Map<string, number>();

  for (const item of activity) {
    const dates = new Set<string>(item.dates);

    let currentDate = new Date(todayDate);

    // A streak can continue from yesterday if the user
    // has not completed a quiz today.
    if (!dates.has(today)) {
      currentDate.setUTCDate(currentDate.getUTCDate() - 1);
    }

    let streak = 0;

    while (true) {
      const dateKey = currentDate.toISOString().slice(0, 10);

      if (!dates.has(dateKey)) break;

      streak++;
      currentDate.setUTCDate(currentDate.getUTCDate() - 1);
    }

    streakMap.set(item._id.toString(), streak);
  }

  return streakMap;
};

// Common leaderboard aggregation.
const getLeaderboardData = async (query: LeaderboardQuery = {}) => {
  const { period, exam } = getValidatedFilters(query);

  const match: Record<string, unknown> = {
    status: "COMPLETED",
    user: { $ne: null },
    completedAt: { $ne: null },
  };

  const startDate = getPeriodDate(period);

  if (startDate) {
    match.completedAt = { $gte: startDate };
  }

  if (exam === "SSC") {
    match.exam = {
      $in: ["SSC_CGL", "SSC_CHSL", "SSC_MTS"],
    };
  } else if (exam !== "OVERALL") {
    match.exam = exam;
  }

  const rankings = (await QuizAttempt.aggregate([
    { $match: match },
    {
      $group: {
        _id: "$user",
        points: { $sum: "$score" },
        quizzes: { $sum: 1 },
        correctAnswers: { $sum: "$correctAnswers" },
        totalQuestions: { $sum: "$totalQuestions" },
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
    {
      $sort: {
        points: -1,
        accuracy: -1,
        quizzes: -1,
        _id: 1,
      },
    },
  ])) as RankingRecord[];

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

  // Remove inactive, deleted, or non-user accounts before assigning ranks.
  const validRankings = rankings.filter((item) =>
    userMap.has(item._id.toString())
  );

  if (!validRankings.length) return [];

  const validUserIds = validRankings.map((item) => item._id);
  const streakMap = await getStreakMap(validUserIds);

  return validRankings.map((item, index) => {
    const user = userMap.get(item._id.toString())!;

    const displayExam =
      exam !== "OVERALL"
        ? exam
        : user.examPreference || "OTHER";

    return {
      rank: index + 1,
      userId: item._id,
      username: user.username,
      email: user.email,
      exam: displayExam,
      points: item.points,
      quizzes: item.quizzes,
      accuracy: Number(item.accuracy.toFixed(1)),
      streak: streakMap.get(item._id.toString()) || 0,
    };
  });
};

// Get leaderboard overview.
export const getLeaderboardOverviewService = async () => {
  const [totalStudents, quizStats] = await Promise.all([
    Auth.countDocuments({
      role: "USER",
      isActive: true,
    }),

    QuizAttempt.aggregate([
      {
        $match: {
          status: "COMPLETED",
          user: { $ne: null },
          completedAt: { $ne: null },
        },
      },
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

// Get top three students.
export const getTopThreeService = async (
  query: LeaderboardQuery
) => {
  const rankings = await getLeaderboardData(query);
  return rankings.slice(0, 3);
};

// Get paginated leaderboard.
export const getLeaderboardService = async (
  query: LeaderboardQuery
) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(
    100,
    Math.max(1, Number(query.limit) || 10)
  );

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

// Get logged-in user's rank.
export const getMyRankService = async (
  userId: string,
  query: LeaderboardQuery
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID.");
  }

  const rankings = await getLeaderboardData(query);

  return (
    rankings.find(
      (item) => item.userId.toString() === userId
    ) || null
  );
};
