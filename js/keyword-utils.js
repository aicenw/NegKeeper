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

function buildKeyMap(rawText) {
  const map = new Map();
  for (const line of rawText.split('\n')) {
    if (line.trim() === '') continue;
    const { coreWord } = parseKeyword(line);
    if (coreWord === '') continue;
    const key = normalizeKey(line);
    if (!map.has(key)) map.set(key, line.trim());
  }
  return map;
}

export function compareKeywordLists(rawTextA, rawTextB) {
  const mapA = buildKeyMap(rawTextA);
  const mapB = buildKeyMap(rawTextB);

  const common = [];
  const onlyA = [];
  for (const [key, display] of mapA) {
    if (mapB.has(key)) common.push(display);
    else onlyA.push(display);
  }

  const onlyB = [];
  for (const [key, display] of mapB) {
    if (!mapA.has(key)) onlyB.push(display);
  }

  return { common, onlyA, onlyB };
}

export function mergeDedupe(rawTextA, rawTextB) {
  const mapA = buildKeyMap(rawTextA);
  const mapB = buildKeyMap(rawTextB);
  const merged = new Map(mapA);
  for (const [key, display] of mapB) {
    if (!merged.has(key)) merged.set(key, display);
  }
  return [...merged.values()];
}
