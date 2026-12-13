// Available only in Vite development. Keep model and preset IDs unchanged.
import { settings } from './state.js';
import { baseLanguage } from './locales.js';

export function dev(nl, en, de, ru) {
  return ({ nl, en, de, ru })[baseLanguage(settings().lang)] || en;
}
