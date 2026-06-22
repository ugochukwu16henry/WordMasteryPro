import { buildSpellingChunks } from "./word-fallback";

const DICTIONARY_API = "https://api.dictionaryapi.dev/api/v2/entries/en";

type DictionaryDefinition = {
  definition?: string;
  example?: string;
};

type DictionaryMeaning = {
  definitions?: DictionaryDefinition[];
};

type DictionaryEntry = {
  word?: string;
  meanings?: DictionaryMeaning[];
};

function truncateWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/);
  if (words.length <= maxWords) return text.trim();
  return words.slice(0, maxWords).join(" ") + "…";
}

function stripMarkup(text: string): string {
  return text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

function pickMeaning(entry: DictionaryEntry): string | null {
  for (const meaning of entry.meanings ?? []) {
    for (const def of meaning.definitions ?? []) {
      const text = def.definition?.trim();
      if (text) return truncateWords(stripMarkup(text), 12);
    }
  }
  return null;
}

function pickSentence(word: string, entry: DictionaryEntry): string | null {
  for (const meaning of entry.meanings ?? []) {
    for (const def of meaning.definitions ?? []) {
      const example = def.example?.trim();
      if (example) return truncateWords(stripMarkup(example), 14);
    }
  }
  return null;
}

export async function lookupWord(word: string): Promise<{
  meaning: string;
  chunks: string[];
  sentence: string;
}> {
  const cleaned = word.trim().toLowerCase();
  if (!cleaned) throw new Error("Empty word");

  const res = await fetch(`${DICTIONARY_API}/${encodeURIComponent(cleaned)}`, {
    headers: { Accept: "application/json" },
  });

  if (res.status === 404) {
    throw new Error(`No definition found for "${cleaned}"`);
  }
  if (!res.ok) {
    throw new Error(`Dictionary lookup failed (${res.status})`);
  }

  const entries = (await res.json()) as DictionaryEntry[];
  const entry = entries[0];
  if (!entry) throw new Error(`No definition found for "${cleaned}"`);

  const meaning = pickMeaning(entry);
  if (!meaning) throw new Error(`No definition found for "${cleaned}"`);

  const sentence =
    pickSentence(cleaned, entry) ??
    truncateWords(`I used the word "${cleaned}" in a sentence today.`, 14);

  return {
    meaning,
    chunks: buildSpellingChunks(cleaned),
    sentence,
  };
}
