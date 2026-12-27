// The trace: everything that happened in a simulation, as plain data. The
// simulation writes it once, whole; the UI only reads it and draws it up to
// an instant, so it can go back and forth without running anything again.
//
// Fields every trace has, which the rest of the kit reads (a protocol adds
// its own, to the trace and to each record):
//   params         parameters of the simulation
//   transmissions  { key, kind, tDep, tArr, lost, forced }: tDep, first bit
//                  leaving; tArr, last bit arriving (or when it would have)
//   timers         { tStart, tEnd }: tEnd is null while it runs
//   notes          { t, text }: text is a key that the UI translates
//   snapshots      { t, ... }: state of the protocol after each event
//   end            last instant

export const createTrace = (params, extra = {}) => ({
  params, transmissions: [], timers: [], notes: [], snapshots: [], ...extra, end: 0,
});

// When a transmission stops being on its way: a lost one, half-way.
export const stopTime = tx => (tx.lost ? (tx.tDep + tx.tArr) / 2 : tx.tArr);

// Last instant of the trace; `times`, others to take into account.
export const traceEnd = (trace, ...times) => Math.max(
  0, ...times,
  ...trace.transmissions.map(stopTime),
  ...trace.timers.map(tm => tm.tEnd ?? tm.tStart),
);

// Every instant at which something changes, in order: the steps of the
// playback.
export function eventTimes(trace) {
  const ts = new Set([0, trace.end]);
  for (const tx of trace.transmissions) {
    ts.add(tx.tDep);
    ts.add(stopTime(tx));
  }
  for (const tm of trace.timers) {
    ts.add(tm.tStart);
    if (tm.tEnd != null) ts.add(tm.tEnd);
  }
  return [...ts].sort((a, b) => a - b);
}
