import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { getDueWords, useStore } from "@/lib/store";
import { ArrowRight } from "lucide-react";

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
  const { state } = useStore();
  const navigate = useNavigate();
  const due = getDueWords(state.words);
  const newWords = state.words
    .filter((w) => w.history.length === 0)
    .slice(0, state.settings.dailyGoal);
  const queue = [...due, ...newWords.filter((w) => !due.find((d) => d.id === w.id))];

  return (
    <AppShell>
      <h1 className="font-serif text-3xl font-semibold">Today's session</h1>
      <p className="text-muted-foreground">
        {due.length} due review{due.length === 1 ? "" : "s"} · {newWords.length} new word{newWords.length === 1 ? "" : "s"}
      </p>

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
            onClick={() => navigate({ to: "/word/$wordId", params: { wordId: queue[0]!.id } })}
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
