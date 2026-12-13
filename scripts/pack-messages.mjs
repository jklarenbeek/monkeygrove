import { gzipSync } from 'node:zlib';
import { en, nl, de, ru } from '../src/i18n/tables.js';

const slots = s => s.match(/\{\w+\}/g)?.sort().join() || '';

export function packMessages(reader = new URL('../src/language/unpack.js', import.meta.url).href, plugin) {
  function packed(name, values) {
    const source = gzipSync(JSON.stringify(values), { level: 9 });
    if (!plugin) return `readPack(new Response(Uint8Array.from(atob('${source.toString('base64')}'), c => c.charCodeAt(0))))`;
    const ref = plugin.emitFile({ type: 'asset', name: name + '.bin', source });
    return `unpack(import.meta.ROLLUP_FILE_URL_${ref})`;
  }
  const keys = [...new Set([...Object.keys(en), ...Object.keys(nl)])];
  for (const k of keys) {
    if (!en[k] || !nl[k] || !de[k] || !ru[k]) throw new Error('Untranslated message ' + k);
    if ([ru, de].some(table => slots(en[k]) !== slots(table[k]))) throw new Error('Missing variable ' + k);
  }
  for (const k of new Set([...Object.keys(de.activities), ...Object.keys(ru.activities)])) {
    if ([ru, de].some(table => !table.activities[k] || slots(k) !== slots(table.activities[k]))) {
      throw new Error('Invalid activity translation ' + k);
    }
  }
  const columns = [keys, keys.map(k => en[k]), keys.map(k => nl[k])];
  // The service worker caches all three tables. Only read an additional
  // table when a player needs it. A failed transfer can be retried.
  return `import { ${plugin ? 'unpack' : 'readPack'} } from ${JSON.stringify(reader)};
    export const en = {}, nl = {}, de = {}, ru = {};
    const [keys, a, b] = await ${packed('messages', columns)};
    keys.forEach((k,i) => { en[k] = a[i]; nl[k] = b[i]; });
    export async function prepareLocale(lang) {
      if (lang === 'de' && !de.activities) Object.assign(de, await ${packed('ui-de', de)});
      if (lang === 'ru' && !ru.activities) Object.assign(ru, await ${packed('ui-ru', ru)});
    }`;
}
