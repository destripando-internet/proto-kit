import { test } from 'node:test';
import assert from 'node:assert/strict';

import { Playback, START, nextStep, prevStep, stepIndex } from '../ui/playback.js';

const TIMES = [0, 1, 4];

// A playback of 4 time units at 10 px each and 20 px per second, whose frames
// are run by hand: frame(ms).
function setup(options = {}) {
  const log = [];
  const frames = new Map();
  let id = 0;
  const p = new Playback({
    onMove: () => log.push(p.now), onRewind: () => log.push('rewind'),
    onPlaying: (on, was) => { if (on !== was) log.push(on ? 'on' : 'off'); },
    requestFrame: fn => (frames.set(++id, fn), id), cancelFrame: i => frames.delete(i),
    ...options,
  });
  p.load({ times: TIMES, end: 4, scale: { y: t => 10 * t, time: y => y / 10 }, rate: 20 });
  const frame = ms => {
    const [[i, fn]] = frames;
    frames.delete(i);
    fn(ms);
  };
  return { p, log, frames, frame };
}

test('steps: counted, next and previous', () => {
  assert.equal(stepIndex(TIMES, START), 0);
  assert.equal(stepIndex(TIMES, 0), 1);
  assert.equal(stepIndex(TIMES, 2), 2);
  assert.equal(nextStep(TIMES, 1), 4);
  assert.equal(nextStep(TIMES, 4), undefined);
  assert.equal(prevStep(TIMES, 1), 0);
  assert.equal(prevStep(TIMES, 0), undefined);
});

test('playback: step by step, forwards and backwards, within the trace', () => {
  const { p, log } = setup();
  for (let i = 0; i < 4; i++) p.next();
  for (let i = 0; i < 4; i++) p.prev();
  assert.deepEqual(log, [0, 1, 4, 4, 1, 0, START, START]);
  p.toEnd();
  assert.ok(p.atEnd);
  p.reset();
  assert.ok(p.atStart);
});

test('playback: constant speed over the drawing, and it stops at the end', () => {
  const { p, log, frames, frame } = setup({ speed: () => 2 });
  p.setPlaying(true);
  frame(1000);
  frame(1050);  // 50 ms at 40 px/s: 2 px, 0.2 units
  assert.ok(Math.abs(p.now - 0.2) < 1e-5);
  frame(3000);
  assert.equal(p.now, 4);
  assert.equal(p.playing, false);
  assert.equal(frames.size, 0);
  assert.equal(log.at(-1), 'off');
});

test('playback: playing at the end starts again', () => {
  const { p, log } = setup();
  p.toEnd();
  p.toggle();
  assert.ok(p.atStart && p.playing);
  assert.deepEqual(log, [4, 'on', 'rewind']);
});

test('playback: moving the time stops it, with no frame left', () => {
  const { p, frames } = setup();
  p.toggle();
  p.setPlaying(true);
  assert.equal(frames.size, 1);
  p.seek(2.5);
  assert.equal(p.playing, false);
  assert.equal(p.now, 2.5);
  assert.equal(frames.size, 0);
});

test('playback: with reduced motion it only stops at the steps', async () => {
  let done;
  const finished = new Promise(resolve => { done = resolve; });
  const { p, log } = setup({ stepwise: () => true, stepPause: 1, onPlaying: on => on || done() });
  p.setPlaying(true);
  await finished;
  assert.deepEqual(log, TIMES);
});

test('playback: a shorter trace brings the current instant back to its end', () => {
  const { p } = setup();
  p.toEnd();
  p.load({ times: [0, 2], end: 2, scale: p.scale, rate: 20 });
  assert.equal(p.now, 2);
});
