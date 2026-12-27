import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createTrace, traceEnd } from '../sim/trace.js';
import { timeScale } from '../ui/timescale.js';

const OPTIONS = { px: 10, row: 30, maxGap: 100, maxHeight: 1000 };
const traceOf = (...list) => {
  const trace = createTrace({});
  for (const [kind, tDep, tArr] of list) trace.transmissions.push({ kind, tDep, tArr, lost: false });
  trace.end = traceEnd(trace);
  return trace;
};
const drop = (scale, tx) => scale.y(tx.tArr) - scale.y(tx.tDep);

test('timescale: linear at the scale asked for when there is room', () => {
  const scale = timeScale(traceOf(['data', 0, 4], ['ack', 4, 8]), OPTIONS);
  assert.equal(scale.px, 10);
  assert.equal(scale.y(6), 60);
  assert.deepEqual(scale.breaks, []);
});

test('timescale: it grows so that departures of a kind, any kind, are a row apart', () => {
  const scale = timeScale(traceOf(['syn', 0, 4], ['syn', 1, 5], ['ack', 1.5, 5.5]), OPTIONS);
  assert.equal(scale.y(1) - scale.y(0), 30);
});

test('timescale: a long idle stretch is compressed, with a break', () => {
  const scale = timeScale(traceOf(['data', 0, 4], ['data', 54, 58]), OPTIONS);
  assert.deepEqual(scale.breaks, [{ t0: 4, t1: 54, y: 90 }]);
  assert.equal(scale.y(54) - scale.y(4), 100);
});

test('timescale: `times` are drawn too, so a stretch is not idle across them', () => {
  const scale = timeScale(traceOf(['data', 0, 4], ['data', 20, 24]), { ...OPTIONS, times: [12] });
  assert.deepEqual(scale.breaks, []);
});

test('timescale: arrows are compressed only when too tall, and stay parallel', () => {
  const trace = traceOf(['data', 0, 500], ['data', 3, 503], ['ack', 500, 900], ['ack', 503, 903]);
  const tall = timeScale(trace, { ...OPTIONS, maxHeight: 1e6 });
  assert.equal(tall.y(trace.end), 9030);
  const scale = timeScale(trace, OPTIONS);
  assert.ok(scale.y(trace.end) < 1000);
  const [d1, d2, a1, a2] = trace.transmissions.map(tx => drop(scale, tx));
  assert.ok(Math.abs(d1 - d2) < 1e-9);
  assert.ok(Math.abs(a1 - a2) < 1e-9);
  for (const t of [0, 100, 501, 700, trace.end])
    assert.ok(Math.abs(scale.time(scale.y(t)) - t) < 1e-6, `${t}`);
});
