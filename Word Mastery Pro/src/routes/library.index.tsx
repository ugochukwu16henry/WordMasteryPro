import { createFileRoute, Link } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useStore } from "@/lib/store";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/library/")({
  head: () => ({
    meta: [
      { title: "Library — Spell Master" },
      { name: "description", content: "Curated decks and your personal word notebook." },
    ],
  }),
  component: LibraryIndex,
});

function LibraryIndex() {
  const { state } = useStore();
  return (
    <AppShell>
      <header className="mb-6">
        <h1 className="font-serif text-3xl font-semibold">Library</h1>
        <p className="text-muted-foreground">Curated decks and your personal word notebook.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        {state.decks.map((d) => {
          const count = state.words.filter((w) => w.deckId === d.id).length;
          return (
            <Link
              key={d.id}
              to="/library/$deckId"
              params={{ deckId: d.id }}
              className="group flex items-center justify-between rounded-2xl border border-border bg-card p-5 transition hover:border-foreground/30 hover:shadow-sm"
            >
              <div className="flex items-center gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-secondary text-2xl">{d.emoji}</span>
                <div>
                  <div className="font-medium">{d.name}</div>
                  <div className="text-sm text-muted-foreground">{d.description}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{count} word{count === 1 ? "" : "s"}</div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground transition group-hover:translate-x-0.5" />
            </Link>
          );
        })}
      </div>
    </AppShell>
  );
}
