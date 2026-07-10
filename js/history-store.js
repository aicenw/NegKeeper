export const HISTORY_MAX_ENTRIES = 20;

export function addHistoryEntry(entries, newEntry) {
  const updated = [newEntry, ...entries];
  return updated.slice(0, HISTORY_MAX_ENTRIES);
}

export function removeHistoryEntry(entries, id) {
  return entries.filter((entry) => entry.id !== id);
}

export function clearHistoryEntries() {
  return [];
}
