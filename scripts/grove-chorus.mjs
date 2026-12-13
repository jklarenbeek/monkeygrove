// The finite graph runs in JarenJS at authoring time. Ship its complete
// result table so even a first visit in airplane mode has all paths.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

export async function buildChorus({ compileDag, publish }) {
  const doc = JSON.parse(readFileSync(new URL('./chorus.dag.json', import.meta.url), 'utf8'));
  const keys = ['frogs', 'bridge', 'mill', 'pizza', 'stars', 'train'];
  const memories = ['letter', 'ferry', 'moon', 'lights'];
  const dag = compileDag(doc, { tasks: {
    first: ({ input }) => ({ heard: input, open: true }),
    path: ({ input: { first, second, heard, clue } }) => ({
      heard, open: heard || clue || (first.heard && (!second || second.heard)),
    }),
    reunion: ({ input }) => {
      const voices = keys.map(key => input[key]);
      const finale = voices.every(v => v.heard);
      return voices.reduce((n, v, i) => n | (Number(v.open) << i), finale ? 64 : 0);
    },
  } });
  const table = [];
  for (let i = 0; i < 1024; i++) {
    const input = Object.fromEntries([...keys, ...memories].map((k, n) => [k, !!(i & (1 << n))]));
    const row = await dag.run(input);
    assert.equal((row & 64) > 0, (i & 63) === 63);
    assert.equal(row & i & 63, i & 63);
    assert.ok((row & ~i & 63) || (row & 64));
    table.push(row);
  }
  assert.equal(table[0], 3);
  assert.equal(table[960], 63);
  const rows = Array.from({ length: 16 }, (_, i) => '  ' + table.slice(64 * i, 64 * (i + 1)).join(',') + ',');
  publish('chorus.js', '// Generated from scripts/chorus.dag.json with @jarenjs/flow 0.275.1\n' +
    'export const voices = ' + JSON.stringify([...keys, 'concert']) + ';\n' +
    'export const links = [\n' + rows.join('\n') + '\n];\n');
  console.log('Verified all 1024 combinations of island memories and voices with JarenJS');
}
