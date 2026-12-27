// Channel with delays and losses between the parties of a protocol: it
// records every transmission in the trace and schedules its arrival. The
// protocol decides when each one leaves and arrives (tDep, tArr) and its key.

export class Channel {
  // rank: order of the arrivals among the events of the same instant.
  constructor({ engine, losses, trace, rank = 0 }) {
    Object.assign(this, { engine, losses, trace, rank });
    this.inFlight = 0;   // transmissions that will still arrive
    this.lossCount = 0;  // transmissions lost so far
  }

  // Adds `lost` and `forced` to tx ({ key, kind, tDep, tArr, ... }), and
  // calls onArrival when it arrives, unless it is lost.
  send(tx, onArrival) {
    tx.lost = this.losses.isLost(tx.key);
    tx.forced = this.losses.isForced(tx.key);
    this.trace.transmissions.push(tx);
    if (tx.lost) {
      this.lossCount++;
      return tx;
    }
    this.inFlight++;
    this.engine.schedule(tx.tArr, () => {
      this.inFlight--;
      onArrival(tx);
    }, this.rank);
    return tx;
  }
}
