// Controls of the playback of a trace: buttons, speed, slider with a mark at
// each step, step counter and keyboard (§10.10 of web-app-style-guide). The
// markup is the page's; see the README for the elements and texts it needs.

import { Playback, START } from './playback.js';
import { icon } from './icons.js';

const KEYS = { ' ': 'play', ArrowLeft: 'prev', ArrowRight: 'step', Home: 'reset', End: 'end' };

// The buttons that would do nothing at the start or at the end stay in place,
// marked as not available, with the reason in their tooltip.
const AT_START = ['reset', 'prev'];
const AT_END = ['step', 'end'];

// root: the element with the controls.
// t: function that translates a key (ui/i18n.js).
// onMove(): the instant changed; the application draws it and calls show().
// onRewind(): it goes back to the start.
// onAct(): the viewer moved the time with a control or a key.
export function createPlayer(root, { t, onMove, onRewind, onAct = () => {}, stepPause }) {
  const find = selector => root.querySelector(selector);
  const playBtn = find('[data-act=play]');
  const range = find('.player-timeline');
  const marks = find('.player-marks');
  const counter = find('.seq-counter');
  const status = find('[role=status]');
  const speed = find('.player-speed select');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const playback = new Playback({
    onMove, onRewind, stepPause,
    speed: () => +speed.value,
    stepwise: () => reducedMotion.matches,
    onPlaying(on, was) {
      showPlayButton();
      if (on) status.textContent = '';
      // Stopped: the step where it stopped is announced (not while playing).
      else if (was) announce();
    },
  });

  const position = () => t('step.counter', { k: playback.step, n: playback.steps });

  // Announced when the viewer moves the time, not while it plays.
  function announce() {
    status.textContent = '';
    status.textContent = position();
  }

  function showPlayButton() {
    const label = t(playback.playing ? 'pause' : 'play');
    playBtn.innerHTML = icon(playback.playing ? 'pause' : 'play-arrow');
    playBtn.ariaLabel = label;
    playBtn.dataset.tooltip = `${label} (${t('key.space')})`;
  }

  // Shows the current instant in the controls.
  function show() {
    const { atStart, atEnd, scale } = playback;
    for (const b of root.querySelectorAll('[data-act]:not([data-act=play])')) {
      const act = b.dataset.act;
      const off = (atStart && AT_START.includes(act)) || (atEnd && AT_END.includes(act));
      const text = `${t(act)} (${t(`key.${act}`)})`;
      b.ariaLabel = t(act);
      b.dataset.tooltip = off ? `${text}. ${t(atStart ? 'at.start' : 'at.end')}` : text;
      if (off) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
    }
    counter.textContent = position();
    range.max = scale.y(playback.end);
    range.value = Math.max(0, scale.y(playback.now));
    range.setAttribute('aria-valuetext', position());
  }

  // New trace (see Playback.load): a mark under the slider at each step.
  function load(trace) {
    playback.load(trace);
    const { scale, end, times } = playback;
    const height = scale.y(end) || 1;
    marks.innerHTML = times.map(x => `<span style="left:${(100 * scale.y(x) / height).toFixed(2)}%"></span>`).join('');
  }

  const actions = {
    play: () => playback.toggle(),
    reset: () => playback.reset(),
    prev: () => playback.prev(),
    step: () => playback.next(),
    end: () => playback.toEnd(),
  };

  function act(name) {
    if (!actions[name]) return;
    if (find(`[data-act=${name}]`)?.getAttribute('aria-disabled') === 'true') return;
    onAct();
    actions[name]();
    if (name !== 'play') announce();
  }

  // Keys of the player, for the elements with the focus where they work. On a
  // button, Space presses it, as always.
  function onKeydown(e) {
    const name = KEYS[e.key];
    if (!name || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === ' ' && e.target.closest('button, select')) return;
    if (e.target.matches('select')) return;
    e.preventDefault();
    act(name);
  }

  root.addEventListener('click', e => {
    const name = e.target.closest('[data-act]')?.dataset.act;
    if (name) act(name);
  });
  root.addEventListener('keydown', onKeydown);
  // The slider shows any instant, also between two steps; its keys go from
  // step to step.
  range.addEventListener('input', () => {
    onAct();
    playback.seek(+range.value <= 0 ? START : playback.scale.time(+range.value));
  });
  range.addEventListener('change', announce);
  reducedMotion.addEventListener('change', () => playback.playing && playback.setPlaying(true));

  return {
    load, show, onKeydown,
    showTexts: showPlayButton,  // after a change of language, with show()
    pause: () => playback.setPlaying(false),
    // The current instant. Setting it neither stops the playback nor draws.
    get now() { return playback.now; },
    set now(time) { playback.now = time; },
  };
}
