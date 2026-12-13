// The portable game and test runner have all text in memory. Production
// fetches a compressed table per language with the same public interface.
export { en } from './en.js';
export { nl } from './nl.js';
export { default as de } from './de.json' with { type: 'json' };
export { default as ru } from './ru.json' with { type: 'json' };
export { default as es } from './es.json' with { type: 'json' };
export { default as pt } from './pt.json' with { type: 'json' };
export { default as fr } from './fr.json' with { type: 'json' };

export async function prepareLocale() {}
