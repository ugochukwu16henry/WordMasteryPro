import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import type { AppState, Deck, Word, Progress, ChallengeDay, DailyDifficulty } from "./types";
import { SEED_DECKS, SEED_WORDS } from "./seed";
import { createSnapshot, downloadSnapshot, isNewerSnapshot, parseSnapshot, type ProgressSnapshot } from "./progress-json";
import {
  createGithubGist,
  getGithubToken,
  loadSnapshotFromGist,
  saveSnapshotToGist,
  setGithubToken,
} from "./github-sync";
import { loadProgressFromRepo, saveProgressToRepo } from "./github-sync.server";

const STORAGE_KEY = "spell-master-v1";
const SYNC_DEBOUNCE_MS = 2500;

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
    settings: {
      dailyGoal: 10,
      voiceOn: true,
      dailyDifficulty: "simple",
      autoSyncGithub: false,
      githubGistId: null,
    },
  };
}

function normalizeState(parsed: AppState): AppState {
  const init = initialState();
  parsed.progress = { ...init.progress, ...parsed.progress };
  parsed.settings = {
    ...init.settings,
    ...parsed.settings,
    autoSyncGithub: parsed.settings.autoSyncGithub ?? false,
    githubGistId: parsed.settings.githubGistId ?? null,
  };
  const deckIds = new Set(parsed.decks.map((d) => d.id));
  for (const d of init.decks) if (!deckIds.has(d.id)) parsed.decks.push(d);
  const wordIds = new Set(parsed.words.map((w) => w.id));
  for (const w of init.words) if (!wordIds.has(w.id)) parsed.words.push(w);
  return parsed;
}

function load(): AppState {
  if (typeof window === "undefined") return initialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState();
    return normalizeState(JSON.parse(raw) as AppState);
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
  lastSyncedAt: string | null;
  syncStatus: "idle" | "syncing" | "error";
  syncError: string | null;
  addWord: (input: { word: string; meaning: string; chunks: string[]; sentence: string; deckId?: string; id?: string }) => Word;
  updateWord: (id: string, patch: Partial<Pick<Word, "meaning" | "chunks" | "sentence" | "deckId">>) => void;
  deleteWord: (id: string) => void;
  recordAttempt: (wordId: string, correct: boolean) => void;
  markChallengeTask: (key: keyof Omit<ChallengeDay, "date">) => void;
  startChallenge: () => void;
  ensureBankStarted: () => void;
  setDailyDifficulty: (difficulty: DailyDifficulty) => void;
  setAutoSyncGithub: (enabled: boolean) => void;
  setGithubGistId: (gistId: string | null) => void;
  exportProgressFile: () => void;
  importProgressFile: (file: File) => Promise<void>;
  saveGithubToken: (token: string | null) => void;
  createGithubBackup: () => Promise<string>;
  syncToGithub: () => Promise<void>;
  loadFromGithub: () => Promise<void>;
  recordTest: (score: number, total: number) => void;
  resetAll: () => void;
};

const StoreContext = createContext<StoreApi | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(() => initialState());
  const [hydrated, setHydrated] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "error">("idle");
  const [syncError, setSyncError] = useState<string | null>(null);
  const syncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadRepoProgress = useServerFn(loadProgressFromRepo);
  const saveRepoProgress = useServerFn(saveProgressToRepo);

  const applySnapshot = useCallback((snapshot: ProgressSnapshot) => {
    setState(normalizeState(snapshot.state));
    setLastSyncedAt(snapshot.savedAt);
  }, []);

  const syncSnapshot = useCallback(async (snapshot: ProgressSnapshot) => {
    setSyncStatus("syncing");
    setSyncError(null);
    try {
      const token = getGithubToken();
      const gistId = state.settings.githubGistId;
      if (token && gistId) {
        await saveSnapshotToGist(token, gistId, snapshot);
      }
      const repoResult = await saveRepoProgress({ data: snapshot });
      if (!token && !gistId && repoResult.enabled === false) {
        throw new Error("GitHub sync is not configured.");
      }
      setLastSyncedAt(snapshot.savedAt);
      setSyncStatus("idle");
    } catch (error) {
      setSyncStatus("error");
      setSyncError(error instanceof Error ? error.message : "GitHub sync failed.");
      throw error;
    }
  }, [saveRepoProgress, state.settings.githubGistId]);

  // hydrate from localStorage, then merge newer GitHub copy if available
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const local = load();
      if (!cancelled) setState(local);

      let best: ProgressSnapshot | null = createSnapshot(local);
      try {
        const repo = await loadRepoProgress();
        if (repo.enabled && repo.snapshot && isNewerSnapshot(repo.snapshot, best)) {
          best = repo.snapshot;
        }
      } catch {
        /* repo sync optional */
      }

      const token = getGithubToken();
      const gistId = local.settings.githubGistId;
      if (token && gistId) {
        try {
          const gistSnapshot = await loadSnapshotFromGist(token, gistId);
          if (gistSnapshot && isNewerSnapshot(gistSnapshot, best)) best = gistSnapshot;
        } catch {
          /* gist sync optional on boot */
        }
      }

      if (!cancelled && best && isNewerSnapshot(best, createSnapshot(local))) {
        setState(normalizeState(best.state));
        setLastSyncedAt(best.savedAt);
        save(normalizeState(best.state));
      }

      if (!cancelled) setHydrated(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [loadRepoProgress]);

  useEffect(() => {
    if (!hydrated) return;
    save(state);
  }, [hydrated, state]);

  useEffect(() => {
    if (!hydrated || !state.settings.autoSyncGithub) return;
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(() => {
      void syncSnapshot(createSnapshot(state)).catch(() => undefined);
    }, SYNC_DEBOUNCE_MS);
    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
  }, [hydrated, state, state.settings.autoSyncGithub, syncSnapshot]);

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
    lastSyncedAt,
    syncStatus,
    syncError,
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
    setAutoSyncGithub(enabled) {
      setState((s) => ({ ...s, settings: { ...s.settings, autoSyncGithub: enabled } }));
    },
    setGithubGistId(gistId) {
      setState((s) => ({ ...s, settings: { ...s.settings, githubGistId: gistId } }));
    },
    exportProgressFile() {
      downloadSnapshot(createSnapshot(state));
    },
    async importProgressFile(file) {
      const text = await file.text();
      const snapshot = parseSnapshot(text);
      applySnapshot(snapshot);
      save(normalizeState(snapshot.state));
    },
    saveGithubToken(token) {
      setGithubToken(token);
    },
    async createGithubBackup() {
      const token = getGithubToken();
      if (!token) throw new Error("Add a GitHub token first.");
      const snapshot = createSnapshot(state);
      const gistId = await createGithubGist(token, snapshot);
      setState((s) => ({ ...s, settings: { ...s.settings, githubGistId: gistId, autoSyncGithub: true } }));
      setLastSyncedAt(snapshot.savedAt);
      return gistId;
    },
    async syncToGithub() {
      await syncSnapshot(createSnapshot(state));
    },
    async loadFromGithub() {
      const token = getGithubToken();
      const gistId = state.settings.githubGistId;
      if (!token || !gistId) throw new Error("Connect GitHub backup first.");
      const snapshot = await loadSnapshotFromGist(token, gistId);
      if (!snapshot) throw new Error("No progress file found in the GitHub gist.");
      applySnapshot(snapshot);
      save(normalizeState(snapshot.state));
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
  }), [applySnapshot, lastSyncedAt, state, syncError, syncSnapshot, syncStatus, touchActivity, updateProgress]);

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
