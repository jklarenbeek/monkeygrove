import { gzipSync } from 'node:zlib';
import { en, nl } from '../src/i18n/tables.js';

// Group similar text before compression. Both dictionaries are indexed by
// the same key list, even when their source files have different orders.
// Keep the bytes inline so the start screen needs no additional request.
export function packMessages(reader = new URL('../src/language/unpack.js', import.meta.url).href) {
  const keys = [...new Set([...Object.keys(en), ...Object.keys(nl)])];
  for (const k of keys) {
    if (!en[k] || !nl[k]) throw new Error('Untranslated message ' + k);
  }
  const columns = [keys, keys.map(k => en[k]), keys.map(k => nl[k])];
  // A single delimiter per entry keeps this initial download small. Fail the
  // build on a collision rather than shifting a translation to another key.
  const separator = '~';
  if (columns.some(col => col.some(s => s.includes(separator)))) throw new Error('Reserved UI separator ' + separator);
  const data = gzipSync(JSON.stringify(columns.map(col => col.join(separator))), { level: 9 }).toString('base64');
  return `import { readPack } from ${JSON.stringify(reader)};
    export const en = {}, nl = {};
    const bytes = Uint8Array.from(atob('${data}'), c => c.charCodeAt(0));
    const [keys, a, b] = (await readPack(new Response(bytes))).map(col => col.split('${separator}'));
    keys.forEach((k,i) => { en[k] = a[i]; nl[k] = b[i]; });`;
}
