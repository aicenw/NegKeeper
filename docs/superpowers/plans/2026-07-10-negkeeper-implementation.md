# NegKeeper Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a static, framework-free web app that lets Google Ads / paid search professionals clean, format, and diff negative keyword lists, entirely client-side.

**Architecture:** Two static HTML pages (`index.html` for cleaning, `compare.html` for diffing) share one CSS file and a set of small vanilla-JS ES modules. Business logic lives in dependency-free pure functions (`keyword-utils.js`, `history-store.js`) that are unit-tested with Node's built-in test runner; DOM/browser-API glue (page controllers, clipboard, download, localStorage-backed history drawer) is verified manually in a browser per the spec's checklists.

**Tech Stack:** HTML5, CSS3 (custom properties, CSS Grid, no preprocessor), vanilla JavaScript (ES modules, no bundler/framework), `localStorage`, Node.js 18+ (`node:test` / `node:assert`) for local unit testing only. No backend, no build step, no third-party API, deployable as-is to GitHub Pages.

## Global Constraints

- No framework, no backend, no database, no AI API calls, zero running cost. (spec §1)
- No build step: plain `<script>` tags, deployable to GitHub Pages as static files. (spec §1, §3, §11)
- All UI copy (labels, buttons, messages) is in English. (spec §8)
- No gradients anywhere; flat colors + thin borders only. (spec §8)
- Color tokens: background `#F5F7F8`, surface `#FFFFFF`, primary `#0EA5C4`, accent `#22B573`, text `#1E293B`, border `#E2E8F0`. (spec §8)
- Border radius across components: 2–4px (no large rounded "AI card" look). (spec §8)
- Font stacks: UI chrome uses system sans-serif (`-apple-system, "Segoe UI", sans-serif`); keyword input/output areas use monospace (`ui-monospace, "SF Mono", Menlo, monospace`). (spec §8)
- Responsive breakpoint at 768px: desktop split/triple-column layouts collapse to single-column stacks on mobile; history drawer becomes a bottom sheet on mobile. (spec §8)
- Matching-type symbols: always strip any existing `[...]` or `"..."` wrapper from a keyword before applying the newly selected match type. (spec §4)
- Dedup and list-comparison both key on a normalized form: trim, collapse internal whitespace, strip match-type symbols, lowercase. (spec §4, §6)
- Cleanup output preserves original first-occurrence order (no alphabetical sort). (spec §4)
- History records only cleanup results, never compare results; auto-saved (no manual "save" step), capped at 20 entries, FIFO eviction. (spec §7)
- CSV/TXT downloads have no header row — just one keyword per line. (spec §5)
- Node.js 18+ is only needed locally to run `node --test`; it is never loaded by the deployed pages and is not a runtime dependency.

---

## Task 1: Project scaffold — page shells, navigation, base styles

**Files:**
- Create: `index.html`
- Create: `compare.html`
- Create: `css/style.css`

**Interfaces:**
- Consumes: nothing (first task).
- Produces: the DOM ids/classes every later task wires behavior into:
  - Shared: `.navbar`, `#history-toggle`, `#history-drawer` (present, empty, `hidden` on both pages)
  - `index.html`: `#input-box`, `input[name="match-type"]` (radio group, values `broad|phrase|exact`), `#clean-btn`, `#clear-btn`, `#output-box`, `#result-count`, `#copy-btn`, `#download-format`, `#download-btn`
  - `compare.html`: `#input-a`, `#input-b`, `#compare-btn`, `#merge-btn`, `#merge-section` (`hidden`), and per-column ids `#common-output`/`#common-count`, `#only-a-output`/`#only-a-count`, `#only-b-output`/`#only-b-count`, `#merge-output`/`#merge-count`, plus `button[data-copy-target]` / `button[data-download-target][data-download-name]` on every result column.
  - CSS custom properties: `--color-bg`, `--color-surface`, `--color-border`, `--color-primary`, `--color-accent`, `--color-text`, `--color-text-muted`, `--radius`, `--font-ui`, `--font-mono`. Classes: `.layout`, `.layout--split`, `.layout--triple`, `.panel`, `.output-box`, `.btn-primary`, `.btn-secondary`, `.badge`.

- [ ] **Step 1: Create `css/style.css` with design tokens and base layout**

```css
:root {
  --color-bg: #F5F7F8;
  --color-surface: #FFFFFF;
  --color-border: #E2E8F0;
  --color-primary: #0EA5C4;
  --color-primary-dark: #0B84A0;
  --color-accent: #22B573;
  --color-text: #1E293B;
  --color-text-muted: #64748B;
  --radius: 3px;
  --font-ui: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: var(--font-ui);
  background: var(--color-bg);
  color: var(--color-text);
  font-size: 14px;
  line-height: 1.5;
}

h2 {
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 8px;
}

.navbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  height: 48px;
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.navbar__brand {
  font-weight: 600;
  color: var(--color-text);
  text-decoration: none;
}

.navbar__links {
  display: flex;
  align-items: center;
  gap: 16px;
}

.navbar__link {
  color: var(--color-text-muted);
  text-decoration: none;
  padding: 4px 2px;
  border-bottom: 2px solid transparent;
  font-size: 13px;
}

.navbar__link--active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
  font-weight: 600;
}

.navbar__history-btn {
  background: none;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 4px 10px;
  color: var(--color-text);
  font-size: 13px;
  cursor: pointer;
}

.layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  padding: 16px;
  max-width: 1200px;
  margin: 0 auto;
}

@media (min-width: 768px) {
  .layout--split {
    grid-template-columns: 1fr 1fr;
  }
  .layout--triple {
    grid-template-columns: 1fr 1fr 1fr;
  }
}

.panel {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 12px;
}

textarea,
.output-box {
  width: 100%;
  min-height: 260px;
  font-family: var(--font-mono);
  font-size: 13px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 8px;
  resize: vertical;
  background: var(--color-surface);
  color: var(--color-text);
}

button, select {
  font-family: var(--font-ui);
  font-size: 13px;
  border-radius: var(--radius);
  cursor: pointer;
}

.btn-primary {
  background: var(--color-primary);
  color: #fff;
  border: none;
  padding: 8px 16px;
  margin-top: 8px;
}

.btn-secondary {
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  padding: 8px 16px;
  margin-top: 8px;
  margin-right: 8px;
}

.badge {
  display: inline-block;
  background: var(--color-accent);
  color: #fff;
  border-radius: 10px;
  padding: 1px 8px;
  font-size: 12px;
  font-weight: normal;
  vertical-align: middle;
}
```

- [ ] **Step 2: Create `index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NegKeeper — Negative Keyword Cleaner</title>
  <link rel="stylesheet" href="css/style.css" />
</head>
<body>
  <nav class="navbar">
    <a class="navbar__brand" href="index.html">NegKeeper</a>
    <div class="navbar__links">
      <a class="navbar__link navbar__link--active" href="index.html">Clean</a>
      <a class="navbar__link" href="compare.html">Compare</a>
      <button class="navbar__history-btn" id="history-toggle" type="button">History</button>
    </div>
  </nav>

  <main class="layout layout--split">
    <section class="panel">
      <h2>Input</h2>
      <textarea id="input-box" placeholder="Paste one keyword per line"></textarea>
      <div class="match-type-group">
        <label><input type="radio" name="match-type" value="broad" checked /> Broad</label>
        <label><input type="radio" name="match-type" value="phrase" /> Phrase</label>
        <label><input type="radio" name="match-type" value="exact" /> Exact</label>
      </div>
      <button class="btn-primary" id="clean-btn" type="button">Clean Up</button>
      <button class="btn-secondary" id="clear-btn" type="button">Clear</button>
    </section>

    <section class="panel">
      <h2>Output <span class="badge" id="result-count"></span></h2>
      <textarea id="output-box" class="output-box" readonly></textarea>
      <button class="btn-secondary" id="copy-btn" type="button">Copy</button>
      <select id="download-format">
        <option value="txt">.txt</option>
        <option value="csv">.csv</option>
      </select>
      <button class="btn-secondary" id="download-btn" type="button">Download</button>
    </section>
  </main>

  <aside id="history-drawer" class="history-drawer" hidden></aside>
</body>
</html>
```

- [ ] **Step 3: Create `compare.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>NegKeeper — Compare Lists</title>
  <link rel="stylesheet" href="css/style.css" />
</head>
<body>
  <nav class="navbar">
    <a class="navbar__brand" href="index.html">NegKeeper</a>
    <div class="navbar__links">
      <a class="navbar__link" href="index.html">Clean</a>
      <a class="navbar__link navbar__link--active" href="compare.html">Compare</a>
      <button class="navbar__history-btn" id="history-toggle" type="button">History</button>
    </div>
  </nav>

  <main class="layout layout--split">
    <section class="panel">
      <h2>List A</h2>
      <textarea id="input-a" placeholder="Paste one keyword per line"></textarea>
    </section>
    <section class="panel">
      <h2>List B</h2>
      <textarea id="input-b" placeholder="Paste one keyword per line"></textarea>
    </section>
  </main>

  <div class="toolbar">
    <button class="btn-primary" id="compare-btn" type="button">Compare</button>
    <button class="btn-secondary" id="merge-btn" type="button">Merge &amp; Dedupe</button>
  </div>

  <main class="layout layout--triple" id="result-columns">
    <section class="panel">
      <h2>Common <span class="badge" id="common-count">0</span></h2>
      <textarea id="common-output" class="output-box" readonly></textarea>
      <button class="btn-secondary" data-copy-target="common-output">Copy</button>
      <button class="btn-secondary" data-download-target="common-output" data-download-name="common">Download</button>
    </section>
    <section class="panel">
      <h2>Only in A <span class="badge" id="only-a-count">0</span></h2>
      <textarea id="only-a-output" class="output-box" readonly></textarea>
      <button class="btn-secondary" data-copy-target="only-a-output">Copy</button>
      <button class="btn-secondary" data-download-target="only-a-output" data-download-name="only-a">Download</button>
    </section>
    <section class="panel">
      <h2>Only in B <span class="badge" id="only-b-count">0</span></h2>
      <textarea id="only-b-output" class="output-box" readonly></textarea>
      <button class="btn-secondary" data-copy-target="only-b-output">Copy</button>
      <button class="btn-secondary" data-download-target="only-b-output" data-download-name="only-b">Download</button>
    </section>
  </main>

  <main class="layout" id="merge-section" hidden>
    <section class="panel">
      <h2>Merged &amp; Deduped <span class="badge" id="merge-count">0</span></h2>
      <textarea id="merge-output" class="output-box" readonly></textarea>
      <button class="btn-secondary" data-copy-target="merge-output">Copy</button>
      <button class="btn-secondary" data-download-target="merge-output" data-download-name="merged">Download</button>
    </section>
  </main>

  <aside id="history-drawer" class="history-drawer" hidden></aside>
</body>
</html>
```

- [ ] **Step 4: Manually verify the scaffold in a browser**

Run: `python3 -m http.server 8000` from the `NegKeeper/` directory, then open `http://localhost:8000/index.html` and `http://localhost:8000/compare.html`.

Expected:
- Both pages load with no console errors (script tags don't exist yet, so none are expected).
- Top nav shows "NegKeeper" brand, "Clean"/"Compare" links (correct one bold/underlined per page), and a "History" button.
- `index.html` shows a two-column layout (Input / Output) on a wide window; `compare.html` shows List A / List B side by side, then a toolbar, then three empty result columns.
- Resizing the browser below 768px wide collapses all multi-column layouts to a single stacked column.

- [ ] **Step 5: Commit**

```bash
git add index.html compare.html css/style.css
git commit -m "feat: scaffold NegKeeper page shells, nav, and base styles"
```

---

## Task 2: `keyword-utils.js` — symbol parsing and match-type formatting

**Files:**
- Create: `package.json`
- Create: `js/keyword-utils.js`
- Test: `js/keyword-utils.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `MATCH_TYPES = { BROAD: 'broad', PHRASE: 'phrase', EXACT: 'exact' }`, `parseKeyword(raw: string) -> { matchType: string, coreWord: string }`, `applyMatchType(coreWord: string, matchType: string) -> string`. Later tasks (3, 4) import all three from `./keyword-utils.js`.

- [ ] **Step 1: Create `package.json` so Node treats `.js` files as ES modules**

```json
{
  "name": "negkeeper",
  "private": true,
  "type": "module"
}
```

- [ ] **Step 2: Write the failing test file `js/keyword-utils.test.js`**

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseKeyword, applyMatchType, MATCH_TYPES } from './keyword-utils.js';

test('parseKeyword detects exact match brackets', () => {
  assert.deepEqual(parseKeyword('[running shoes]'), { matchType: MATCH_TYPES.EXACT, coreWord: 'running shoes' });
});

test('parseKeyword detects phrase match quotes', () => {
  assert.deepEqual(parseKeyword('"running shoes"'), { matchType: MATCH_TYPES.PHRASE, coreWord: 'running shoes' });
});

test('parseKeyword defaults to broad match', () => {
  assert.deepEqual(parseKeyword('running shoes'), { matchType: MATCH_TYPES.BROAD, coreWord: 'running shoes' });
});

test('parseKeyword trims whitespace inside symbols', () => {
  assert.deepEqual(parseKeyword('[ running shoes ]'), { matchType: MATCH_TYPES.EXACT, coreWord: 'running shoes' });
});

test('applyMatchType wraps in brackets for exact', () => {
  assert.equal(applyMatchType('running shoes', MATCH_TYPES.EXACT), '[running shoes]');
});

test('applyMatchType wraps in quotes for phrase', () => {
  assert.equal(applyMatchType('running shoes', MATCH_TYPES.PHRASE), '"running shoes"');
});

test('applyMatchType leaves broad match untouched', () => {
  assert.equal(applyMatchType('running shoes', MATCH_TYPES.BROAD), 'running shoes');
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `node --test js/keyword-utils.test.js`
Expected: FAIL — `js/keyword-utils.js` does not exist yet (module not found).

- [ ] **Step 4: Create `js/keyword-utils.js` with the minimal implementation**

```js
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
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `node --test js/keyword-utils.test.js`
Expected: PASS — 7 tests, 0 failures.

- [ ] **Step 6: Commit**

```bash
git add package.json js/keyword-utils.js js/keyword-utils.test.js
git commit -m "feat: add keyword parsing and match-type formatting"
```

---

## Task 3: `keyword-utils.js` — normalization and cleanup/dedup

**Files:**
- Modify: `js/keyword-utils.js` (append after Task 2's code)
- Modify: `js/keyword-utils.test.js` (append after Task 2's tests)

**Interfaces:**
- Consumes: `parseKeyword`, `applyMatchType`, `MATCH_TYPES` from Task 2 (same file).
- Produces: `normalizeKey(raw: string) -> string`, `cleanKeywords(rawText: string, targetMatchType: string) -> { keywords: string[], originalCount: number, dedupedCount: number }`. Task 4 and Task 8 (`clean.js`) import these.

- [ ] **Step 1: Append failing tests to `js/keyword-utils.test.js`**

Replace the existing import line at the top of the file with:

```js
import { parseKeyword, applyMatchType, MATCH_TYPES, normalizeKey, cleanKeywords } from './keyword-utils.js';
```

Then append these tests at the end of the file:

```js
test('normalizeKey ignores case, symbols, and extra spaces', () => {
  assert.equal(normalizeKey('Running Shoes'), 'running shoes');
  assert.equal(normalizeKey('[running  shoes]'), 'running shoes');
  assert.equal(normalizeKey('"RUNNING   SHOES"'), 'running shoes');
});

test('cleanKeywords removes duplicates ignoring case and symbols', () => {
  const input = 'Running Shoes\n[running shoes]\n"RUNNING SHOES"\nrunning boots';
  const result = cleanKeywords(input, MATCH_TYPES.BROAD);
  assert.deepEqual(result.keywords, ['Running Shoes', 'running boots']);
  assert.equal(result.originalCount, 4);
  assert.equal(result.dedupedCount, 2);
});

test('cleanKeywords applies the target match type to all output', () => {
  const input = 'shoes\nboots';
  const result = cleanKeywords(input, MATCH_TYPES.EXACT);
  assert.deepEqual(result.keywords, ['[shoes]', '[boots]']);
});

test('cleanKeywords strips old symbols before applying new ones', () => {
  const input = '[shoes]\n"boots"';
  const result = cleanKeywords(input, MATCH_TYPES.PHRASE);
  assert.deepEqual(result.keywords, ['"shoes"', '"boots"']);
});

test('cleanKeywords drops empty lines and symbol-only lines', () => {
  const input = 'shoes\n\n   \n[]\nboots';
  const result = cleanKeywords(input, MATCH_TYPES.BROAD);
  assert.deepEqual(result.keywords, ['shoes', 'boots']);
  assert.equal(result.originalCount, 2);
});

test('cleanKeywords preserves first-occurrence order', () => {
  const input = 'zebra\napple\nzebra\nmango';
  const result = cleanKeywords(input, MATCH_TYPES.BROAD);
  assert.deepEqual(result.keywords, ['zebra', 'apple', 'mango']);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/keyword-utils.test.js`
Expected: FAIL — `normalizeKey` / `cleanKeywords` are not exported yet.

- [ ] **Step 3: Append the implementation to `js/keyword-utils.js`**

```js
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
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/keyword-utils.test.js`
Expected: PASS — 13 tests, 0 failures.

- [ ] **Step 5: Commit**

```bash
git add js/keyword-utils.js js/keyword-utils.test.js
git commit -m "feat: add keyword normalization and cleanup/dedup"
```

---

## Task 4: `keyword-utils.js` — list comparison and merge/dedupe

**Files:**
- Modify: `js/keyword-utils.js` (append after Task 3's code)
- Modify: `js/keyword-utils.test.js` (append after Task 3's tests)

**Interfaces:**
- Consumes: `parseKeyword`, `normalizeKey` from Tasks 2–3 (same file).
- Produces: `compareKeywordLists(rawTextA: string, rawTextB: string) -> { common: string[], onlyA: string[], onlyB: string[] }`, `mergeDedupe(rawTextA: string, rawTextB: string) -> string[]`. Task 9 (`compare.js`) imports these.

- [ ] **Step 1: Append failing tests to `js/keyword-utils.test.js`**

Replace the existing import line at the top of the file with:

```js
import { parseKeyword, applyMatchType, MATCH_TYPES, normalizeKey, cleanKeywords, compareKeywordLists, mergeDedupe } from './keyword-utils.js';
```

Append these tests at the end of the file:

```js
test('compareKeywordLists finds common and unique items ignoring case/symbols', () => {
  const listA = 'Shoes\nBoots\nSandals';
  const listB = '[shoes]\n"socks"\nboots';
  const result = compareKeywordLists(listA, listB);
  assert.deepEqual(result.common, ['Shoes', 'Boots']);
  assert.deepEqual(result.onlyA, ['Sandals']);
  assert.deepEqual(result.onlyB, ['"socks"']);
});

test('compareKeywordLists handles an empty list', () => {
  const result = compareKeywordLists('', 'shoes');
  assert.deepEqual(result.common, []);
  assert.deepEqual(result.onlyA, []);
  assert.deepEqual(result.onlyB, ['shoes']);
});

test('mergeDedupe combines both lists, preferring list A display text on overlap', () => {
  const listA = 'Shoes\nSandals';
  const listB = '[shoes]\nBoots';
  const merged = mergeDedupe(listA, listB);
  assert.deepEqual(merged, ['Shoes', 'Sandals', 'Boots']);
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/keyword-utils.test.js`
Expected: FAIL — `compareKeywordLists` / `mergeDedupe` are not exported yet.

- [ ] **Step 3: Append the implementation to `js/keyword-utils.js`**

```js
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
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/keyword-utils.test.js`
Expected: PASS — 16 tests, 0 failures.

- [ ] **Step 5: Commit**

```bash
git add js/keyword-utils.js js/keyword-utils.test.js
git commit -m "feat: add list comparison and merge/dedupe"
```

---

## Task 5: `history-store.js` — pure history-list reducers

**Files:**
- Create: `js/history-store.js`
- Test: `js/history-store.test.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `HISTORY_MAX_ENTRIES = 20`, `addHistoryEntry(entries: object[], newEntry: object) -> object[]`, `removeHistoryEntry(entries: object[], id: string) -> object[]`, `clearHistoryEntries() -> []`. Task 7 (`history.js`) imports all four.

- [ ] **Step 1: Write the failing test file `js/history-store.test.js`**

```js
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
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test js/history-store.test.js`
Expected: FAIL — `js/history-store.js` does not exist yet.

- [ ] **Step 3: Create `js/history-store.js`**

```js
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
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `node --test js/history-store.test.js`
Expected: PASS — 4 tests, 0 failures.

- [ ] **Step 5: Commit**

```bash
git add js/history-store.js js/history-store.test.js
git commit -m "feat: add pure history-list reducers"
```

---

## Task 6: `clipboard.js` and `download.js` — browser utility wrappers

**Files:**
- Create: `js/clipboard.js`
- Create: `js/download.js`

**Interfaces:**
- Consumes: nothing.
- Produces: `copyText(text: string) -> Promise<boolean>` and `downloadKeywords(keywords: string[], format: 'txt'|'csv', filenamePrefix?: string) -> void`. Tasks 8 and 9 import both.

These wrap browser-only APIs (`navigator.clipboard`, `Blob`, `URL.createObjectURL`) that have no meaningful behavior under Node, so this task is verified manually in a browser rather than with `node --test`.

- [ ] **Step 1: Create `js/clipboard.js`**

```js
export async function copyText(text) {
  if (!navigator.clipboard || !window.isSecureContext) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
```

- [ ] **Step 2: Create `js/download.js`**

```js
export function downloadKeywords(keywords, format, filenamePrefix = 'negkeeper-keywords') {
  const content = keywords.join('\n');
  const mimeType = format === 'csv' ? 'text/csv' : 'text/plain';
  const filename = `${filenamePrefix}.${format}`;

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
```

- [ ] **Step 3: Manually verify with a throwaway test page**

Create a temporary `scratch-test.html` in the project root (do not commit it):

```html
<!DOCTYPE html>
<html><body>
<button id="copy">Copy "hello world"</button>
<button id="download">Download sample.txt</button>
<script type="module">
  import { copyText } from './js/clipboard.js';
  import { downloadKeywords } from './js/download.js';
  document.getElementById('copy').onclick = async () => {
    alert(await copyText('hello world') ? 'copied' : 'failed');
  };
  document.getElementById('download').onclick = () => {
    downloadKeywords(['alpha', 'beta'], 'txt', 'sample');
  };
</script>
</body></html>
```

Run: `python3 -m http.server 8000`, open `http://localhost:8000/scratch-test.html`.

Expected:
- Clicking "Copy" then pasting into another field yields `hello world`.
- Clicking "Download" saves a file named `sample.txt` containing `alpha\nbeta`.

Delete `scratch-test.html` after verifying (`rm scratch-test.html`) — it is scaffolding for this step only, not part of the shipped app.

- [ ] **Step 4: Commit**

```bash
git add js/clipboard.js js/download.js
git commit -m "feat: add clipboard copy and file download utilities"
```

---

## Task 7: `history.js` — localStorage-backed history drawer

**Files:**
- Create: `js/history.js`
- Modify: `css/style.css` (append drawer styles)

**Interfaces:**
- Consumes: `addHistoryEntry`, `removeHistoryEntry`, `clearHistoryEntries` from `js/history-store.js` (Task 5); DOM ids `#history-toggle` and `#history-drawer` from Task 1 (present on both pages).
- Produces: `loadHistory() -> object[]|null` (null means storage unavailable), `recordCleanResult({ matchType, keywords, dedupedCount }) -> object[]|null`, `initHistoryDrawer({ onLoad?: (entry) => void }) -> void`. Task 8 imports `recordCleanResult` and `initHistoryDrawer`; Task 9 imports only `initHistoryDrawer`.

This task is DOM- and `localStorage`-dependent, so it is verified manually per the spec's history checklist rather than with `node --test`.

- [ ] **Step 1: Create `js/history.js`**

```js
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
```

- [ ] **Step 2: Append drawer styles to `css/style.css`**

```css
.history-drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  width: 320px;
  background: var(--color-surface);
  border-left: 1px solid var(--color-border);
  padding: 16px;
  overflow-y: auto;
  box-shadow: -2px 0 8px rgba(0, 0, 0, 0.06);
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.history-header button {
  background: none;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  padding: 2px 8px;
}

.history-list {
  list-style: none;
  padding: 0;
  margin: 12px 0 0;
}

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid var(--color-border);
  font-size: 13px;
  gap: 8px;
}

.history-item__actions button {
  background: none;
  border: none;
  color: var(--color-primary);
  cursor: pointer;
  padding: 2px 4px;
  font-size: 12px;
}

.history-empty,
.history-warning {
  color: var(--color-text-muted);
  font-size: 13px;
}

@media (max-width: 767px) {
  .history-drawer {
    top: auto;
    left: 0;
    right: 0;
    width: auto;
    height: 60vh;
    border-left: none;
    border-top: 1px solid var(--color-border);
  }
}
```

- [ ] **Step 3: Manually verify with a throwaway test page**

Create a temporary `scratch-test.html` in the project root (do not commit it):

```html
<!DOCTYPE html>
<html><body>
<nav><button id="history-toggle" type="button">History</button></nav>
<aside id="history-drawer" hidden></aside>
<script type="module">
  import { recordCleanResult, initHistoryDrawer } from './js/history.js';
  initHistoryDrawer({ onLoad: (entry) => alert('loaded: ' + entry.keywords.join(', ')) });
  window.recordCleanResult = recordCleanResult;
</script>
</body></html>
```

Run: `python3 -m http.server 8000`, open `http://localhost:8000/scratch-test.html`, then in the browser console:

```js
recordCleanResult({ matchType: 'broad', keywords: ['a', 'b'], dedupedCount: 1 });
```

Expected, checked against the spec's history checklist:
- Clicking "History" opens the drawer and shows the entry just recorded (label shows `broad · 2 kw · <timestamp>`).
- Calling `recordCleanResult` 21 times in a row (loop it in the console) leaves exactly 20 entries, with the oldest evicted.
- Clicking "Load" on an entry triggers the `onLoad` callback (the alert fires) — confirms the callback wiring works.
- Clicking "Delete" removes that entry from the drawer immediately.
- Clicking "Clear All" prompts a confirm dialog; confirming empties the list, shown as "No history yet."
- Reloading the page and reopening the drawer shows the same entries (persisted via `localStorage`).

Delete `scratch-test.html` after verifying (`rm scratch-test.html`).

- [ ] **Step 4: Commit**

```bash
git add js/history.js css/style.css
git commit -m "feat: add localStorage-backed history drawer"
```

---

## Task 8: Wire up the cleanup page (`index.html`)

**Files:**
- Create: `js/clean.js`
- Modify: `index.html` (add script tag before `</body>`)
- Modify: `css/style.css` (append match-type-group styles)

**Interfaces:**
- Consumes: `cleanKeywords` (Task 3), `copyText` (Task 6), `downloadKeywords` (Task 6), `recordCleanResult` + `initHistoryDrawer` (Task 7), DOM ids from Task 1: `#input-box`, `input[name="match-type"]`, `#clean-btn`, `#clear-btn`, `#output-box`, `#result-count`, `#copy-btn`, `#download-format`, `#download-btn`.
- Produces: nothing consumed by later tasks (leaf page controller).

- [ ] **Step 1: Create `js/clean.js`**

```js
import { cleanKeywords } from './keyword-utils.js';
import { copyText } from './clipboard.js';
import { downloadKeywords } from './download.js';
import { recordCleanResult, initHistoryDrawer } from './history.js';

const inputBox = document.getElementById('input-box');
const outputBox = document.getElementById('output-box');
const cleanBtn = document.getElementById('clean-btn');
const clearBtn = document.getElementById('clear-btn');
const copyBtn = document.getElementById('copy-btn');
const downloadBtn = document.getElementById('download-btn');
const downloadFormat = document.getElementById('download-format');
const resultCount = document.getElementById('result-count');

function getSelectedMatchType() {
  return document.querySelector('input[name="match-type"]:checked').value;
}

cleanBtn.addEventListener('click', () => {
  const rawText = inputBox.value;
  if (rawText.trim() === '') {
    resultCount.textContent = 'Paste some keywords first';
    return;
  }
  const matchType = getSelectedMatchType();
  const { keywords, dedupedCount } = cleanKeywords(rawText, matchType);
  outputBox.value = keywords.join('\n');
  resultCount.textContent = `${keywords.length} kept, ${dedupedCount} duplicates removed`;
  recordCleanResult({ matchType, keywords, dedupedCount });
});

clearBtn.addEventListener('click', () => {
  inputBox.value = '';
  outputBox.value = '';
  resultCount.textContent = '';
});

copyBtn.addEventListener('click', async () => {
  const ok = await copyText(outputBox.value);
  copyBtn.textContent = ok ? 'Copied!' : 'Copy failed — select manually';
  setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1500);
});

downloadBtn.addEventListener('click', () => {
  const keywords = outputBox.value.split('\n').filter((line) => line.trim() !== '');
  downloadKeywords(keywords, downloadFormat.value);
});

initHistoryDrawer({
  onLoad: (entry) => {
    outputBox.value = entry.keywords.join('\n');
  },
});
```

- [ ] **Step 2: Add the script tag to `index.html`**

In `index.html`, replace:

```html
  <aside id="history-drawer" class="history-drawer" hidden></aside>
</body>
</html>
```

with:

```html
  <aside id="history-drawer" class="history-drawer" hidden></aside>

  <script type="module" src="js/clean.js"></script>
</body>
</html>
```

- [ ] **Step 3: Append match-type-group styles to `css/style.css`**

```css
.match-type-group {
  display: flex;
  gap: 12px;
  margin: 8px 0;
  font-size: 13px;
}
```

- [ ] **Step 4: Manually verify against the spec's cleanup checklist**

Run: `python3 -m http.server 8000` from `NegKeeper/`, open `http://localhost:8000/index.html`.

Paste this into the input box:

```
Running Shoes
running shoes
[RUNNING SHOES]
running boots

   
```

Expected, checked one at a time:
- With "Broad" selected and clicking "Clean Up": output is `Running Shoes` then `running boots` (2 lines), badge reads "2 kept, 1 duplicates removed".
- Switching to "Exact" and clicking "Clean Up" again: output becomes `[Running Shoes]` / `[running boots]` (old brackets not doubled).
- Switching to "Phrase" and clicking "Clean Up": output becomes `"Running Shoes"` / `"running boots"`.
- Clicking "Clear": both boxes empty, badge cleared.
- Clicking "Clean Up" with an empty input box: badge shows "Paste some keywords first", no crash.
- Clicking "Copy" after a successful clean: browser clipboard contains the output text (paste elsewhere to confirm); button briefly shows "Copied!".
- Selecting ".csv" then "Download": a file downloads containing only the keyword lines, no header row.
- Opening the "History" drawer after a clean shows a new entry with the correct match type and count; clicking "Load" on it repopulates the output box.

- [ ] **Step 5: Commit**

```bash
git add js/clean.js index.html css/style.css
git commit -m "feat: wire up the cleanup page end-to-end"
```

---

## Task 9: Wire up the compare page (`compare.html`)

**Files:**
- Create: `js/compare.js`
- Modify: `compare.html` (add script tag before `</body>`)
- Modify: `css/style.css` (append toolbar styles)

**Interfaces:**
- Consumes: `compareKeywordLists` + `mergeDedupe` (Task 4), `copyText` (Task 6), `downloadKeywords` (Task 6), `initHistoryDrawer` (Task 7), DOM ids from Task 1: `#input-a`, `#input-b`, `#compare-btn`, `#merge-btn`, `#merge-section`, `#common-output`/`#common-count`, `#only-a-output`/`#only-a-count`, `#only-b-output`/`#only-b-count`, `#merge-output`/`#merge-count`, `button[data-copy-target]`, `button[data-download-target][data-download-name]`.
- Produces: nothing consumed by later tasks (leaf page controller).

- [ ] **Step 1: Create `js/compare.js`**

```js
import { compareKeywordLists, mergeDedupe } from './keyword-utils.js';
import { copyText } from './clipboard.js';
import { downloadKeywords } from './download.js';
import { initHistoryDrawer } from './history.js';

const inputA = document.getElementById('input-a');
const inputB = document.getElementById('input-b');
const compareBtn = document.getElementById('compare-btn');
const mergeBtn = document.getElementById('merge-btn');
const mergeSection = document.getElementById('merge-section');

const outputs = {
  common: document.getElementById('common-output'),
  'only-a': document.getElementById('only-a-output'),
  'only-b': document.getElementById('only-b-output'),
  merge: document.getElementById('merge-output'),
};
const counts = {
  common: document.getElementById('common-count'),
  'only-a': document.getElementById('only-a-count'),
  'only-b': document.getElementById('only-b-count'),
  merge: document.getElementById('merge-count'),
};

function renderColumn(key, items, emptyLabel) {
  outputs[key].value = items.join('\n');
  outputs[key].placeholder = items.length ? '' : emptyLabel;
  counts[key].textContent = String(items.length);
}

compareBtn.addEventListener('click', () => {
  const { common, onlyA, onlyB } = compareKeywordLists(inputA.value, inputB.value);
  renderColumn('common', common, 'No common items');
  renderColumn('only-a', onlyA, 'No items unique to A');
  renderColumn('only-b', onlyB, 'No items unique to B');
});

mergeBtn.addEventListener('click', () => {
  const merged = mergeDedupe(inputA.value, inputB.value);
  renderColumn('merge', merged, 'Nothing to merge');
  mergeSection.hidden = false;
});

document.querySelectorAll('[data-copy-target]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const target = document.getElementById(btn.dataset.copyTarget);
    const ok = await copyText(target.value);
    btn.textContent = ok ? 'Copied!' : 'Copy failed';
    setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
  });
});

document.querySelectorAll('[data-download-target]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = document.getElementById(btn.dataset.downloadTarget);
    const keywords = target.value.split('\n').filter((line) => line.trim() !== '');
    downloadKeywords(keywords, 'txt', btn.dataset.downloadName);
  });
});

initHistoryDrawer({});
```

- [ ] **Step 2: Add the script tag to `compare.html`**

In `compare.html`, replace:

```html
  <aside id="history-drawer" class="history-drawer" hidden></aside>
</body>
</html>
```

with:

```html
  <aside id="history-drawer" class="history-drawer" hidden></aside>

  <script type="module" src="js/compare.js"></script>
</body>
</html>
```

- [ ] **Step 3: Append toolbar styles to `css/style.css`**

```css
.toolbar {
  display: flex;
  gap: 12px;
  padding: 0 16px 16px;
  max-width: 1200px;
  margin: 0 auto;
}
```

- [ ] **Step 4: Manually verify against the spec's compare checklist**

Run: `python3 -m http.server 8000` from `NegKeeper/`, open `http://localhost:8000/compare.html`.

Paste into List A:
```
Shoes
Boots
Sandals
```
Paste into List B:
```
[shoes]
"socks"
boots
```

Expected, checked one at a time:
- Clicking "Compare": "Common (2)" shows `Shoes` / `Boots`; "Only in A (1)" shows `Sandals`; "Only in B (1)" shows `"socks"`.
- Clearing both inputs to empty and clicking "Compare" again: all three columns show their empty-state placeholder text ("No common items", etc.) instead of blank boxes.
- Re-pasting the original lists, clicking "Compare", then clicking "Merge & Dedupe": a fourth "Merged & Deduped (3)" column appears showing `Shoes`, `Sandals`, `Boots`.
- Clicking "Copy" next to "Only in A" copies only that column's text (paste elsewhere to confirm it isn't the full merged list).
- Clicking "Download" next to "Common" downloads a file named `common.txt` containing just `Shoes` and `Boots`, one per line, no header.
- Opening the "History" drawer on this page: it does not gain a new entry after clicking "Compare" or "Merge & Dedupe" (compare results are never saved to history), though any prior cleanup-page history is still visible here since both pages share the same drawer/storage.

- [ ] **Step 5: Commit**

```bash
git add js/compare.js compare.html css/style.css
git commit -m "feat: wire up the compare page end-to-end"
```

---

## Task 10: Cross-page responsive and deployment verification

**Files:** none (verification only).

**Interfaces:**
- Consumes: the full app from Tasks 1–9.
- Produces: nothing (final acceptance pass).

- [ ] **Step 1: Run the full unit-test suite**

Run: `node --test js/keyword-utils.test.js js/history-store.test.js`
Expected: PASS — 20 tests total (16 from `keyword-utils.test.js` + 4 from `history-store.test.js`), 0 failures.

- [ ] **Step 2: Verify responsive behavior at the 768px breakpoint**

Run: `python3 -m http.server 8000`, open `http://localhost:8000/index.html` and `http://localhost:8000/compare.html` with the browser dev tools device toolbar (or by resizing the window) at widths both above and below 768px.

Expected:
- Above 768px: `index.html` shows Input/Output side by side; `compare.html` shows List A/B side by side and the three (or four) result columns side by side.
- Below 768px: every multi-column layout on both pages stacks into a single column.
- Below 768px, opening the "History" drawer shows it as a bottom sheet (anchored to the bottom of the viewport, full width) rather than a right-side panel.

- [ ] **Step 3: Verify no build step is required for GitHub Pages**

Run, from the `NegKeeper/` directory:

```bash
git ls-files
```

Expected: the tracked file list is exactly `index.html`, `compare.html`, `css/style.css`, `js/*.js` (including `*.test.js`), `package.json`, and the `docs/superpowers/` spec/plan files — no `node_modules/`, no bundler config, no `.env`. This confirms the entire app is static files that GitHub Pages can serve as-is (test files and `package.json` are harmless dev-only artifacts that the browser never loads).

- [ ] **Step 4: Final full-app smoke test**

On `index.html`: paste 5 keywords with 1 duplicate, clean with "Phrase" selected, copy the output, download as `.csv`, confirm a history entry appears.

On `compare.html`: paste two overlapping lists, compare, merge & dedupe, download the merged column.

Expected: every action from both checklists in Tasks 8 and 9 still works after all the CSS/JS accumulated across tasks — no console errors in the browser dev tools on either page.

- [ ] **Step 5: Commit (if any fixes were made during verification)**

```bash
git add -A
git commit -m "chore: fix issues found during cross-page verification"
```

If no fixes were needed, skip this step — there is nothing to commit.
