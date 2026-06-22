import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/test")({
  head: () => ({
    meta: [
      { title: "Weekly Test — Spell Master" },
      { name: "description", content: "Self-test: spell from memory, no hints." },
    ],
  }),
  component: TestPage,
});

function TestPage() {
  const { state, recordAttempt, recordTest } = useStore();
  const sample = useMemo(() => {
    const recent = state.words.filter((w) => w.history.length > 0);
    const pool = recent.length >= 10 ? recent : state.words;
    return [...pool].sort(() => Math.random() - 0.5).slice(0, 10);
  }, [state.words]);

  const [idx, setIdx] = useState(0);
  const [attempt, setAttempt] = useState("");
  const [results, setResults] = useState<{ word: string; ok: boolean }[]>([]);
  const [done, setDone] = useState(false);

  const current = sample[idx];

  function submit() {
    if (!current) return;
    const ok = attempt.trim().toLowerCase() === current.word.toLowerCase();
    recordAttempt(current.id, ok);
    const next = [...results, { word: current.word, ok }];
    setResults(next);
    setAttempt("");
    if (idx + 1 >= sample.length) {
      const score = next.filter((r) => r.ok).length;
      recordTest(score, sample.length);
      setDone(true);
    } else {
      setIdx(idx + 1);
    }
  }

  return (
    <AppShell>
      <h1 className="font-serif text-3xl font-semibold">Weekly self-test</h1>
      <p className="text-muted-foreground">10 random words from your recent learning. No hints.</p>

      {!done ? (
        <div className="mt-8 rounded-3xl border border-border bg-card p-8 text-center">
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Word {idx + 1} of {sample.length}</p>
          <p className="mt-3 font-serif text-xl italic text-muted-foreground">"{current?.meaning}"</p>
          <input
            autoFocus
            value={attempt}
            onChange={(e) => setAttempt(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            placeholder="spell the word…"
            className="mx-auto mt-6 block w-full max-w-md rounded-2xl border-2 border-border bg-background px-4 py-4 text-center font-serif text-2xl outline-none focus:border-foreground"
          />
          <button
            onClick={submit}
            disabled={!attempt.trim()}
            className="mt-4 rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background disabled:opacity-40"
          >
            Submit
          </button>
        </div>
      ) : (
        <div className="mt-8 rounded-3xl border border-border bg-card p-8">
          <h2 className="font-serif text-2xl">
            You scored {results.filter((r) => r.ok).length} / {sample.length}
          </h2>
          <ul className="mt-4 divide-y divide-border">
            {results.map((r, i) => (
              <li key={i} className="flex items-center justify-between py-2">
                <span className="font-serif">{r.word}</span>
                <span className={r.ok ? "text-success" : "text-destructive"}>{r.ok ? "✓" : "✗"}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </AppShell>
  );
}
