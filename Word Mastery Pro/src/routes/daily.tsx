import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { BANK_WORD_ID, bankDayIndex, useStore } from "@/lib/store";
import { WORDS_PER_DAY, getDailyBatchForDay, getTotalDaysForDifficulty, getWordBankByDifficulty } from "@/lib/word-bank";
import type { DailyDifficulty } from "@/lib/types";
import { enrichWord } from "@/lib/word.functions";
import { buildFallbackWordData } from "@/lib/word-fallback";
import { ArrowLeft, ArrowRight, Sparkles, Check, BookOpen } from "lucide-react";

const DIFFICULTIES: { key: DailyDifficulty; label: string; help: string }[] = [
  { key: "simple", label: "Simple", help: "1-6 letters" },
  { key: "hard", label: "Hard", help: "7-12 letters" },
  { key: "pro-hard", label: "Pro Hard", help: "12+ letters" },
];

export const Route = createFileRoute("/daily")({
  validateSearch: (s: Record<string, unknown>) => ({
    day: typeof s.day === "number" ? s.day : Number(s.day) || undefined,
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
  const bankForDifficulty = useMemo(() => getWordBankByDifficulty(difficulty), [difficulty]);
  const todayIdx = bankDayIndex(state.progress.bankStartDate);
  const totalDays = useMemo(() => getTotalDaysForDifficulty(difficulty), [difficulty]);
  const dayIdx = Math.min(totalDays - 1, Math.max(0, search.day != null ? search.day - 1 : todayIdx));
  const dayNumber = dayIdx + 1;

  const batch = useMemo(
    () => getDailyBatchForDay(dayIdx, difficulty),
    [dayIdx, difficulty],
  );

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
      navigate({ to: "/word/$wordId", params: { wordId: id }, search: { day: dayNumber } });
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
    navigate({ to: "/word/$wordId", params: { wordId: id }, search: { day: dayNumber } });
  }

  function goDay(d: number) {
    navigate({ to: "/daily", search: { day: d } });
  }

  return (
    <AppShell>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Daily Bank · 20,000 words</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold">
            Day {dayNumber} <span className="text-muted-foreground">/ {totalDays}</span>
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            10 words · spaced repetition kicks in after 1, 3, 7, 14 & 30 days.
          </p>
        </div>
        <Link
          to="/learned"
          className="hidden sm:inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-sm hover:border-foreground/30"
        >
          <BookOpen className="h-4 w-4" /> Learned
        </Link>
      </div>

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
          onClick={() => goDay(Math.max(1, dayNumber - 1))}
          disabled={dayNumber <= 1}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-sm disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" /> Prev
        </button>
        <button
          onClick={() => goDay(todayIdx + 1)}
          className="rounded-full bg-secondary px-3 py-1.5 text-xs"
        >
          Go to today (Day {todayIdx + 1})
        </button>
        <button
          onClick={() => goDay(Math.min(totalDays, dayNumber + 1))}
          disabled={dayNumber >= totalDays}
          className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1.5 text-sm disabled:opacity-40"
        >
          Next <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {error && (
        <p className="mt-3 rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
      )}

      <ul className="mt-6 grid gap-3">
        {batch.map((raw) => {
          const id = BANK_WORD_ID(raw);
          const w = state.words.find((x) => x.id === id);
          const status =
            !w ? "new" :
            w.history.some((h) => h.correct) ? (w.box >= 4 ? "mastered" : "learning") : "started";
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

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Bank progress: {Math.round((dayNumber / totalDays) * 100)}% · {Math.min(dayNumber * WORDS_PER_DAY, bankForDifficulty.length).toLocaleString()} of {bankForDifficulty.length.toLocaleString()} words available
      </p>
    </AppShell>
  );
}
