import { en, nl } from '../src/i18n/tables.js';

// Keep editable dictionaries and both languages offline. A row carries its
// own key so changing the order of either source table cannot swap phrases.
export function packMessages() {
  const keys = new Set([...Object.keys(en), ...Object.keys(nl)]);
  const rows = Array.from(keys, k => {
    if (!en[k] || !nl[k]) throw new Error('Untranslated message ' + k);
    return [k, en[k], nl[k]];
  });
  return `export const en = {}, nl = {};
    for (const [k, a, b] of ${JSON.stringify(rows)}) { en[k] = a; nl[k] = b; }`;
}
