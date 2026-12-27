# proto-kit

What the web simulators of network protocols of the book have in common:
[arq-demo](https://github.com/destripando-internet/arq-demo) and tcp-sim.
Plain ES modules, with no dependencies and no build step. Each application
includes this repository as a Git submodule and imports the files from its
path; what belongs to one protocol stays in its application.

    import { Engine } from './proto-kit/sim/engine.js';

## Simulation (`sim/`)

It never touches the page. A simulation runs whole and returns a **trace**,
plain data that the interface draws up to any instant; it is deterministic,
so running it again gives the same trace.

| Module | Contents |
|---|---|
| `engine.js` | virtual clock and event queue; same-instant events go by rank and then by insertion |
| `trace.js` | format of the trace, its end and its steps |
| `channel.js` | records the transmissions and delivers the ones that are not lost |
| `losses.js` | losses by key: forced or random, their toggle and their text form for a URL |
| `rng.js` | the same (seed, key) always gives the same random value |

## Interface (`ui/`)

| Module | Contents |
|---|---|
| `timescale.js` | time → height in a space-time diagram, compressing the idle stretches |
| `svg.js` | pieces of the diagram: arrows, arrowheads, clocks, axis breaks, text width |
| `playback.js` | current instant, playing and stepping, without the page |
| `player.js` | controls of the playback: buttons, slider, counter, keyboard |
| `i18n.js` | texts in several languages, and the language to start with |
| `icons.js` | an icon of the page's sprite |

There are no styles here: the controls take those of `web-app-style-guide`,
which each application copies, and the colours are the application's.

**`player.js`** needs in its element: buttons with `data-act` `reset`,
`prev`, `play`, `step` and `end`; `.seq-counter`; a range input
`.player-timeline` with `step="any"`; `.player-marks`; a select inside
`.player-speed`; and a `role="status"`. The sprite needs `i-play-arrow` and
`i-pause`. Texts: `play`, `pause`, `reset`, `prev`, `step`, `end`,
`key.space`, `key.reset`, `key.prev`, `key.step`, `key.end`, `at.start`,
`at.end` and `step.counter` (with `k` and `n`).

**`svg.js`** uses the classes `msg`, `hit`, `line`, `drop`, `ah-KIND` (each
arrowhead), `axis-break`, `clock` with `start`, `restart`, `cancel` or
`expire`, and inside it `hand`, `slash`, `ring` and `arrowhead`.

## Tests

    docker run --rm -v "$PWD":/app:ro -w /app node:22-alpine node --test

or `node --test`, with Node 22. The applications do not need Node.

## Changing it from an application

The submodule is a normal clone. Commit the change in it (on a branch: a
submodule starts with a detached HEAD) and push it, and only then commit in
the application the new commit it points to. The other application gets it
with `git submodule update --remote proto-kit`.
