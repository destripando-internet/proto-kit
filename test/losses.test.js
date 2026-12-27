import { test } from 'node:test';
import assert from 'node:assert/strict';

import { chance } from '../sim/rng.js';
import { createLosses, formatLosses, parseLosses, toggleLoss, toLossMap } from '../sim/losses.js';

const KEYS = Array.from({ length: 2000 }, (_, i) => `d${i}.1`);

test('rng: the same seed and key give the same value, in [0, 1), and others differ', () => {
  assert.equal(chance(1, 'd1.1'), chance(1, 'd1.1'));
  assert.notEqual(chance(1, 'd1.1'), chance(2, 'd1.1'));
  assert.notEqual(chance(1, 'd1.1'), chance(1, 'd1.2'));
  assert.ok(KEYS.every(k => chance(1, k) >= 0 && chance(1, k) < 1));
});

test('losses: the share of random losses is close to the rate', () => {
  const { isLost } = createLosses({ rate: 0.25 });
  const share = KEYS.filter(isLost).length / KEYS.length;
  assert.ok(Math.abs(share - 0.25) < 0.05, `${share}`);
});

test('losses: a forced one wins over chance and does not change the others', () => {
  const before = createLosses({ rate: 0.5 });
  const lost = KEYS.find(before.isLost);
  const after = createLosses({ rate: 0.5, forced: new Map([[lost, false]]) });
  assert.equal(after.isLost(lost), false);
  assert.equal(after.isForced(lost), true);
  for (const k of KEYS) if (k !== lost) assert.equal(after.isLost(k), before.isLost(k), k);
});

test('losses: a list of keys means all lost', () => {
  assert.deepEqual([...toLossMap(['a1', 'd2.1'])], [['a1', true], ['d2.1', true]]);
});

test('losses: toggling changes the fate, and toggling again goes back', () => {
  const map = new Map();
  toggleLoss(map, 'a1', false);
  assert.equal(map.get('a1'), true);
  toggleLoss(map, 'a1', true);
  assert.equal(map.has('a1'), false);
  toggleLoss(map, 'a2', true);
  assert.equal(map.get('a2'), false);
});

test('losses: the text form goes to the URL and back', () => {
  assert.equal(formatLosses(parseLosses('d1.1,-a2')), 'd1.1,-a2');
  assert.deepEqual([...parseLosses('d1.1,-a2')], [['d1.1', true], ['a2', false]]);
  for (const empty of ['', null, undefined]) assert.equal(parseLosses(empty).size, 0);
});
