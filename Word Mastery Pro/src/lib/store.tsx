import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { AppState, Deck, Word, Progress, ChallengeDay, DailyDifficulty } from "./types";
import { SEED_DECKS, SEED_WORDS } from "./seed";

const STORAGE_KEY = "spell-master-v1";

const INTERVALS = [0, 1, 3, 7, 14, 30]; // days for box 1..5 (index 0 unused)

function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function isoNow(): string {
  return new Date().toISOString();
}

function daysFromNow(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function initialState(): AppState {
  return {
    decks: SEED_DECKS,
    words: SEED_WORDS,
    progress: {
      streak: 0,
      lastActiveDate: null,
      challengeStartDate: null,
      bankStartDate: null,
      challenge: [],
      weeklyTests: [],
    },
    settings: { dailyGoal: 10, voiceOn: true, dailyDifficulty: "simple" },
  };
}

function load(): AppState {
  if (typeof window === "undefined") return initialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    const parsed = JSON.parse(raw) as AppState;
    const init = initialState();
    // backfill missing progress fields on older saves
    parsed.progress = { ...init.progress, ...parsed.progress };
    parsed.settings = { ...init.settings, ...parsed.settings };
    const deckIds = new Set(parsed.decks.map((d) => d.id));
    for (const d of init.decks) if (!deckIds.has(d.id)) parsed.decks.push(d);
    const wordIds = new Set(parsed.words.map((w) => w.id));
    for (const w of init.words) if (!wordIds.has(w.id)) parsed.words.push(w);
    return parsed;
  } catch {
    return initialState();
  }
}

function save(state: AppState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

type StoreApi = {
  state: AppState;
  addWord: (input: { word: string; meaning: string; chunks: string[]; sentence: string; deckId?: string; id?: string }) => Word;
  updateWord: (id: string, patch: Partial<Pick<Word, "meaning" | "chunks" | "sentence" | "deckId">>) => void;
  deleteWord: (id: string) => void;
  recordAttempt: (wordId: string, correct: boolean) => void;
  markChallengeTask: (key: keyof Omit<ChallengeDay, "date">) => void;
  startChallenge: () => void;
  ensureBankStarted: () => void;
  setDailyDifficulty: (difficulty: DailyDifficulty) => void;
  recordTest: (score: number, total: number) => void;
  resetAll: () => void;
};

const StoreContext = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => initialState());

  // hydrate from localStorage after mount (avoid SSR mismatch)
  useEffect(() => {
    setState(load());
  }, []);

  useEffect(() => {
    save(state);
  }, [state]);

  const updateProgress = useCallback((mutator: (p: Progress) => Progress) => {
    setState((s) => {
      const nextProgress = mutator(s.progress);
      if (nextProgress === s.progress) return s;
      return { ...s, progress: nextProgress };
    });
  }, []);

  const touchActivity = useCallback(() => {
    updateProgress((p) => {
      const today = todayDateStr();
      if (p.lastActiveDate === today) return p;
      let streak = p.streak;
      if (p.lastActiveDate) {
        const last = new Date(p.lastActiveDate);
        const diff = Math.round((new Date(today).getTime() - last.getTime()) / 86400000);
        streak = diff === 1 ? streak + 1 : 1;
      } else {
        streak = 1;
      }
      return { ...p, streak, lastActiveDate: today };
    });
  }, [updateProgress]);

  const api: StoreApi = useMemo(() => ({
    state,
    addWord({ word, meaning, chunks, sentence, deckId = "my-words", id }) {
      const wordId = id ?? `${deckId}-${word.toLowerCase()}-${Date.now()}`;
      const existing = state.words.find((w) => w.id === wordId);
      if (existing) return existing;
      const newWord: Word = {
        id: wordId, word, meaning, chunks, sentence, deckId,
        box: 1,
        nextReviewAt: isoNow(),
        createdAt: isoNow(),
        history: [],
      };
      setState((s) => (s.words.some((w) => w.id === wordId) ? s : { ...s, words: [...s.words, newWord] }));
      return newWord;
    },
    updateWord(id, patch) {
      setState((s) => ({ ...s, words: s.words.map((w) => (w.id === id ? { ...w, ...patch } : w)) }));
    },
    deleteWord(id) {
      setState((s) => ({ ...s, words: s.words.filter((w) => w.id !== id) }));
    },
    recordAttempt(wordId, correct) {
      setState((s) => ({
        ...s,
        words: s.words.map((w) => {
          if (w.id !== wordId) return w;
          const nextBox = correct ? Math.min(5, w.box + 1) : 1;
          const interval = INTERVALS[nextBox] ?? 1;
          return {
            ...w,
            box: nextBox,
            nextReviewAt: daysFromNow(interval),
            history: [...w.history, { at: isoNow(), correct }].slice(-50),
          };
        }),
      }));
      touchActivity();
    },
    markChallengeTask(key) {
      updateProgress((p) => {
        const date = todayDateStr();
        const existingIdx = p.challenge.findIndex((c) => c.date === date);
        const base: ChallengeDay = existingIdx >= 0
          ? p.challenge[existingIdx]!
          : { date, newWords: false, readMinutes: false, writeFive: false, sentence: false, bedtimeTest: false };
        const updated: ChallengeDay = { ...base, [key]: true };
        const challenge = existingIdx >= 0
          ? p.challenge.map((c, i) => (i === existingIdx ? updated : c))
          : [...p.challenge, updated];
        return { ...p, challenge };
      });
      touchActivity();
    },
    startChallenge() {
      updateProgress((p) => ({ ...p, challengeStartDate: todayDateStr() }));
    },
    ensureBankStarted() {
      updateProgress((p) => (p.bankStartDate ? p : { ...p, bankStartDate: todayDateStr() }));
    },
    setDailyDifficulty(difficulty) {
      setState((s) => ({ ...s, settings: { ...s.settings, dailyDifficulty: difficulty } }));
    },
    recordTest(score, total) {
      updateProgress((p) => ({
        ...p,
        weeklyTests: [...p.weeklyTests, { date: todayDateStr(), score, total }].slice(-26),
      }));
      touchActivity();
    },
    resetAll() {
      setState(initialState());
    },
  }), [state, touchActivity, updateProgress]);

  return <StoreContext.Provider value={api}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreApi {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}

export function getDueWords(words: Word[]): Word[] {
  const now = Date.now();
  return words.filter((w) => new Date(w.nextReviewAt).getTime() <= now);
}

export function bankDayIndex(bankStartDate: string | null): number {
  if (!bankStartDate) return 0;
  const start = new Date(bankStartDate + "T00:00:00").getTime();
  const today = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00").getTime();
  return Math.max(0, Math.round((today - start) / 86400000));
}

export const BANK_WORD_ID = (w: string) => `bank-${w.toLowerCase()}`;


export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.9;
    u.pitch = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(u);
  } catch {
    /* noop */
  }
}
