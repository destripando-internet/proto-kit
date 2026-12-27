// Playback of a trace: the current instant and how it moves, without the
// page (ui/player.js has the controls).

// At rest, before anything happens: t = 0 already shows the first departure.
export const START = -1e-6;
const EPS = 1e-9;

// Steps reached at `now`; 0 is the start, before anything happens.
export const stepIndex = (times, now) => times.filter(x => x <= now + EPS).length;
export const nextStep = (times, now) => times.find(x => x > now + EPS);
export const prevStep = (times, now) => times.findLast(x => x < now - EPS);

export class Playback {
  // onMove(): the instant changed, and has to be drawn.
  // onPlaying(on, was): it starts or stops playing (or is told to again).
  // onRewind(): it goes back to the start.
  // speed(): multiplier chosen by the viewer.
  // stepwise(): play from step to step, without the positions in between
  //   (reduced motion), stopping stepPause ms at each one.
  constructor({
    onMove = () => {}, onPlaying = () => {}, onRewind = () => {},
    speed = () => 1, stepwise = () => false, stepPause = 700,
    requestFrame = fn => requestAnimationFrame(fn), cancelFrame = id => cancelAnimationFrame(id),
  } = {}) {
    Object.assign(this, { onMove, onPlaying, onRewind, speed, stepwise, stepPause, requestFrame, cancelFrame });
    this.now = START;
    this.playing = false;
    this.load({ times: [0], end: 0, scale: { y: t => t, time: y => y }, rate: 1 });
  }

  // times: the steps, in order; end: the last instant; scale: { y, time }, so
  // that it moves at constant speed over the drawing; rate: px per second at
  // 1×. The current instant is kept, if the new trace reaches it.
  load({ times, end, scale, rate }) {
    Object.assign(this, { times, end, scale, rate });
    this.now = Math.min(this.now, end);
  }

  get step() { return stepIndex(this.times, this.now); }
  get steps() { return this.times.length; }
  get atStart() { return this.now <= START; }
  get atEnd() { return this.now >= this.end; }

  setPlaying(on) {
    const was = this.playing;
    this.playing = on;
    clearTimeout(this.timer);
    if (this.frame !== undefined) this.cancelFrame(this.frame);
    this.frame = undefined;
    this.onPlaying(on, was);
    if (!on) return;
    if (this.atEnd) {
      this.now = START;
      this.onRewind();
    }
    this.last = 0;
    if (this.stepwise()) this.timer = setTimeout(() => this.stepTick(), 0);
    else this.nextFrame();
  }

  nextFrame() {
    this.frame = this.requestFrame(ts => this.tick(ts));
  }

  tick(ts) {
    this.frame = undefined;
    const dt = this.last ? (ts - this.last) / 1000 : 0;
    this.last = ts;
    const y = this.scale.y(this.now) + dt * this.rate * this.speed();
    this.now = Math.min(this.end, this.scale.time(y));
    this.onMove();
    if (this.atEnd) this.setPlaying(false);
    else if (this.playing) this.nextFrame();
  }

  stepTick() {
    this.now = nextStep(this.times, this.now) ?? this.end;
    this.onMove();
    if (this.atEnd) this.setPlaying(false);
    else if (this.playing) this.timer = setTimeout(() => this.stepTick(), this.stepPause / this.speed());
  }

  // Stops and goes to an instant, within the trace.
  seek(time) {
    this.setPlaying(false);
    this.now = Math.min(this.end, Math.max(START, time));
    this.onMove();
  }

  toggle() { this.setPlaying(!this.playing); }
  reset() {
    this.setPlaying(false);
    this.now = START;
    this.onRewind();
    this.onMove();
  }
  prev() { this.seek(prevStep(this.times, this.now) ?? START); }
  next() { this.seek(nextStep(this.times, this.now) ?? this.end); }
  toEnd() { this.seek(this.end); }
}
