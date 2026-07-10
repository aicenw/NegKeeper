export const MATCH_TYPES = {
  BROAD: 'broad',
  PHRASE: 'phrase',
  EXACT: 'exact',
};

export function parseKeyword(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith('[') && trimmed.endsWith(']') && trimmed.length >= 2) {
    return { matchType: MATCH_TYPES.EXACT, coreWord: trimmed.slice(1, -1).trim() };
  }
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    return { matchType: MATCH_TYPES.PHRASE, coreWord: trimmed.slice(1, -1).trim() };
  }
  return { matchType: MATCH_TYPES.BROAD, coreWord: trimmed };
}

export function applyMatchType(coreWord, matchType) {
  switch (matchType) {
    case MATCH_TYPES.EXACT:
      return `[${coreWord}]`;
    case MATCH_TYPES.PHRASE:
      return `"${coreWord}"`;
    case MATCH_TYPES.BROAD:
    default:
      return coreWord;
  }
}

export function normalizeKey(raw) {
  const { coreWord } = parseKeyword(raw);
  return coreWord.replace(/\s+/g, ' ').trim().toLowerCase();
}

export function cleanKeywords(rawText, targetMatchType) {
  const lines = rawText.split('\n');
  const seen = new Set();
  const keywords = [];
  let originalCount = 0;

  for (const line of lines) {
    if (line.trim() === '') continue;
    const { coreWord } = parseKeyword(line);
    if (coreWord === '') continue;

    originalCount++;
    const key = normalizeKey(line);
    if (seen.has(key)) continue;
    seen.add(key);
    keywords.push(applyMatchType(coreWord, targetMatchType));
  }

  return {
    keywords,
    originalCount,
    dedupedCount: originalCount - keywords.length,
  };
}
