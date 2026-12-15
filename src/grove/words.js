import { compileMessageCatalog } from '@jarenjs/core/message';
import { countForms, phrase } from '../i18n/text.js';

// Compile each cue only after its language pack has been loaded. Values
// always enter as variables so player input is never a translation key.
export function narrator(cues) {
  const cache = new Map();
  return (id, lang, vars = {}) => {
    const { nl, en } = cues[id];
    const text = countForms(lang, phrase(lang, nl, en), vars);
    // Cache the inflected template, never a particular player's values.
    if (!cache.has(text)) cache.set(text, compileMessageCatalog({ text }).text);
    return cache.get(text)(vars);
  };
}
