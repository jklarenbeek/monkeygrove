import { compileMessageCatalog } from './vendor/runtime.js';
import { phrase } from '../i18n/text.js';

// Compile each cue only after its language pack has been loaded. Values
// always enter as variables so player input is never a translation key.
export function narrator(cues) {
  const cache = new Map();
  return (id, lang, vars = {}) => {
    const key = lang + '/' + id;
    if (!cache.has(key)) {
      const { nl, en } = cues[id];
      const text = phrase(lang, nl, en);
      cache.set(key, compileMessageCatalog({ text }).text);
    }
    return cache.get(key)(vars);
  };
}
