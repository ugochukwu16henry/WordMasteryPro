import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { flushSync } from "react-dom";
import { AppShell } from "@/components/AppShell";
import { BANK_WORD_ID, speak, useStore } from "@/lib/store";
import { dateToDayIndex, todayDateStr } from "@/lib/daily-calendar";
import { findBankWordById, getDailyBatchForDay, getWordBankByDifficulty } from "@/lib/word-bank";
import { enrichWord } from "@/lib/word.functions";
import { buildFallbackWordData } from "@/lib/word-fallback";
import { ArrowLeft, ArrowRight, Check, Volume2, Eye, EyeOff } from "lucide-react";
import type { Word } from "@/lib/types";

export const Route = createFileRoute("/word/$wordId")({
  validateSearch: (s: Record<string, unknown>) => ({
    date: typeof s.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s.date) ? s.date : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Learn a word — Spell Master" },
      { name: "description", content: "The 7-step learn-a-word flow." },
    ],
  }),
  component: WordPage,
});

const STEPS = ["Listen", "Meaning", "Chunks", "Write 5×", "Cover", "Spell", "Sentence"];

function WordPage() {
  const { wordId } = Route.useParams();
  const search = Route.useSearch();
  const { state, addWord, updateWord, recordAttempt } = useStore();
  const navigate = useNavigate();
  const enrich = useServerFn(enrichWord);

  const storedWord = state.words.find((w) => w.id === wordId);
  const bankRaw = findBankWordById(wordId, state.settings.dailyDifficulty);
  if (!storedWord && !bankRaw) throw notFound();

  const word: Word = storedWord ?? {
    id: wordId,
    word: bankRaw!,
    ...buildFallbackWordData(bankRaw!),
    deckId: "daily-bank",
    box: 1,
    nextReviewAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    history: [],
  };

  const [step, setStep] = useState(0);
  const [writeCount, setWriteCount] = useState(0);
  const [revealed, setRevealed] = useState(true);
  const [attempt, setAttempt] = useState("");
  const [checked, setChecked] = useState<null | boolean>(null);
  const [sentence, setSentence] = useState("");
  const [autoEnrichTried, setAutoEnrichTried] = useState(false);
  const [enrichHint, setEnrichHint] = useState<string | null>(null);

  // auto-play pronunciation on step 0
  useEffect(() => {
    if (step === 0 && state.settings.voiceOn) speak(word!.word);
  }, [step, word!.word, state.settings.voiceOn]);

  useEffect(() => {
    setAutoEnrichTried(false);
    setStep(0);
    setWriteCount(0);
    setRevealed(true);
    setAttempt("");
    setChecked(null);
    setSentence("");
  }, [wordId]);

  useEffect(() => {
    if (storedWord || !bankRaw) return;
    const fallback = buildFallbackWordData(bankRaw);
    addWord({
      id: wordId,
      word: bankRaw,
      meaning: fallback.meaning,
      chunks: fallback.chunks,
      sentence: fallback.sentence,
      deckId: "daily-bank",
    });
  }, [addWord, bankRaw, storedWord, wordId]);

  useEffect(() => {
    const needsEnrichment = !word!.meaning.trim() || word!.chunks.length === 0 ||
      (word!.chunks.length === 1 && word!.chunks[0]?.toLowerCase() === word!.word.toLowerCase());
    if (!needsEnrichment || autoEnrichTried) return;

    setAutoEnrichTried(true);
    (async () => {
      try {
        const res = await enrich({ data: { word: word!.word } });
        updateWord(word!.id, { meaning: res.meaning, chunks: res.chunks, sentence: res.sentence });
        setEnrichHint(null);
      } catch {
        const fallback = buildFallbackWordData(word!.word);
        updateWord(word!.id, { meaning: fallback.meaning, chunks: fallback.chunks, sentence: fallback.sentence });
        setEnrichHint("Dictionary lookup failed — using basic fallback meaning and chunks.");
      }
    })();
  }, [autoEnrichTried, enrich, updateWord, word]);

  const nextWordIn = useMemo(() => {
    const due = state.words.filter((w) => new Date(w.nextReviewAt).getTime() <= Date.now() && w.id !== word!.id);
    return due[0] ?? null;
  }, [state.words, word!.id]);

  const nextDailyWordInBatch = useMemo(() => {
    if (word.deckId !== "daily-bank") return null;

    const makeNext = (nextRaw: string) => {
      const fallback = buildFallbackWordData(nextRaw);
      const nextId = BANK_WORD_ID(nextRaw);
      return state.words.find((w) => w.id === nextId) ?? {
        id: nextId,
        word: nextRaw,
        meaning: fallback.meaning,
        chunks: fallback.chunks,
        sentence: fallback.sentence,
        deckId: "daily-bank",
      };
    };

    const bankStart = state.progress.bankStartDate ?? todayDateStr();
    const dayIdxFromDate = search.date ? dateToDayIndex(bankStart, search.date) : null;

    if (dayIdxFromDate != null) {
      const batch = getDailyBatchForDay(dayIdxFromDate, state.settings.dailyDifficulty);
      const batchIndex = batch.findIndex((raw) => BANK_WORD_ID(raw) === word.id);
      if (batchIndex >= 0 && batchIndex < batch.length - 1) {
        return makeNext(batch[batchIndex + 1]!);
      }
      return null;
    }

    const difficultyBank = getWordBankByDifficulty(state.settings.dailyDifficulty);
    const currentBankIndex = difficultyBank.findIndex((raw) => BANK_WORD_ID(raw) === word.id);
    if (currentBankIndex < 0) return null;

    const currentDay = Math.floor(currentBankIndex / 10);
    const nextBankIndex = currentBankIndex + 1;
    if (nextBankIndex >= difficultyBank.length) return null;
    if (Math.floor(nextBankIndex / 10) !== currentDay) return null;

    return makeNext(difficultyBank[nextBankIndex]!);
  }, [search.date, state.progress.bankStartDate, state.settings.dailyDifficulty, state.words, word.deckId, word.id]);

  function next() {
    if (step === 3 && writeCount < 5) return;
    if (step === 5 && checked !== true) return;
    if (step < STEPS.length - 1) setStep(step + 1);
  }
  function back() {
    if (step > 0) setStep(step - 1);
  }
  function check() {
    const correct = attempt.trim().toLowerCase() === word!.word.toLowerCase();
    setChecked(correct);
    recordAttempt(word!.id, correct);
  }
  function finish() {
    if (!sentence.trim()) return;

    if (nextDailyWordInBatch) {
      const next = nextDailyWordInBatch;
      if (!state.words.some((w) => w.id === next.id)) {
        flushSync(() => {
          addWord({
            id: next.id,
            word: next.word,
            meaning: next.meaning,
            chunks: next.chunks,
            sentence: next.sentence,
            deckId: "daily-bank",
          });
        });
      }
      navigate({
        to: "/word/$wordId",
        params: { wordId: next.id },
        search: search.date ? { date: search.date } : undefined,
      });
      return;
    }

    if (nextWordIn) {
      navigate({ to: "/word/$wordId", params: { wordId: nextWordIn.id } });
      return;
    }

    if (word.deckId === "daily-bank") {
      navigate({ to: "/daily", search: search.date ? { date: search.date } : undefined });
      return;
    }

    navigate({ to: "/" });
  }

  return (
    <AppShell>
      <Link
        to={search.date ? "/daily" : "/learn"}
        search={search.date ? { date: search.date } : undefined}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" /> {search.date ? "Back to daily list" : "Back to session"}
      </Link>

      <div className="mt-4 flex items-center gap-1">
        {STEPS.map((label, i) => (
          <div
            key={label}
            className={`h-1.5 flex-1 rounded-full transition ${i <= step ? "bg-foreground" : "bg-border"}`}
            title={label}
          />
        ))}
      </div>
      <p className="mt-2 text-xs uppercase tracking-widest text-muted-foreground">
        Step {step + 1} of {STEPS.length} · {STEPS[step]}
      </p>

      <div className="mt-6 rounded-3xl border border-border bg-card p-6 sm:p-10">
        {step === 0 && (
          <div className="text-center">
            <div className="flex items-center justify-center gap-3">
              <h2 className="font-serif text-5xl font-semibold">{word!.word}</h2>
              <button
                onClick={() => speak(word!.word)}
                className="grid h-12 w-12 place-items-center rounded-full bg-secondary hover:bg-accent"
                aria-label="Pronounce"
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-3 text-muted-foreground">Listen and say it out loud.</p>
          </div>
        )}

        {step === 1 && (
          <div className="text-center">
            <p className="text-sm uppercase tracking-widest text-muted-foreground">Meaning</p>
            <p className="mt-3 font-serif text-2xl">{word!.meaning}</p>
            {enrichHint && <p className="mt-2 text-xs text-muted-foreground">{enrichHint}</p>}
          </div>
        )}

        {step === 2 && (
          <div className="text-center">
            <p className="text-sm uppercase tracking-widest text-muted-foreground">Chunks</p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {word!.chunks.map((c, i) => (
                <span key={i} className="rounded-xl bg-accent px-3 py-2 font-serif text-2xl">
                  {c}
                </span>
              ))}
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Visualise each chunk separately.</p>
          </div>
        )}

        {step === 3 && (
          <div className="text-center">
            <p className="text-sm uppercase tracking-widest text-muted-foreground">Write it 5 times</p>
            <p className="mt-4 font-hand text-5xl text-foreground/90">{word!.word}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <button
                  key={i}
                  onClick={() => setWriteCount(Math.max(writeCount, i + 1))}
                  className={`grid h-12 w-12 place-items-center rounded-xl border text-lg font-semibold transition ${
                    i < writeCount ? "border-success bg-success/10 text-success" : "border-border bg-background"
                  }`}
                >
                  {i < writeCount ? <Check className="h-5 w-5" /> : i + 1}
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">Tap each as you write.</p>
          </div>
        )}

        {step === 4 && (
          <div className="text-center">
            <p className="text-sm uppercase tracking-widest text-muted-foreground">Cover</p>
            <button
              onClick={() => setRevealed((r) => !r)}
              className="mx-auto mt-4 flex items-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-sm"
            >
              {revealed ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {revealed ? "Cover the word" : "Peek (you shouldn't!)"}
            </button>
            <div className="mt-6 rounded-2xl bg-secondary p-8 text-center">
              {revealed ? (
                <div className="font-serif text-4xl">{word!.word}</div>
              ) : (
                <div className="font-serif text-4xl tracking-widest text-muted-foreground">{"•".repeat(word!.word.length)}</div>
              )}
            </div>
          </div>
        )}

        {step === 5 && (
          <div>
            <p className="text-center text-sm uppercase tracking-widest text-muted-foreground">Spell from memory</p>
            <div className="mx-auto mt-5 max-w-md">
              <input
                value={attempt}
                onChange={(e) => {
                  setAttempt(e.target.value);
                  setChecked(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") check();
                }}
                autoFocus
                spellCheck={false}
                autoCorrect="off"
                autoCapitalize="off"
                className={`w-full rounded-2xl border-2 bg-background px-4 py-4 text-center font-serif text-3xl outline-none transition ${
                  checked === null ? "border-border focus:border-foreground" :
                  checked ? "border-success animate-pop" : "border-destructive animate-shake"
                }`}
                placeholder="type the word…"
              />
              <div className="mt-4 flex justify-center gap-2">
                {checked === null ? (
                  <button
                    onClick={check}
                    disabled={!attempt.trim()}
                    className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background disabled:opacity-40"
                  >
                    Check
                  </button>
                ) : checked ? (
                  <div className="text-center">
                    <p className="text-success">Correct! Moved to box {word!.box}.</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <p className="text-destructive">Not quite — answer was <strong>{word!.word}</strong></p>
                    <button
                      onClick={() => { setAttempt(""); setChecked(null); }}
                      className="mt-2 rounded-full border border-border bg-background px-4 py-1.5 text-sm"
                    >
                      Try again
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 6 && (
          <div>
            <p className="text-center text-sm uppercase tracking-widest text-muted-foreground">Use it in a sentence</p>
            <p className="mx-auto mt-3 max-w-md text-center text-muted-foreground italic">
              Example: "{word!.sentence}"
            </p>
            <textarea
              value={sentence}
              onChange={(e) => setSentence(e.target.value)}
              placeholder={`Write a sentence using "${word!.word}"…`}
              className="mx-auto mt-5 block w-full max-w-md resize-none rounded-2xl border border-border bg-background px-4 py-3 font-hand text-2xl outline-none focus:border-foreground"
              rows={3}
            />
          </div>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between">
        <button onClick={back} disabled={step === 0} className="rounded-full border border-border bg-background px-4 py-2 text-sm disabled:opacity-40">
          Back
        </button>
        {step < STEPS.length - 1 ? (
          <button
            onClick={next}
            disabled={(step === 3 && writeCount < 5) || (step === 5 && checked !== true)}
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background disabled:opacity-40"
          >
            Next <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={finish}
            disabled={!sentence.trim()}
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background disabled:opacity-40"
          >
            {nextDailyWordInBatch || nextWordIn ? "Next word" : "Finish"} <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </AppShell>
  );
}
