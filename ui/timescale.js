// Vertical scale of a space-time diagram: linear, so that every arrow of the
// same kind and delay has the same angle.
//
// - Pixels per time unit: `px`, unless two departures of the same kind would
//   then be closer than `row` pixels; then the scale grows just enough.
// - Idle stretches (no event at all) longer than `maxGap` pixels that no
//   arrow crosses are drawn as `maxGap` pixels, with a break mark. Only if
//   the diagram would still be taller than `maxHeight` are stretches crossed
//   by arrows compressed too, each one just enough for all the arrows of a
//   kind to keep the same length.

// Smallest positive distance between consecutive instants.
function minGap(times) {
  const sorted = [...new Set(times)].sort((a, b) => a - b);
  let gap = Infinity;
  for (let i = 1; i < sorted.length; i++) gap = Math.min(gap, sorted[i] - sorted[i - 1]);
  return gap;
}

// Every instant the diagram draws something at, including where the arrow of
// a lost message would have arrived.
function breakpoints(trace, extra) {
  const ts = new Set([0, trace.end, ...extra]);
  for (const tx of trace.transmissions) ts.add(tx.tDep).add(tx.tArr);
  for (const tm of trace.timers) {
    ts.add(tm.tStart);
    if (tm.tEnd != null) ts.add(tm.tEnd);
  }
  return [...ts].sort((a, b) => a - b);
}

// times: other instants the diagram draws something at.
// Returns { y(time), time(y), breaks: [{ t0, t1, y }], px }.
export function timeScale(trace, { px: wanted, row, maxGap, maxHeight, times = [] }) {
  const departures = new Map();  // kind → instants
  for (const { kind, tDep } of trace.transmissions)
    departures.has(kind) ? departures.get(kind).push(tDep) : departures.set(kind, [tDep]);
  const px = Math.max(wanted, ...[...departures.values()].map(ts => row / minGap(ts)));

  const ts = breakpoints(trace, times);
  const natural = i => (ts[i] - ts[i - 1]) * px;  // stretch i: ts[i-1]..ts[i]
  const at = new Map(ts.map((t, i) => [t, i]));
  const spans = trace.transmissions.map(tx => ({ kind: tx.kind, from: at.get(tx.tDep), to: at.get(tx.tArr) }));
  const crossed = ts.map((_, i) => spans.some(s => s.from < i && s.to >= i));

  // Visual length of every stretch, compressing the long ones in `squeezed`.
  const layout = squeezed => {
    const len = ts.map((_, i) => (i === 0 ? 0 : squeezed[i] ? maxGap : natural(i)));
    // Lengthen compressed stretches so arrows of a kind keep a common length.
    const arrows = spans.map(s => {
      const gaps = [];
      let rest = 0;
      for (let i = s.from + 1; i <= s.to; i++) squeezed[i] ? gaps.push(i) : rest += natural(i);
      return { ...s, gaps, rest };
    }).filter(a => a.gaps.length);
    const target = {};
    for (const a of arrows) target[a.kind] = Math.max(target[a.kind] ?? 0, a.rest + a.gaps.length * maxGap);
    for (const a of arrows) {
      const each = (target[a.kind] - a.rest) / a.gaps.length;
      for (const g of a.gaps) len[g] = Math.max(len[g], each);
    }
    const ys = [0], breaks = [];
    for (let i = 1; i < ts.length; i++) {
      ys.push(ys[i - 1] + len[i]);
      if (squeezed[i]) breaks.push({ t0: ts[i - 1], t1: ts[i], y: (ys[i - 1] + ys[i]) / 2 });
    }
    return { ys, breaks };
  };
  const long = ts.map((_, i) => i > 0 && natural(i) > maxGap);
  let { ys, breaks } = layout(long.map((l, i) => l && !crossed[i]));
  if (ys.at(-1) > maxHeight) ({ ys, breaks } = layout(long));

  // Index of the last element of arr ≤ v.
  const index = (arr, v) => {
    let lo = 0, hi = arr.length - 1;
    if (v >= arr[hi]) return hi;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (arr[mid] <= v) lo = mid;
      else hi = mid;
    }
    return lo;
  };
  const lerp = (xs, vs, v, slope) => {
    const i = index(xs, v);
    if (i === xs.length - 1) return vs[i] + (v - xs[i]) * slope;
    return vs[i] + (v - xs[i]) / (xs[i + 1] - xs[i]) * (vs[i + 1] - vs[i]);
  };

  const y = time => lerp(ts, ys, time, px);
  const time = py => lerp(ys, ts, py, 1 / px);  // inverse, for the playback
  return { y, time, breaks, px };
}
