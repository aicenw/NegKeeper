import test from 'node:test';
import assert from 'node:assert/strict';
import { addHistoryEntry, removeHistoryEntry, clearHistoryEntries, HISTORY_MAX_ENTRIES } from './history-store.js';

test('addHistoryEntry prepends the new entry to the front', () => {
  const existing = [{ id: 'a' }];
  const updated = addHistoryEntry(existing, { id: 'b' });
  assert.deepEqual(updated, [{ id: 'b' }, { id: 'a' }]);
});

test('addHistoryEntry caps the list at HISTORY_MAX_ENTRIES, dropping the oldest', () => {
  const existing = Array.from({ length: HISTORY_MAX_ENTRIES }, (_, i) => ({ id: `old-${i}` }));
  const updated = addHistoryEntry(existing, { id: 'new' });
  assert.equal(updated.length, HISTORY_MAX_ENTRIES);
  assert.equal(updated[0].id, 'new');
  assert.equal(updated[updated.length - 1].id, `old-${HISTORY_MAX_ENTRIES - 2}`);
});

test('removeHistoryEntry filters out the matching id', () => {
  const existing = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const updated = removeHistoryEntry(existing, 'b');
  assert.deepEqual(updated, [{ id: 'a' }, { id: 'c' }]);
});

test('clearHistoryEntries returns an empty array', () => {
  assert.deepEqual(clearHistoryEntries(), []);
});
