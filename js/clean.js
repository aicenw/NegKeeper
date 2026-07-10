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
