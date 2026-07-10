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
