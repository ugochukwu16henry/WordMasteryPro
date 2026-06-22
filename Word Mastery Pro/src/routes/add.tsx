import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useStore } from "@/lib/store";
import { enrichWord } from "@/lib/ai.functions";
import { Sparkles, Plus } from "lucide-react";

export const Route = createFileRoute("/add")({
  head: () => ({
    meta: [
      { title: "Add a word — Spell Master" },
      { name: "description", content: "Add a word; AI fills meaning, chunks and an example sentence." },
    ],
  }),
  component: AddPage,
});

function AddPage() {
  const { addWord, state } = useStore();
  const navigate = useNavigate();
  const enrich = useServerFn(enrichWord);

  const [word, setWord] = useState("");
  const [meaning, setMeaning] = useState("");
  const [chunks, setChunks] = useState("");
  const [sentence, setSentence] = useState("");
  const [deckId, setDeckId] = useState("my-words");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function aiFill() {
    if (!word.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await enrich({ data: { word: word.trim() } });
      setMeaning(res.meaning);
      setChunks(res.chunks.join(" · "));
      setSentence(res.sentence);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "AI request failed";
      setError(msg.includes("402") ? "Out of AI credits. Add credits in Settings → Plans." :
               msg.includes("429") ? "Rate limited. Try again in a moment." : msg);
    } finally {
      setLoading(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!word.trim() || !meaning.trim()) return;
    const w = addWord({
      word: word.trim(),
      meaning: meaning.trim(),
      chunks: chunks.split(/[·,|]/).map((c) => c.trim()).filter(Boolean),
      sentence: sentence.trim() || `Example with ${word.trim()}.`,
      deckId,
    });
    navigate({ to: "/word/$wordId", params: { wordId: w.id } });
  }

  return (
    <AppShell>
      <h1 className="font-serif text-3xl font-semibold">Add a word</h1>
      <p className="text-muted-foreground">Type the word and let AI fill in the rest, or write it yourself.</p>

      <form onSubmit={submit} className="mt-6 space-y-4 rounded-3xl border border-border bg-card p-6">
        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">Word</label>
          <div className="mt-1 flex gap-2">
            <input
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="e.g. environment"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
              className="flex-1 rounded-xl border border-border bg-background px-3 py-2 font-serif text-xl outline-none focus:border-foreground"
            />
            <button
              type="button"
              onClick={aiFill}
              disabled={loading || !word.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-40"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? "Thinking…" : "AI fill"}
            </button>
          </div>
        </div>

        {error && <p className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>}

        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">Meaning</label>
          <input
            value={meaning}
            onChange={(e) => setMeaning(e.target.value)}
            placeholder="short definition"
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 outline-none focus:border-foreground"
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">Chunks (separated by ·)</label>
          <input
            value={chunks}
            onChange={(e) => setChunks(e.target.value)}
            placeholder="en · vir · on · ment"
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 font-serif outline-none focus:border-foreground"
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">Example sentence</label>
          <textarea
            value={sentence}
            onChange={(e) => setSentence(e.target.value)}
            rows={2}
            className="mt-1 w-full resize-none rounded-xl border border-border bg-background px-3 py-2 outline-none focus:border-foreground"
          />
        </div>

        <div>
          <label className="text-xs uppercase tracking-widest text-muted-foreground">Deck</label>
          <select
            value={deckId}
            onChange={(e) => setDeckId(e.target.value)}
            className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 outline-none focus:border-foreground"
          >
            {state.decks.map((d) => (
              <option key={d.id} value={d.id}>{d.emoji} {d.name}</option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          disabled={!word.trim() || !meaning.trim()}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-foreground px-5 py-3 text-base font-medium text-background disabled:opacity-40"
        >
          <Plus className="h-4 w-4" /> Add and start learning
        </button>
      </form>
    </AppShell>
  );
}
