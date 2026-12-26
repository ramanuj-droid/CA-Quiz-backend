
export type ExamType =
  | "UPSC"
  | "SSC_CGL"
  | "SSC_CHSL"
  | "SSC_MTS"
  | "BANKING"
  | "RAILWAY";

export type QuestionCount = 5 | 10 | 20;

export type Difficulty = "EASY" | "MEDIUM" | "HARD";

export type OptionValue = "A" | "B" | "C" | "D";

export interface GenerateQuizRequest {
  exam: ExamType;
  questionCount: QuestionCount;
}

export interface QuizOption {
  value: OptionValue;
  text: string;
}

export interface GeneratedQuestion {
  question: string;
  options: QuizOption[];
  correctAnswer: OptionValue;
  explanation: string;
  subject: string;
  difficulty: Difficulty;
}

export interface GeneratedQuiz {
  exam: ExamType;
  questionCount: QuestionCount;
  questions: GeneratedQuestion[];
  generatedAt: Date;
  sourcePeriod: {
    from: string;
    to: string;
  };
}

// GNews API response types
export interface GNewsArticle {
  title: string;
  description: string | null;
  content: string | null;
  url: string;
  image: string | null;
  publishedAt: string;
  source: {
    name: string;
    url: string;
  };
}

export interface GNewsResponse {
  totalArticles: number;
  articles: GNewsArticle[];
}

// Quiz submission types
export interface SubmitQuizRequest {
  questions: Array<{
    correctAnswer: OptionValue;
    selectedAnswer: OptionValue | null;
  }>;
}

export interface QuizResult {
  totalQuestions: number;
  attempted: number;
  correct: number;
  wrong: number;
  unanswered: number;
  score: number;
  percentage: number;
}
