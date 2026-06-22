import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { useStore } from "@/lib/store";
import { ArrowLeft, Play, Volume2, Trash2 } from "lucide-react";
import { speak } from "@/lib/store";

export const Route = createFileRoute("/library/$deckId")({
  head: ({ params }) => ({
    meta: [
      { title: `Deck — Spell Master` },
      { name: "description", content: `Practice words in the ${params.deckId} deck.` },
    ],
  }),
  component: DeckDetail,
});

function DeckDetail() {
  const { deckId } = Route.useParams();
  const { state, deleteWord } = useStore();
  const deck = state.decks.find((d) => d.id === deckId);
  if (!deck) throw notFound();
  const words = state.words.filter((w) => w.deckId === deckId);

  return (
    <AppShell>
      <Link to="/library" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All decks
      </Link>

      <header className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-4xl">{deck.emoji}</div>
          <h1 className="mt-1 font-serif text-3xl font-semibold">{deck.name}</h1>
          <p className="text-muted-foreground">{deck.description}</p>
        </div>
        {words.length > 0 && (
          <Link
            to="/drill/$deckId"
            params={{ deckId }}
            className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background hover:opacity-90"
          >
            <Play className="h-4 w-4" /> Drill this deck
          </Link>
        )}
      </header>

      {words.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-border p-10 text-center">
          <p className="text-muted-foreground">No words in this deck yet.</p>
          {deck.id === "my-words" && (
            <Link to="/add" className="mt-3 inline-block rounded-full bg-foreground px-4 py-2 text-sm text-background">
              Add your first word
            </Link>
          )}
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border rounded-2xl border border-border bg-card">
          {words.map((w) => (
            <li key={w.id} className="flex items-center gap-3 p-4">
              <button
                onClick={() => speak(w.word)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-secondary text-foreground hover:bg-accent"
                aria-label={`Pronounce ${w.word}`}
              >
                <Volume2 className="h-4 w-4" />
              </button>
              <div className="min-w-0 flex-1">
                <Link
                  to="/word/$wordId"
                  params={{ wordId: w.id }}
                  className="font-serif text-lg font-medium hover:underline"
                >
                  {w.word}
                </Link>
                <div className="truncate text-sm text-muted-foreground">{w.meaning}</div>
              </div>
              <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-muted-foreground" title="Memory box (Leitner)">
                Box {w.box}
              </span>
              {!deck.builtin || deck.id === "my-words" ? (
                <button
                  onClick={() => {
                    if (confirm(`Delete "${w.word}"?`)) deleteWord(w.id);
                  }}
                  className="grid h-9 w-9 place-items-center rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                  aria-label="Delete word"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </AppShell>
  );
}
