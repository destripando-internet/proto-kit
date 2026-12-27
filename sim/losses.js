// Which transmissions are lost. Each one has a key, unique in its simulation
// and stable from one run to the next (e.g. `d1.2`, the second attempt of
// message 1), chosen by the protocol. A forced loss (or delivery) of a key
// wins over the random ones, which depend only on (seed, key): losing one
// transmission does not change the fate of the others.

import { chance } from './rng.js';

// Accepts a Map key → true (lose) / false (deliver), or a list of keys, all
// lost.
export function toLossMap(losses) {
  if (losses instanceof Map) return losses;
  return new Map([...losses].map(key => [key, true]));
}

export function createLosses({ forced = [], rate = 0, seed = 1 } = {}) {
  const map = toLossMap(forced);
  return {
    isForced: key => map.has(key),
    isLost: key => (map.has(key) ? map.get(key) : chance(seed, key) < rate),
  };
}

// Loses a transmission that was delivered, or the other way round; if its
// fate was forced, it goes back to the one it had. `lost`: whether it is lost
// now.
export function toggleLoss(map, key, lost) {
  if (map.has(key)) map.delete(key);
  else map.set(key, !lost);
}

// Text form, for a URL: keys separated by commas, with a leading «-» in the
// ones delivered: `d1.1,-a2`.
export const formatLosses = map => [...map].map(([key, lost]) => (lost ? '' : '-') + key).join(',');

export const parseLosses = text => new Map((text ?? '').split(',').filter(Boolean)
  .map(key => (key.startsWith('-') ? [key.slice(1), false] : [key, true])));
