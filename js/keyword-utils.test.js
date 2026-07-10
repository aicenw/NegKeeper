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
