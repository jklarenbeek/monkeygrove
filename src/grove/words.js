import { compileMessageCatalog } from './vendor/runtime.js';

// Only locally authored messages enter the compiler. Activities provide
// numbers for the placeholders and select the catalogue by the game locale.
export function narrator(cues) {
  const messages = Object.fromEntries(Object.entries(cues).map(([id, lines]) => [id, compileMessageCatalog(lines)]));
  return (id, lang, vars = {}) => (messages[id][lang] || messages[id].en)(vars);
}
