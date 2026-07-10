import test from 'node:test';
import assert from 'node:assert/strict';
import { parseKeyword, applyMatchType, MATCH_TYPES, normalizeKey, cleanKeywords, compareKeywordLists, mergeDedupe } from './keyword-utils.js';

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
