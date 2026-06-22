import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { AppShell } from "@/components/AppShell";
import { BANK_WORD_ID, bankDayIndex, getDueWords, todayDateStr, useStore } from "@/lib/store";
import { getDailyBatchForDay } from "@/lib/word-bank";
import {
  getBatchCompletion,
  getLeftoverDays,
  isDailyWordComplete,
} from "@/lib/daily-calendar";
import type { DailyDifficulty, Word } from "@/lib/types";
import { buildFallbackWordData } from "@/lib/word-fallback";
import { ArrowRight } from "lucide-react";

const DIFFICULTIES: { key: DailyDifficulty; label: string; help: string }[] = [
  { key: "simple", label: "Simple", help: "1-6 letters" },
  { key: "hard", label: "Hard", help: "7-12 letters" },
  { key: "pro-hard", label: "Pro Hard", help: "12+ letters" },
];

export const Route = createFileRoute("/learn")({
  head: () => ({
    meta: [
      { title: "Today's Session — Spell Master" },
      { name: "description", content: "Review due words and learn new ones." },
    ],
  }),
  component: LearnPage,
});

function wordsFromBatch(batch: string[], allWords: Word[], limit?: number): Word[] {
  const items: Word[] = [];
  for (const raw of batch) {
    const w = allWords.find((x) => x.id === BANK_WORD_ID(raw));
    if (!w || isDailyWordComplete(w)) continue;
    items.push(w);
    if (limit && items.length >= limit) break;
  }
  return items;
}

function LearnPage() {
  const { state, addWord, ensureBankStarted, setDailyDifficulty } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    ensureBankStarted();
  }, [ensureBankStarted]);

  const difficulty = state.settings.dailyDifficulty;
  const today = todayDateStr();
  const bankStart = state.progress.bankStartDate ?? today;
  const todayIdx = bankDayIndex(state.progress.bankStartDate, today);
  const todayBatch = useMemo(() => getDailyBatchForDay(todayIdx, difficulty), [todayIdx, difficulty]);
  const leftovers = useMemo(
    () => getLeftoverDays(state.progress.bankStartDate, todayIdx, difficulty, state.words, bankStart),
    [bankStart, difficulty, state.progress.bankStartDate, state.words, todayIdx],
  );

  useEffect(() => {
    const batches = [
      ...leftovers.flatMap((d) => getDailyBatchForDay(d.dayIdx, difficulty)),
      ...todayBatch,
    ];
    for (const raw of batches) {
      const id = BANK_WORD_ID(raw);
      if (state.words.some((w) => w.id === id)) continue;
      const fallback = buildFallbackWordData(raw);
      addWord({
        id,
        word: raw,
        meaning: fallback.meaning,
        chunks: fallback.chunks,
        sentence: fallback.sentence,
        deckId: "daily-bank",
      });
    }
  }, [addWord, difficulty, leftovers, state.words, todayBatch]);

  const due = getDueWords(state.words);

  const leftoverWords = useMemo(() => {
    const words: Word[] = [];
    for (const day of [...leftovers].reverse()) {
      const batch = getDailyBatchForDay(day.dayIdx, difficulty);
      words.push(...wordsFromBatch(batch, state.words));
    }
    return words;
  }, [difficulty, leftovers, state.words]);

  const todayIncomplete = useMemo(
    () => wordsFromBatch(todayBatch, state.words, state.settings.dailyGoal),
    [state.settings.dailyGoal, state.words, todayBatch],
  );

  const todayProgress = useMemo(
    () => getBatchCompletion(todayBatch, state.words),
    [state.words, todayBatch],
  );

  const queue = useMemo(() => {
    const seen = new Set<string>();
    const merged: Word[] = [];
    for (const w of [...leftoverWords, ...todayIncomplete, ...due]) {
      if (seen.has(w.id)) continue;
      seen.add(w.id);
      merged.push(w);
    }
    return merged;
  }, [due, leftoverWords, todayIncomplete]);

  const firstWord = queue[0];
  const firstDate = firstWord
    ? leftoverWords.some((w) => w.id === firstWord.id)
      ? leftovers.find((d) => {
          const batch = getDailyBatchForDay(d.dayIdx, difficulty);
          return batch.some((raw) => BANK_WORD_ID(raw) === firstWord.id);
        })?.date ?? today
      : today
    : today;

  return (
    <AppShell>
      <h1 className="font-serif text-3xl font-semibold">Today&apos;s session</h1>
      <p className="text-muted-foreground">
        {leftoverWords.length > 0 && `${leftoverWords.length} leftover · `}
        {todayProgress.done}/{todayProgress.total} today · {due.length} review{due.length === 1 ? "" : "s"}
      </p>

      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        {DIFFICULTIES.map((d) => (
          <button
            key={d.key}
            onClick={() => setDailyDifficulty(d.key)}
            className={`rounded-2xl border px-3 py-2 text-left transition ${
              difficulty === d.key
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-background hover:border-foreground/40"
            }`}
          >
            <div className="text-sm font-semibold">{d.label}</div>
            <div className={`text-xs ${difficulty === d.key ? "text-background/80" : "text-muted-foreground"}`}>{d.help}</div>
          </button>
        ))}
      </div>

      {queue.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="text-muted-foreground">All caught up for today. Tomorrow&apos;s words unlock when the date changes.</p>
          <Link to="/daily" className="mt-3 inline-block rounded-full bg-foreground px-4 py-2 text-sm text-background">
            View today&apos;s list
          </Link>
        </div>
      ) : (
        <>
          <button
            onClick={() =>
              navigate({
                to: "/word/$wordId",
                params: { wordId: firstWord!.id },
                search: { date: firstDate },
              })
            }
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-3 text-base font-medium text-background hover:opacity-90"
          >
            Begin with &quot;{firstWord!.word}&quot; <ArrowRight className="h-4 w-4" />
          </button>

          <ul className="mt-6 divide-y divide-border rounded-2xl border border-border bg-card">
            {queue.slice(0, 20).map((w) => {
              const isLeftover = leftoverWords.some((x) => x.id === w.id);
              return (
                <li key={w.id}>
                  <Link
                    to="/word/$wordId"
                    params={{ wordId: w.id }}
                    search={{
                      date: isLeftover
                        ? leftovers.find((d) => {
                            const batch = getDailyBatchForDay(d.dayIdx, difficulty);
                            return batch.some((raw) => BANK_WORD_ID(raw) === w.id);
                          })?.date ?? today
                        : today,
                    }}
                    className="flex items-center justify-between p-4 hover:bg-secondary/50"
                  >
                    <span className="font-serif text-lg">{w.word}</span>
                    <span className="text-xs text-muted-foreground">
                      {isLeftover ? "Leftover" : w.history.length === 0 ? "Today" : `Box ${w.box}`}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </AppShell>
  );
}
