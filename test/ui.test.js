import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createI18n, pickLang } from '../ui/i18n.js';
import { arrow, clock } from '../ui/svg.js';

const TEXTS = {
  en: { play: 'Play', step: ({ k, n }) => `Step ${k} of ${n}`, only: 'Only in English' },
  es: { play: 'Reproducir', step: ({ k, n }) => `Paso ${k} de ${n}` },
};

test('i18n: strings and functions, in the current language', () => {
  const { LANGS, lang, setLang, t } = createI18n(TEXTS);
  assert.deepEqual(LANGS, ['en', 'es']);
  assert.equal(t('play'), 'Play');
  setLang('es');
  assert.equal(lang(), 'es');
  assert.equal(t('step', { k: 2, n: 7 }), 'Paso 2 de 7');
});

test('i18n: a missing text falls back, and so does an unknown language', () => {
  const { lang, setLang, t } = createI18n(TEXTS);
  setLang('es');
  assert.equal(t('only'), 'Only in English');
  assert.equal(t('nothing'), 'nothing');
  setLang('fr');
  assert.equal(lang(), 'en');
});

test('i18n: the first known candidate wins, whatever its region', () => {
  assert.equal(pickLang(['en', 'es'], [null, 'fr', 'es-ES', 'en']), 'es');
  assert.equal(pickLang(['en', 'es'], ['fr']), undefined);
});

test('svg: an arrow in flight has its head at the current time; a lost one stops half-way', () => {
  const a = { key: 'd1.1', cls: 'data', head: 'data', x1: 0, y1: 0, x2: 100, y2: 40, action: 'Lose it' };
  assert.match(arrow({ ...a, yNow: 10 }), /x2="25" y2="10" marker-end="url\(#ah-data\)"/);
  const lost = arrow({ ...a, lost: true, yNow: 40 });
  assert.match(lost, /class="line" x1="0" y1="0" x2="50" y2="20"\/>/);
  assert.match(lost, /class="drop"/);
});

test('svg: a clock carries its kind as a class', () => {
  assert.match(clock(5, 6, 'expire'), /class="clock expire" transform="translate\(5,6\)"/);
});
