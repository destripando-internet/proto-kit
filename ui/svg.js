// Pieces of a space-time diagram, as SVG text. The colours and strokes are
// the application's, by class (see the README).

// Text width, measured with a canvas when there is a document.
const canvas = typeof document !== 'undefined' && document.createElement('canvas').getContext('2d');
export function textWidth(text, size, bold = false) {
  if (!canvas) return text.length * size * (bold ? 0.62 : 0.58);
  canvas.font = `${bold ? 700 : 400} ${size}px ${getComputedStyle(document.body).fontFamily}`;
  return canvas.measureText(text).width;
}
export const maxWidth = (texts, size, bold) => Math.max(0, ...texts.map(t => textWidth(t, size, bold)));

// Arrowhead, for <defs>; arrows refer to it by its kind (`head`).
export const marker = kind => `<marker id="ah-${kind}" viewBox="0 0 10 10" refX="10" refY="5"
      markerUnits="userSpaceOnUse" markerWidth="11" markerHeight="11" orient="auto">
      <path class="ah-${kind}" d="M0,1.5L10,5L0,8.5z"/></marker>`;

// Message from (x1, y1) to (x2, y2), drawn up to height yNow: its tip is
// where it crosses the current time. A lost one stops half-way, with a
// square. It is a button (`action`: what it does), out of the tab order: the
// application moves the focus between them.
export function arrow({ key, cls, head, lost, x1, y1, x2, y2, yNow, action }) {
  const limit = lost ? 0.5 : 1;
  const f = Math.min(limit, y2 > y1 ? (yNow - y1) / (y2 - y1) : 1);
  const at = g => [x1 + (x2 - x1) * g, y1 + (y2 - y1) * g];
  const [xe, ye] = at(f);
  const [xh, yh] = at(limit);
  const dropped = lost && f >= limit;
  return [
    `<g class="msg ${cls}" data-key="${key}" role="button" tabindex="-1" aria-label="${action}">`,
    `<line class="hit" x1="${x1}" y1="${y1}" x2="${xh}" y2="${yh}"/>`,
    `<line class="line" x1="${x1}" y1="${y1}" x2="${xe}" y2="${ye}"${dropped ? '' : ` marker-end="url(#ah-${head})"`}/>`,
    dropped ? `<rect class="drop" x="${xh - 5}" y="${yh - 5}" width="10" height="10"/>` : '',
    `<title>${action}</title></g>`,
  ].join('\n');
}

// Break on a vertical axis, where a stretch of time is compressed.
export const axisBreak = (x, y) =>
  `<g class="axis-break" transform="translate(${x},${y})"><rect x="-9" y="-5" width="18" height="10"/>`
  + '<path d="M-9,-1L9,-6M-9,6L9,1"/></g>';

// Clock of a timer: 'start', 'restart', 'cancel' or 'expire'.
export function clock(x, cy, kind) {
  const extra = {
    cancel: '<path class="slash" d="M-8,8L8,-8"/>',
    // An open circular arrow around the clock, as in the figures' icon set.
    restart: '<path class="ring" d="M-8.23,4.75A9.5,9.5 0 1 0 4.75,-8.23"/>'
      + '<path class="arrowhead" d="M1.11,-10.33L6.05,-10.48L3.45,-5.98z"/>',
    // Two short arcs on each side: an alarm clock ringing, as in the figures.
    expire: '<path class="ring" d="M-8.46,-3.08A9,9 0 0 1 -3.08,-8.46M-10.81,-3.93A11.5,11.5 0 0 1 -3.93,-10.81'
      + 'M3.08,-8.46A9,9 0 0 1 8.46,-3.08M3.93,-10.81A11.5,11.5 0 0 1 10.81,-3.93"/>',
  }[kind] ?? '';
  return `<g class="clock ${kind}" transform="translate(${x},${cy})"><circle r="6.5"/><path class="hand" d="M0,-4V0L3,2"/>${extra}</g>`;
}
