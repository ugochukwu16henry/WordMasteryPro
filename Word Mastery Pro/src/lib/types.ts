export type Deck = {
  id: string;
  name: string;
  description: string;
  emoji: string;
  builtin: boolean;
};

export type WordHistoryEntry = {
  at: string; // ISO
  correct: boolean;
};

export type Word = {
  id: string;
  word: string;
  meaning: string;
  chunks: string[]; // e.g. ["en", "vir", "on", "ment"]
  sentence: string;
  deckId: string;
  box: number; // 1..5 (Leitner)
  nextReviewAt: string; // ISO date
  createdAt: string;
  history: WordHistoryEntry[];
};

export type ChallengeDay = {
  date: string; // YYYY-MM-DD
  newWords: boolean;
  readMinutes: boolean;
  writeFive: boolean;
  sentence: boolean;
  bedtimeTest: boolean;
};

export type Progress = {
  streak: number;
  lastActiveDate: string | null; // YYYY-MM-DD
  challengeStartDate: string | null; // YYYY-MM-DD
  bankStartDate: string | null; // YYYY-MM-DD — day 1 of the 20k word bank
  challenge: ChallengeDay[];
  weeklyTests: { date: string; score: number; total: number }[];
};

export type AppState = {
  decks: Deck[];
  words: Word[];
  progress: Progress;
  settings: {
    dailyGoal: number;
    voiceOn: boolean;
    dailyDifficulty: DailyDifficulty;
    autoSyncGithub: boolean;
    githubGistId: string | null;
  };
};

export type DailyDifficulty = "simple" | "hard" | "pro-hard";
