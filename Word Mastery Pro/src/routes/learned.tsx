import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useStore } from "@/lib/store";
import { BookOpenCheck, Search } from "lucide-react";

export const Route = createFileRoute("/learned")({
  head: () => ({
    meta: [
      { title: "Learned Words — Spell Master" },
      { name: "description", content: "Every word you've spelled correctly, with mastery level and next review." },
    ],
  }),
  component: LearnedPage,
});

const BOX_LABEL = ["", "New", "1-day", "3-day", "7-day", "14-day"];

function LearnedPage() {
  const { state } = useStore();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "learning" | "mastered">("all");

  const learned = useMemo(() => {
    return state.words
      .filter((w) => w.history.some((h) => h.correct))
      .filter((w) => (filter === "all" ? true : filter === "mastered" ? w.box >= 4 : w.box < 4))
      .filter((w) => (q ? w.word.toLowerCase().includes(q.toLowerCase()) : true))
      .sort((a, b) => b.box - a.box || a.word.localeCompare(b.word));
  }, [state.words, q, filter]);

  const totalLearned = state.words.filter((w) => w.history.some((h) => h.correct)).length;
  const mastered = state.words.filter((w) => w.box >= 4).length;
  const attempts = state.words.reduce((n, w) => n + w.history.length, 0);
  const correctAttempts = state.words.reduce((n, w) => n + w.history.filter((h) => h.correct).length, 0);
  const accuracy = attempts ? Math.round((correctAttempts / attempts) * 100) : 0;

  return (
    <AppShell>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground">Your Vocabulary</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold">Learned words</h1>
          <p className="text-sm text-muted-foreground">Every word you've spelled correctly at least once.</p>
        </div>
        <BookOpenCheck className="h-8 w-8 text-muted-foreground" />
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <Stat label="Learned" value={totalLearned} />
        <Stat label="Mastered" value={mastered} />
        <Stat label="Accuracy" value={`${accuracy}%`} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search your learned words…"
            className="w-full rounded-full border border-border bg-background py-2 pl-9 pr-3 text-sm outline-none focus:border-foreground"
          />
        </div>
        <div className="flex gap-1 rounded-full border border-border bg-background p-1 text-xs">
          {(["all", "learning", "mastered"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={`rounded-full px-3 py-1 capitalize transition ${
                filter === k ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      {learned.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground">
          No learned words yet. Spell one correctly to add it here.
          <div className="mt-4">
            <Link to="/daily" className="rounded-full bg-foreground px-4 py-2 text-sm text-background">
              Start today's 10 words
            </Link>
          </div>
        </div>
      ) : (
        <ul className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card">
          {learned.map((w) => {
            const last = w.history[w.history.length - 1];
            return (
              <li key={w.id}>
                <Link
                  to="/word/$wordId"
                  params={{ wordId: w.id }}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-secondary/50"
                >
                  <div className="min-w-0">
                    <div className="font-serif text-lg">{w.word}</div>
                    {w.meaning && <div className="truncate text-xs text-muted-foreground">{w.meaning}</div>}
                  </div>
                  <div className="flex shrink-0 items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2 py-0.5 ${
                        w.box >= 5 ? "bg-success/15 text-success" :
                        w.box >= 3 ? "bg-streak/20 text-streak-foreground" :
                        "bg-secondary text-foreground"
                      }`}
                    >
                      Box {w.box}/5 · {BOX_LABEL[w.box] ?? `30-day`}
                    </span>
                    {last && (
                      <span className="text-muted-foreground">
                        {new Date(last.at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 font-serif text-2xl font-semibold">{value}</div>
    </div>
  );
}
