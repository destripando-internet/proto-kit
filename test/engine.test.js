import { test } from 'node:test';
import assert from 'node:assert/strict';

import { Engine, instant } from '../sim/engine.js';

test('engine: events run by time, then by rank, then in insertion order', () => {
  const engine = new Engine();
  const log = [];
  const add = (t, name, rank) => engine.schedule(t, () => log.push(`${name}@${engine.now()}`), rank);
  add(2, 'late');
  add(1, 'timer', 2);
  add(1, 'first');
  add(1, 'second');
  engine.run();
  assert.deepEqual(log, ['first@1', 'second@1', 'timer@1', 'late@2']);
});

test('engine: a cancelled event does not run, and events can schedule others', () => {
  const engine = new Engine();
  const log = [];
  const timer = engine.schedule(5, () => log.push('timer'));
  engine.schedule(1, () => {
    engine.cancel(timer);
    engine.schedule(engine.now() + 1, () => log.push('next'));
  });
  engine.run();
  assert.deepEqual(log, ['next']);
  assert.equal(engine.now(), 2);
});

test('engine: run(until) leaves the later events pending; stop() drops them', () => {
  const engine = new Engine();
  const log = [];
  for (const t of [1, 2, 3, 4]) engine.schedule(t, () => { log.push(t); if (t === 3) engine.stop(); });
  engine.run(2);
  assert.deepEqual(log, [1, 2]);
  engine.run();
  assert.deepEqual(log, [1, 2, 3]);
});

test('engine: sums that should give the same instant do', () => {
  assert.notEqual(0.1 + 0.2, 0.3);
  assert.equal(instant(0.1 + 0.2), instant(0.3));
});
