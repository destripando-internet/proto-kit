import { test } from 'node:test';
import assert from 'node:assert/strict';

import { Engine } from '../sim/engine.js';
import { Channel } from '../sim/channel.js';
import { createLosses } from '../sim/losses.js';
import { createTrace, eventTimes, traceEnd } from '../sim/trace.js';

function run(forced) {
  const engine = new Engine();
  const trace = createTrace({ name: 'test' }, { deliveries: [] });
  const channel = new Channel({ engine, trace, losses: createLosses({ forced }) });
  const arrived = [];
  for (const [key, tDep] of [['m1', 0], ['m2', 1]])
    channel.send({ key, kind: 'data', tDep, tArr: tDep + 4 }, tx =>
      arrived.push(`${tx.key}@${engine.now()} in flight: ${channel.inFlight}`));
  const inFlight = channel.inFlight;
  engine.run();
  return { trace, channel, arrived, inFlight };
}

test('channel: every transmission is recorded and arrives at its time', () => {
  const { trace, channel, arrived, inFlight } = run([]);
  assert.equal(inFlight, 2);
  assert.deepEqual(arrived, ['m1@4 in flight: 1', 'm2@5 in flight: 0']);
  assert.equal(channel.lossCount, 0);
  assert.deepEqual(trace.transmissions[0], { key: 'm1', kind: 'data', tDep: 0, tArr: 4, lost: false, forced: false });
});

test('channel: a lost transmission is recorded and never arrives', () => {
  const { trace, channel, arrived, inFlight } = run(['m2']);
  assert.equal(inFlight, 1);
  assert.deepEqual(arrived, ['m1@4 in flight: 0']);
  assert.equal(channel.lossCount, 1);
  assert.deepEqual(trace.transmissions.map(tx => [tx.lost, tx.forced]), [[false, false], [true, true]]);
});

test('trace: the end and the steps count a lost transmission half-way', () => {
  const { trace } = run(['m2']);
  assert.equal(traceEnd(trace), 4);
  assert.equal(traceEnd(trace, 9), 9);
  trace.timers.push({ tStart: 0, tEnd: 3.5 }, { tStart: 2, tEnd: null });
  trace.end = traceEnd(trace);
  assert.deepEqual(eventTimes(trace), [0, 1, 2, 3, 3.5, 4]);
});

test('trace: with nothing in it, it ends at 0', () => {
  const trace = createTrace({}, { loop: null });
  assert.equal(traceEnd(trace), 0);
  assert.equal(trace.loop, null);
  assert.deepEqual(eventTimes(trace), [0]);
});
