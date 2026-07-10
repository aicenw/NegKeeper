import { addHistoryEntry, removeHistoryEntry, clearHistoryEntries } from './history-store.js';

const STORAGE_KEY = 'negkeeper_history';

export function loadHistory() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return null;
  }
}

function saveHistory(entries) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    return true;
  } catch {
    return false;
  }
}

export function recordCleanResult({ matchType, keywords, dedupedCount }) {
  const existing = loadHistory();
  if (existing === null) return null;

  const entry = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    matchType,
    resultCount: keywords.length,
    dedupedCount,
    keywords,
  };
  const updated = addHistoryEntry(existing, entry);
  saveHistory(updated);
  return updated;
}

function formatEntryLabel(entry) {
  const date = new Date(entry.timestamp).toLocaleString();
  return `${entry.matchType} · ${entry.resultCount} kw · ${date}`;
}

export function initHistoryDrawer({ onLoad } = {}) {
  const toggleBtn = document.getElementById('history-toggle');
  const drawer = document.getElementById('history-drawer');
  if (!toggleBtn || !drawer) return;

  function render() {
    const entries = loadHistory();

    if (entries === null) {
      drawer.innerHTML = '<p class="history-warning">History is not available in this browser (storage disabled).</p>';
      return;
    }
    if (entries.length === 0) {
      drawer.innerHTML = '<p class="history-empty">No history yet.</p>';
      return;
    }

    const itemsHtml = entries.map((entry) => `
      <li class="history-item" data-id="${entry.id}">
        <span class="history-item__label">${formatEntryLabel(entry)}</span>
        <span class="history-item__actions">
          ${onLoad ? '<button type="button" data-action="load">Load</button>' : ''}
          <button type="button" data-action="copy">Copy</button>
          <button type="button" data-action="delete">Delete</button>
        </span>
      </li>
    `).join('');

    drawer.innerHTML = `
      <div class="history-header">
        <h3>History</h3>
        <button type="button" id="history-clear">Clear All</button>
      </div>
      <ul class="history-list">${itemsHtml}</ul>
    `;

    document.getElementById('history-clear').addEventListener('click', () => {
      if (window.confirm('Clear all history? This cannot be undone.')) {
        saveHistory(clearHistoryEntries());
        render();
      }
    });

    drawer.querySelectorAll('.history-item').forEach((li) => {
      const id = li.dataset.id;
      const entry = entries.find((e) => e.id === id);

      const loadBtn = li.querySelector('[data-action="load"]');
      if (loadBtn) loadBtn.addEventListener('click', () => onLoad(entry));

      li.querySelector('[data-action="copy"]').addEventListener('click', () => {
        navigator.clipboard?.writeText(entry.keywords.join('\n'));
      });

      li.querySelector('[data-action="delete"]').addEventListener('click', () => {
        saveHistory(removeHistoryEntry(loadHistory() ?? [], id));
        render();
      });
    });
  }

  toggleBtn.addEventListener('click', () => {
    drawer.hidden = !drawer.hidden;
    if (!drawer.hidden) render();
  });
}
