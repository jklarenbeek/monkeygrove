import { countForms, fill, phrase } from '../i18n/text.js';

// Values always enter as variables, so player input is never a translation key.
export const narrator = (cues) => (id, lang, vars = {}) => {
  const { nl, en } = cues[id];
  return fill(countForms(lang, phrase(lang, nl, en), vars), vars);
};
