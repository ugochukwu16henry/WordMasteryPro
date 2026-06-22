const VOWELS = new Set("aeiouy");

function normalizeWord(input: string): string {
  return input.replace(/[^a-z]/gi, "");
}

function splitByLength(cleaned: string): string[] {
  if (cleaned.length <= 4) return [cleaned];

  const parts = cleaned.length <= 8 ? 2 : cleaned.length <= 12 ? 3 : 4;
  const size = Math.ceil(cleaned.length / parts);
  const chunks: string[] = [];
  for (let i = 0; i < cleaned.length; i += size) {
    chunks.push(cleaned.slice(i, i + size));
  }
  return chunks;
}

function mergeChunks(chunks: string[], min: number, max: number): string[] {
  const merged = [...chunks];
  while (merged.length > max && merged.length > 1) {
    const shortest = merged.reduce((a, b, i, arr) => (arr[a]!.length <= b.length ? a : i), 0);
    const neighbor = shortest === 0 ? 1 : shortest - 1;
    merged[neighbor] = merged[neighbor]! + merged[shortest]!;
    merged.splice(shortest, 1);
  }
  while (merged.length < min && merged.length > 0) {
    const longest = merged.reduce((a, b, i, arr) => (arr[a]!.length >= b.length ? a : i), 0);
    const piece = merged[longest]!;
    if (piece.length < 2) break;
    const mid = Math.ceil(piece.length / 2);
    merged.splice(longest, 1, piece.slice(0, mid), piece.slice(mid));
  }
  return merged;
}

/** Break a word into 2–5 memorable spelling chunks (e.g. en + vir + on + ment). */
export function buildSpellingChunks(input: string): string[] {
  const cleaned = normalizeWord(input).toLowerCase();
  if (!cleaned) return [input];
  if (cleaned.length <= 4) return [cleaned];

  const chunks: string[] = [];
  let start = 0;
  let i = 0;

  while (i < cleaned.length) {
    while (i < cleaned.length && !VOWELS.has(cleaned[i]!)) i++;
    if (i >= cleaned.length) break;

    while (i < cleaned.length && VOWELS.has(cleaned[i]!)) i++;

    if (i < cleaned.length) {
      let nextVowel = i;
      while (nextVowel < cleaned.length && !VOWELS.has(cleaned[nextVowel]!)) nextVowel++;
      const consonantRun = nextVowel - i;

      if (consonantRun > 0 && nextVowel < cleaned.length) {
        const splitAt =
          consonantRun === 1 ? i + 1 : consonantRun === 2 ? i + 1 : i + Math.ceil(consonantRun / 2);
        chunks.push(cleaned.slice(start, splitAt));
        start = splitAt;
        i = splitAt;
        continue;
      }
    }

    chunks.push(cleaned.slice(start));
    break;
  }

  if (chunks.length === 0) return splitByLength(cleaned);
  return mergeChunks(chunks, 2, 5);
}

/** @deprecated Use buildSpellingChunks */
export function buildFallbackChunks(input: string): string[] {
  return buildSpellingChunks(input);
}

export function buildFallbackMeaning(word: string): string {
  return `Definition unavailable right now for "${word}".`;
}

export function buildFallbackSentence(word: string): string {
  return `I will use the word "${word}" today.`;
}

export function buildFallbackWordData(word: string) {
  return {
    meaning: buildFallbackMeaning(word),
    chunks: buildSpellingChunks(word),
    sentence: buildFallbackSentence(word),
  };
}
