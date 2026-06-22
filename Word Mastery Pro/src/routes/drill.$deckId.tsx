import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { speak, useStore } from "@/lib/store";
import { ArrowLeft, Eye, EyeOff, Volume2 } from "lucide-react";

export const Route = createFileRoute("/drill/$deckId")({
  head: () => ({
    meta: [
      { title: "Drill — Spell Master" },
      { name: "description", content: "Look-Cover-Write-Check drill." },
    ],
  }),
  component: Drill,
});

function Drill() {
  const { deckId } = Route.useParams();
  const { state, recordAttempt } = useStore();
  const deck = state.decks.find((d) => d.id === deckId);
  if (!deck) throw notFound();

  const allWords = useMemo(
    () => state.words.filter((w) => w.deckId === deckId),
    [state.words, deckId],
  );
  const [order] = useState(() => [...allWords].sort(() => Math.random() - 0.5).map((w) => w.id));
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<"look" | "cover" | "check">("look");
  const [attempt, setAttempt] = useState("");
  const [score, setScore] = useState({ right: 0, wrong: 0 });

  const current = state.words.find((w) => w.id === order[idx]);

  if (!current || idx >= order.length) {
    return (
      <AppShell>
        <Link to="/library/$deckId" params={{ deckId }} className="inline-flex items-center gap-1 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to deck
        </Link>
        <div className="mt-8 rounded-3xl border border-border bg-card p-10 text-center">
          <h1 className="font-serif text-3xl">Drill complete</h1>
          <p className="mt-2 text-muted-foreground">{score.right} correct · {score.wrong} to revisit</p>
          <Link to="/library/$deckId" params={{ deckId }} className="mt-6 inline-block rounded-full bg-foreground px-5 py-2 text-sm text-background">
            Back to deck
          </Link>
        </div>
      </AppShell>
    );
  }

  function submit() {
    if (!current) return;
    const correct = attempt.trim().toLowerCase() === current.word.toLowerCase();
    recordAttempt(current.id, correct);
    setScore((s) => ({ right: s.right + (correct ? 1 : 0), wrong: s.wrong + (correct ? 0 : 1) }));
    setTimeout(() => {
      setIdx((i) => i + 1);
      setPhase("look");
      setAttempt("");
    }, 900);
  }

  return (
    <AppShell>
      <Link to="/library/$deckId" params={{ deckId }} className="inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to deck
      </Link>

      <div className="mt-4 flex items-center justify-between">
        <h1 className="font-serif text-2xl font-semibold">{deck.name}</h1>
        <span className="text-sm text-muted-foreground">{idx + 1} / {order.length}</span>
      </div>

      <div className="mt-6 rounded-3xl border border-border bg-card p-8 text-center">
        {phase === "look" && (
          <>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Look</p>
            <div className="mt-3 flex items-center justify-center gap-3">
              <h2 className="font-serif text-5xl font-semibold">{current.word}</h2>
              <button
                onClick={() => speak(current.word)}
                className="grid h-11 w-11 place-items-center rounded-full bg-secondary hover:bg-accent"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-muted-foreground">{current.meaning}</p>
            <button
              onClick={() => setPhase("cover")}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background"
            >
              <EyeOff className="h-4 w-4" /> Cover and spell
            </button>
          </>
        )}

        {phase === "cover" && (
          <>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Write</p>
            <input
              autoFocus
              value={attempt}
              onChange={(e) => setAttempt(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              placeholder="spell it…"
              className="mx-auto mt-3 block w-full max-w-md rounded-2xl border-2 border-border bg-background px-4 py-4 text-center font-serif text-3xl outline-none focus:border-foreground"
            />
            <div className="mt-4 flex justify-center gap-2">
              <button
                onClick={() => setPhase("look")}
                className="rounded-full border border-border bg-background px-4 py-2 text-sm"
              >
                <Eye className="mr-1 inline h-4 w-4" /> Peek
              </button>
              <button
                onClick={submit}
                disabled={!attempt.trim()}
                className="rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background disabled:opacity-40"
              >
                Check
              </button>
            </div>
          </>
        )}
      </div>

      <div className="mt-4 flex justify-center gap-4 text-sm text-muted-foreground">
        <span>✅ {score.right}</span>
        <span>❌ {score.wrong}</span>
      </div>
    </AppShell>
  );
}
