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
