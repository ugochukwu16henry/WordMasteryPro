import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { BANK_WORD_ID, bankDayIndex, todayDateStr, useStore } from "@/lib/store";
import {
  dateToDayIndex,
  dayIndexToDate,
  formatDailyDate,
  formatDailyDateShort,
  getBatchCompletion,
  getLeftoverDays,
  isDailyWordComplete,
  resolveViewDate,
} from "@/lib/daily-calendar";
import { getDailyBatchForDay, getTotalDaysForDifficulty, getWordBankByDifficulty } from "@/lib/word-bank";
import type { DailyDifficulty } from "@/lib/types";
import { enrichWord } from "@/lib/word.functions";
import { buildFallbackWordData } from "@/lib/word-fallback";
import { ArrowLeft, ArrowRight, Check, BookOpen, Lock, Sparkles } from "lucide-react";

const DIFFICULTIES: { key: DailyDifficulty; label: string; help: string }[] = [
  { key: "simple", label: "Simple", help: "1-6 letters" },
  { key: "hard", label: "Hard", help: "7-12 letters" },
  { key: "pro-hard", label: "Pro Hard", help: "12+ letters" },
];

export const Route = createFileRoute("/daily")({
  validateSearch: (s: Record<string, unknown>) => ({
    date: typeof s.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s.date) ? s.date : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Today's 10 Words — Spell Master" },
      { name: "description", content: "Your daily batch of 10 words from the 20,000-word bank." },
    ],
  }),
  component: DailyPage,
});

function DailyPage() {
  const { state, addWord, updateWord, ensureBankStarted, setDailyDifficulty } = useStore();
  const navigate = useNavigate();
  const search = Route.useSearch();
  const enrich = useServerFn(enrichWord);

  useEffect(() => {
    ensureBankStarted();
  }, [ensureBankStarted]);

  const difficulty = state.settings.dailyDifficulty;
  const today = todayDateStr();
  const bankStart = state.progress.bankStartDate ?? today;
  const todayIdx = bankDayIndex(state.progress.bankStartDate, today);
  const totalDays = useMemo(() => getTotalDaysForDifficulty(difficulty), [difficulty]);
  const viewDate = resolveViewDate(state.progress.bankStartDate, search.date, today);
  const dayIdx = Math.min(totalDays - 1, dateToDayIndex(bankStart, viewDate));
  const isToday = viewDate === today;
  const isPast = viewDate < today;

  const batch = useMemo(() => getDailyBatchForDay(dayIdx, difficulty), [dayIdx, difficulty]);
  const batchProgress = useMemo(
    () => getBatchCompletion(batch, state.words),
    [batch, state.words],
  );
  const leftovers = useMemo(
    () => getLeftoverDays(state.progress.bankStartDate, todayIdx, difficulty, state.words, bankStart),
    [bankStart, difficulty, state.progress.bankStartDate, state.words, todayIdx],
  );

  const tomorrowDate =
    todayIdx + 1 < totalDays ? dayIndexToDate(bankStart, todayIdx + 1) : null;

  const [loadingWord, setLoadingWord] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function start(raw: string) {
    const id = BANK_WORD_ID(raw);
    const existing = state.words.find((w) => w.id === id);
    if (existing) {
      const needsEnrichment = !existing.meaning.trim() || existing.chunks.length === 0 ||
        (existing.chunks.length === 1 && existing.chunks[0]?.toLowerCase() === existing.word.toLowerCase());
      if (needsEnrichment) {
        setError(null);
        setLoadingWord(raw);
        try {
          const res = await enrich({ data: { word: raw } });
          updateWord(id, { meaning: res.meaning, chunks: res.chunks, sentence: res.sentence, deckId: "daily-bank" });
        } catch (e: unknown) {
          const fallback = buildFallbackWordData(raw);
          updateWord(id, { meaning: fallback.meaning, chunks: fallback.chunks, sentence: fallback.sentence, deckId: "daily-bank" });
          const msg = e instanceof Error ? e.message : String(e);
          setError(
            msg.includes("429") ? "Dictionary rate-limited — opened word without enrichment." :
            "Dictionary unavailable — opened word without enrichment.",
          );
        } finally {
          setLoadingWord(null);
        }
      }
      navigate({ to: "/word/$wordId", params: { wordId: id }, search: { date: viewDate } });
      return;
    }
    setError(null);
    setLoadingWord(raw);
    const fallback = buildFallbackWordData(raw);
    let meaning = fallback.meaning;
    let chunks: string[] = fallback.chunks;
    let sentence = fallback.sentence;
    try {
      const res = await enrich({ data: { word: raw } });
      meaning = res.meaning;
      chunks = res.chunks;
      sentence = res.sentence;
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(
        msg.includes("429") ? "Dictionary rate-limited — added the word without enrichment." :
        "Dictionary unavailable — added the word without enrichment.",
      );
    }
    addWord({
      id, word: raw, meaning, chunks, sentence, deckId: "daily-bank",
    });
    setLoadingWord(null);
    navigate({ to: "/word/$wordId", params: { wordId: id }, search: { date: viewDate } });
  }

  function goDate(date: string) {
    navigate({ to: "/daily", search: { date } });
  }

  const prevDate = dayIdx > 0 ? dayIndexToDate(bankStart, dayIdx - 1) : null;
  const nextDate = dayIdx < todayIdx ? dayIndexToDate(bankStart, dayIdx + 1) : null;

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Daily Bank · calendar days</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold">
            {isToday ? "Today" : isPast ? "Catch up" : formatDailyDateShort(viewDate)}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">{formatDailyDate(viewDate)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Day {dayIdx + 1} · {batchProgress.done}/{batchProgress.total} completed · 10 words per day
          </p>
        </div>
        <Link
          to="/learned"
          className="hidden sm:inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-sm hover:border-foreground/30"
        >
          <BookOpen className="h-4 w-4" /> Learned
        </Link>
      </div>

      {isPast && (
        <p className="mt-4 rounded-xl bg-streak/10 px-3 py-2 text-sm text-streak-foreground">
          Leftover from an earlier day — finish these {batchProgress.remaining} word{batchProgress.remaining === 1 ? "" : "s"} when you can.
        </p>
      )}

      {leftovers.length > 0 && isToday && (
        <section className="mt-4 rounded-2xl border border-streak/30 bg-streak/5 p-4">
          <h2 className="text-sm font-semibold">Leftover days</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Past days you have not finished yet. They stay open until you complete them.
          </p>
          <ul className="mt-3 grid gap-2">
            {leftovers.map((d) => (
              <li key={d.date}>
                <button
                  type="button"
                  onClick={() => goDate(d.date)}
                  className="flex w-full items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-left text-sm hover:border-foreground/30"
                >
                  <span>{formatDailyDateShort(d.date)}</span>
                  <span className="text-muted-foreground">{d.remaining} word{d.remaining === 1 ? "" : "s"} left</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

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

      <div className="mt-4 flex items-center justify-between">
        <button
          onClick={() => prevDate && goDate(prevDate)}
          disabled={!prevDate}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-sm disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" /> Prev day
        </button>
        {!isToday && (
          <button
            onClick={() => goDate(today)}
            className="rounded-full bg-secondary px-3 py-1.5 text-xs"
          >
            Back to today
          </button>
        )}
        <button
          onClick={() => nextDate && goDate(nextDate)}
          disabled={!nextDate}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-sm disabled:opacity-40"
        >
          Next day <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
      )}

      <ul className="mt-6 grid gap-3">
        {batch.map((raw) => {
          const id = BANK_WORD_ID(raw);
          const w = state.words.find((x) => x.id === id);
          const complete = isDailyWordComplete(w);
          const status =
            !w ? "new" :
            complete ? (w.box >= 4 ? "mastered" : "learning") : "started";
          const isLoading = loadingWord === raw;
          return (
            <li
              key={raw}
              className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3"
            >
              <div className="min-w-0">
                <div className="font-serif text-xl">{raw}</div>
                <div className="text-xs text-muted-foreground">
                  {status === "new" && "Not started"}
                  {status === "started" && "Started — keep going"}
                  {status === "learning" && w && `Learning · box ${w.box}/5`}
                  {status === "mastered" && w && `Mastered · box ${w.box}/5`}
                </div>
              </div>
              <button
                onClick={() => start(raw)}
                disabled={isLoading}
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  status === "mastered"
                    ? "bg-success/15 text-success"
                    : "bg-foreground text-background hover:opacity-90"
                } disabled:opacity-50`}
              >
                {status === "mastered" ? <Check className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                {isLoading ? "Preparing…" : status === "new" ? "Start" : status === "mastered" ? "Review" : "Continue"}
              </button>
            </li>
          );
        })}
      </ul>

      {isToday && tomorrowDate && (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-secondary/30 p-5">
          <div className="flex items-center gap-2 text-muted-foreground">
            <Lock className="h-4 w-4 shrink-0" />
            <div>
              <p className="text-sm font-medium">Tomorrow&apos;s 10 words are locked</p>
              <p className="text-xs">Unlocks on {formatDailyDate(tomorrowDate)} when your laptop date reaches that day.</p>
            </div>
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Bank progress: {Math.round(((dayIdx + 1) / totalDays) * 100)}% ·{" "}
        {Math.min((dayIdx + 1) * 10, getWordBankByDifficulty(difficulty).length).toLocaleString()} of{" "}
        {getWordBankByDifficulty(difficulty).length.toLocaleString()} words in this level
      </p>
    </AppShell>
  );
}
