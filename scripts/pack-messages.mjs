import { gunzipSync } from 'node:zlib';
import { en, nl, de, ru, es, pt, fr } from '../src/i18n/tables.js';

const slots = s => s.match(/\{\w+\}/g)?.sort().join() || '';

export async function packMessages(reader = new URL('../src/language/unpack.js', import.meta.url).href, plugin) {
  // Loading the WASM wrapper registers process handlers. Keep it out of
  // preview, development and other callers that only read the Vite config.
  const { gzipAsync } = await import('@gfx/zopfli');
  async function packed(name, values) {
    // Spend a little more build time on the multilingual tables. The phone
    // still receives plain gzip, with the same decoder and offline support.
    const bytes = Buffer.from(JSON.stringify(values));
    const source = Buffer.from(await gzipAsync(bytes, { numiterations: 5 }));
    if (!gunzipSync(source).equals(bytes)) throw new Error('Bad language pack ' + name);
    if (!plugin) return `readPack(new Response(Uint8Array.from(atob('${source.toString('base64')}'), c => c.charCodeAt(0))))`;
    const ref = plugin.emitFile({ type: 'asset', name: name + '.bin', source });
    return `unpack(import.meta.ROLLUP_FILE_URL_${ref})`;
  }
  const translations = { de, ru, es, pt, fr };
  const tables = Object.values(translations);
  const keys = [...new Set([...Object.keys(en), ...Object.keys(nl)])];
  for (const k of keys) {
    if (!en[k] || !nl[k] || tables.some(table => !table[k])) throw new Error('Untranslated message ' + k);
    if (tables.some(table => slots(en[k]) !== slots(table[k]))) throw new Error('Missing variable ' + k);
  }
  // Ship the 1,600+ activity identifiers once. Freeze their order together
  // with the columns in this build. No saved game contains a column index.
  const activities = [...new Set(tables.flatMap(table => Object.keys(table.activities)))];
  for (const k of activities) {
    if (tables.some(table => !table.activities[k] || slots(k) !== slots(table.activities[k]))) {
      throw new Error('Invalid activity translation ' + k);
    }
  }
  const columns = [keys, keys.map(k => en[k]), keys.map(k => nl[k])];
  const loaders = [];
  for (const [lang, table] of Object.entries(translations)) {
    const rows = [keys.map(k => table[k]), activities.map(k => table.activities[k])];
    loaders.push(`${lang}: () => ${await packed('ui-' + lang, rows)}`);
  }
  return `import { ${plugin ? 'unpack' : 'readPack'} } from ${JSON.stringify(reader)};
    export const en = {}, nl = {}, ${Object.keys(translations).map(k => k + ' = {}').join(', ')};
    const [keys, a, b] = await ${await packed('messages', columns)};
    keys.forEach((k,i) => { en[k] = a[i]; nl[k] = b[i]; });
    const tables = { ${Object.keys(translations).join(', ')} };
    const load = { ${loaders.join(', ')} };
    let ids;
    export async function prepareLocale(lang) {
      if (!Object.hasOwn(load, lang) || tables[lang].activities) return;
      const [names, [labels, phrases]] = await Promise.all([ids || ${await packed('ui-keys', activities)}, load[lang]()]);
      ids = names;
      const table = tables[lang];
      keys.forEach((k, i) => { table[k] = labels[i]; });
      table.activities = Object.fromEntries(names.map((k, i) => [k, phrases[i]]));
    }`;
}
