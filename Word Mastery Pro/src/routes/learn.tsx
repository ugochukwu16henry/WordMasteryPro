import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import { AppShell } from "@/components/AppShell";
import { BANK_WORD_ID, bankDayIndex, getDueWords, useStore } from "@/lib/store";
import { getDailyBatchForDay } from "@/lib/word-bank";
import type { DailyDifficulty } from "@/lib/types";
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

function LearnPage() {
  const { state, addWord, ensureBankStarted, setDailyDifficulty } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    ensureBankStarted();
  }, [ensureBankStarted]);

  const difficulty = state.settings.dailyDifficulty;
  const todayIdx = bankDayIndex(state.progress.bankStartDate);
  const todayBatch = useMemo(() => getDailyBatchForDay(todayIdx, difficulty), [todayIdx, difficulty]);

  useEffect(() => {
    for (const raw of todayBatch) {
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
  }, [addWord, state.words, todayBatch]);

  const due = getDueWords(state.words);
  const todayBatchIds = useMemo(() => new Set(todayBatch.map((raw) => BANK_WORD_ID(raw))), [todayBatch]);
  const newWords = state.words
    .filter((w) => w.deckId === "daily-bank" && todayBatchIds.has(w.id) && w.history.length === 0)
    .slice(0, state.settings.dailyGoal);
  const queue = [...due, ...newWords.filter((w) => !due.find((d) => d.id === w.id))];

  return (
    <AppShell>
      <h1 className="font-serif text-3xl font-semibold">Today's session</h1>
      <p className="text-muted-foreground">
        {due.length} due review{due.length === 1 ? "" : "s"} · {newWords.length} new word{newWords.length === 1 ? "" : "s"}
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
          <p className="text-muted-foreground">Nothing due. Come back tomorrow or add new words.</p>
          <Link to="/add" className="mt-3 inline-block rounded-full bg-foreground px-4 py-2 text-sm text-background">
            Add a word
          </Link>
        </div>
      ) : (
        <>
          <button
            onClick={() => navigate({ to: "/word/$wordId", params: { wordId: queue[0]!.id }, search: { day: todayIdx + 1 } })}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-3 text-base font-medium text-background hover:opacity-90"
          >
            Begin with "{queue[0]!.word}" <ArrowRight className="h-4 w-4" />
          </button>

          <ul className="mt-6 divide-y divide-border rounded-2xl border border-border bg-card">
            {queue.slice(0, 20).map((w) => (
              <li key={w.id}>
                <Link
                  to="/word/$wordId"
                  params={{ wordId: w.id }}
                  className="flex items-center justify-between p-4 hover:bg-secondary/50"
                >
                  <span className="font-serif text-lg">{w.word}</span>
                  <span className="text-xs text-muted-foreground">
                    {w.history.length === 0 ? "New" : `Box ${w.box}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </AppShell>
  );
}
