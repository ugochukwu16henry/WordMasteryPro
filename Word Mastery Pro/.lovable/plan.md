# Spell Master — Study Suite Plan

A local-first spelling app implementing your Look-Cover-Write-Check method, spaced repetition, daily 20-minute program, and 30-day challenge. AI generates meanings, chunked breakdowns (e.g. `en + vir + on + ment`), and example sentences for any word.

## Core experiences

1. **Dashboard** — today's streak, words due for review, daily goal progress (10 new words), 30-day challenge tracker.
2. **Word Library** — curated decks + your personal notebook:
   - Commonly Misspelled (your 20 starter words)
   - Pattern decks: `-tion`, `-sion`, `-able`, `-ment`
   - Silent letters, Irregular words, Prefixes/Suffixes
   - "My Words" — add any word; AI fills meaning, chunked breakdown, example sentence.
3. **Learn a Word screen** — the 7-step flow:
   Read aloud (TTS) → Meaning → Chunked breakdown → Write 5x → Cover → Spell from memory → Use in a sentence.
4. **Look-Cover-Write-Check drill** — flashcard-style practice on any deck, scored letter-by-letter.
5. **Spaced Repetition Review** — words resurface at 1, 3, 7, 14, 30 days based on your recall accuracy.
6. **Weekly Test** — Sunday-style self-test, no hints, results saved.
7. **30-Day Challenge tracker** — daily checklist (10 new, 15-min read, write 5x, sentence, bedtime test) with calendar streak.

## How AI helps

A single server function `enrichWord(word)` returns:
- short meaning
- chunked breakdown (`be + au + ti + ful`)
- 1–2 example sentences using the word
- pattern tag (e.g. `-tion`, silent-letter, irregular)

Used when you add a new word to "My Words" or tap "Explain" on any card. Model: `google/gemini-3-flash-preview` via Lovable AI Gateway. Browser SpeechSynthesis handles "Read aloud" (no API cost).

## Spaced repetition logic

Each word stores `box` (1–5) and `nextReviewAt`. Correct spelling promotes the box (next interval: 1→3→7→14→30 days). A mistake drops it back to box 1. Daily review queue = all words where `nextReviewAt <= today`.

## Data & storage

Everything in `localStorage` (no account, per your choice):
- `words[]` — { id, word, meaning, chunks, sentence, deckId, box, nextReviewAt, history[] }
- `decks[]` — curated + custom
- `progress` — streak, daily goal, challenge day, weekly test scores
- `settings` — daily goal count, voice on/off

## Routes

```
/                  Dashboard
/learn             Today's session (new + due reviews)
/library           All decks + My Words
/library/$deckId   Deck detail with word grid
/word/$wordId      Learn-a-word 7-step flow
/drill/$deckId     Look-Cover-Write-Check drill
/test              Weekly self-test
/challenge         30-day challenge tracker
/add               Add a new word (AI enrichment)
```

## Design direction

Calm, focused study aesthetic — think Duolingo meets a physical notebook.
- Warm off-white background (`#FAF7F2`), deep ink text (`#1F1B16`), accent green `#2D7A4F` for correct, soft coral `#D9534F` for mistakes, mustard `#E2A53A` for streaks.
- Headings: **Fraunces** (serif, slightly literary). Body: **Inter**. Handwriting moments (the Write step): **Caveat**.
- Generous whitespace, large readable word cards, big tap targets for mobile.
- Letter-by-letter reveal animation on correct spelling; gentle shake on errors.

## Tech

- TanStack Start routes per the architecture above.
- `localStorage` accessed via a typed `useWordStore` hook with Zustand-style reducers.
- One server function `enrichWord` (createServerFn) calling Lovable AI Gateway with structured `Output.object` schema.
- shadcn components (Card, Button, Input, Progress, Dialog, Tabs).
- Browser Web Speech API for pronunciation.

## Starter content seeded

- Your 20 commonly misspelled words
- Pattern decks for `-tion`, `-sion`, `-able`, `-ment` (10 words each)
- Silent-letter starter set (knife, honest, write, doubt, …)
- Irregular set (enough, through, colonel, business, …)

## Out of scope (v1)

- Cloud accounts / cross-device sync (you chose device-only)
- Multiplayer / leaderboards
- Audio recording of your own voice
- Importing PDFs/books for auto word extraction

Ready to build when you approve.