// Texts of the interface in several languages: { en: { key: entry }, ... }.
// An entry is a string or a function of an object of parameters. The
// simulation never produces text, only keys, which are translated here.

export function createI18n(texts, fallback = 'en') {
  const langs = Object.keys(texts);
  let current = fallback;
  return {
    LANGS: langs,
    lang: () => current,
    setLang(code) {
      current = langs.includes(code) ? code : fallback;
    },
    // A key without text in this language is shown in the fallback one; with
    // no text at all, the key itself.
    t(key, args = {}) {
      const entry = texts[current][key] ?? texts[fallback][key] ?? key;
      return typeof entry === 'function' ? entry(args) : entry;
    },
  };
}

// First of the candidates (codes such as `es` or `es-ES`, or null) that is
// one of langs.
export const pickLang = (langs, candidates) =>
  candidates.map(c => c?.slice(0, 2).toLowerCase()).find(c => langs.includes(c));

// Language to start with: ?lang=, then the last choice (in localStorage, at
// storageKey), then the browser's languages, then the fallback.
export function initialLang(langs, storageKey, fallback = 'en') {
  let stored = null;
  try { stored = localStorage.getItem(storageKey); } catch {}
  return pickLang(langs, [
    new URLSearchParams(location.search).get('lang'), stored,
    ...(navigator.languages ?? [navigator.language]), fallback,
  ]);
}

// Puts its text in every element of the page that asks for one: data-text
// (its content), data-text-aria (its accessible name) and data-text-tooltip.
export function applyTexts(t, root = document) {
  for (const el of root.querySelectorAll('[data-text]')) el.innerHTML = t(el.dataset.text);
  for (const el of root.querySelectorAll('[data-text-aria]')) el.ariaLabel = t(el.dataset.textAria);
  for (const el of root.querySelectorAll('[data-text-tooltip]')) el.dataset.tooltip = t(el.dataset.textTooltip);
}
