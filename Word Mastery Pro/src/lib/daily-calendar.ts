import type { DailyDifficulty, Word } from "./types";
import { getDailyBatchForDay } from "./word-bank";

export function todayDateStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export function bankDayIndex(bankStartDate: string | null, today = todayDateStr()): number {
  if (!bankStartDate) return 0;
  const start = new Date(bankStartDate + "T00:00:00").getTime();
  const now = new Date(today + "T00:00:00").getTime();
  return Math.max(0, Math.round((now - start) / 86400000));
}

export function dayIndexToDate(bankStartDate: string, dayIdx: number): string {
  const d = new Date(bankStartDate + "T00:00:00");
  d.setDate(d.getDate() + dayIdx);
  return d.toISOString().slice(0, 10);
}

export function dateToDayIndex(bankStartDate: string, date: string): number {
  const start = new Date(bankStartDate + "T00:00:00").getTime();
  const target = new Date(date + "T00:00:00").getTime();
  return Math.max(0, Math.round((target - start) / 86400000));
}

export function isDateUnlocked(bankStartDate: string | null, date: string, today = todayDateStr()): boolean {
  if (!bankStartDate) return date <= today;
  return date >= bankStartDate && date <= today;
}

export function isFutureDate(date: string, today = todayDateStr()): boolean {
  return date > today;
}

export function formatDailyDate(date: string): string {
  return new Date(date + "T12:00:00").toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDailyDateShort(date: string): string {
  return new Date(date + "T12:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function isDailyWordComplete(word: Word | undefined): boolean {
  return !!word?.history.some((h) => h.correct);
}

export function getBatchCompletion(batch: string[], words: Word[]) {
  let done = 0;
  const incomplete: string[] = [];
  for (const raw of batch) {
    const id = `bank-${raw.toLowerCase()}`;
    const w = words.find((x) => x.id === id);
    if (isDailyWordComplete(w)) done++;
    else incomplete.push(raw);
  }
  return { done, total: batch.length, incomplete };
}

export type LeftoverDay = {
  date: string;
  dayIdx: number;
  done: number;
  remaining: number;
};

export function getLeftoverDays(
  bankStartDate: string | null,
  todayIdx: number,
  difficulty: DailyDifficulty,
  words: Word[],
  bankStart = bankStartDate ?? todayDateStr(),
): LeftoverDay[] {
  if (!bankStartDate || todayIdx <= 0) return [];

  const leftovers: LeftoverDay[] = [];
  for (let i = 0; i < todayIdx; i++) {
    const batch = getDailyBatchForDay(i, difficulty);
    const { done, total } = getBatchCompletion(batch, words);
    if (done < total) {
      leftovers.push({
        date: dayIndexToDate(bankStart, i),
        dayIdx: i,
        done,
        remaining: total - done,
      });
    }
  }
  return leftovers.reverse();
}

export function resolveViewDate(
  bankStartDate: string | null,
  requestedDate: string | undefined,
  today = todayDateStr(),
): string {
  const bankStart = bankStartDate ?? today;
  const fallback = today;
  if (!requestedDate || !isDateUnlocked(bankStartDate, requestedDate, today)) return fallback;
  if (requestedDate < bankStart) return bankStart;
  return requestedDate;
}
