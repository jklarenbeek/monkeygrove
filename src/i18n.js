// Dictionary + t() helper. Per-language tables live in src/i18n/<lang>.js.
// Keys with {vars} are interpolated.
import { settings } from './state.js';
import { en, nl } from './i18n/tables.js';

const DICT = { en, nl };

export function t(key, vars = null) {
  const lang = settings().lang || 'en';
  let s = DICT[lang]?.[key] ?? DICT.en[key] ?? key;
  if (vars) {
    s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m));
  }
  return s;
}

export function pickCorrectLine() {
  const n = 1 + Math.floor(Math.random() * 4);
  return t(`play.correct.${n}`);
}

// The game supplies its own translations. Match the document language to
// the active explorer for screen readers, including on shared devices.
export function setPageLanguage(lang) {
  if (globalThis.document?.documentElement) document.documentElement.lang = lang === 'nl' ? 'nl' : 'en';
}

export function setLang(lang) {
  settings().lang = lang;
  setPageLanguage(lang);
}
