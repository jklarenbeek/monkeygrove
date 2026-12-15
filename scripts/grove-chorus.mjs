// The finite graph runs in JarenJS at authoring time. Ship its complete
// result table so even a first visit in airplane mode has all paths.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

export async function buildChorus({ compileDag, publish, jaren }) {
  const doc = JSON.parse(readFileSync(new URL('./chorus.dag.json', import.meta.url), 'utf8'));
  const keys = ['frogs', 'bridge', 'mill', 'pizza', 'stars', 'train'];
  const memories = ['letter', 'ferry', 'moon', 'lights'];
  const seals = ['moth', 'whale', 'tower', 'song'];
  const dag = compileDag(doc, { tasks: {
    // Prior visits are memories rather than back edges in a single visit.
    gifts: ({ input: m }) => ({
      letter: m.letter || !!m.moth, ferry: m.ferry || !!m.whale,
      moon: m.moon || !!m.tower, lights: m.lights,
      coda: m.moth && m.whale && m.tower ? (m.song ? 2 : 1) : 0,
      // Three gears in the last door turn by the chosen ending numbers.
      // Turning even one gear changes the room on the other side.
      room: m.moth && m.whale && m.tower ? 1 + (m.moth + m.whale + m.tower) % 3 : 0,
    }),
    // Bits 0/1 unlock the two additional paths. Bits 2/3 carry the
    // actual visitor, so a shortcut never invents a prior encounter.
    tale: ({ input: m }) => Number(m.old || !!m.first) | (Number(!!m.second || m.song || !!m.lantern) << 1)
      | (Number(!!m.first) << 2) | (Number(!!m.second) << 3),
    join: ({ input: { music, ink, deep, dawn, gifts } }) => ({
      music, paths: ink | (deep << 4) | (dawn << 8), room: gifts.room,
      gates: memories.reduce((n, k, i) => n | (Number(gifts[k]) << i), 0), coda: gifts.coda,
    }),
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
  const flags = (list, i) => Object.fromEntries(list.map((k, n) => [k, !!(i & (1 << n))]));
  const table = [];
  for (let i = 0; i < 1024; i++) {
    const { music: row } = await dag.run(flags([...keys, ...memories, ...seals], i));
    assert.equal((row & 64) > 0, (i & 63) === 63);
    assert.equal(row & i & 63, i & 63);
    assert.ok((row & ~i & 63) || (row & 64));
    table.push(row);
  }
  assert.equal(table[0], 3);
  assert.equal(table[960], 63);
  // Factor the graph at the four effective gates. Prove equivalence for
  // every possible album, island stamp, mystery seal and recorded tune.
  const trails = [], rooms = [];
  for (let i = 0; i < 256; i++) {
    const prior = flags([...memories, ...seals], i);
    const { gates, paths, coda } = await dag.run({ ...prior, ...flags(keys, 0) });
    trails.push(gates | (paths << 4) | (coda << 16));
  }
  for (let k = 0; k < 64; k++) {
    const choices = { moth: k & 3, whale: (k >> 2) & 3, tower: k >> 4 };
    const visitor = (choices.moth ? 16 : 0) | (choices.whale ? 32 : 0) | (choices.tower ? 64 : 0);
    for (let i = 0; i < 32; i++) {
      const prior = { ...flags([...memories, 'song'], i), ...choices };
      const row = trails[(i & 15) | visitor | (i & 16 ? 128 : 0)];
      const gates = row & 15, paths = (row >> 4) & 4095, coda = row >> 16;
      for (let j = 0; j < 64; j++) {
        const actual = await dag.run({ ...prior, ...flags(keys, j) });
        if (!i && !j) rooms.push(actual.room);
        assert.deepEqual(actual, { gates, paths, coda, room: rooms[k], music: table[j | (gates << 6)] });
      }
    }
  }
  const rows = Array.from({ length: 16 }, (_, i) => '  ' + table.slice(64 * i, 64 * (i + 1)).join(',') + ',');
  publish('chorus.js', `// Generated from scripts/chorus.dag.json with @jarenjs/flow ${jaren}\n` +
    'export const voices = ' + JSON.stringify([...keys, 'concert']) + ';\n' +
    'export const links = [\n' + rows.join('\n') + '\n];\n' +
    'export const trails = ' + JSON.stringify(trails) + ';\n' +
    'export const rooms = ' + JSON.stringify(rooms) + ';\n');
  console.log('Verified all 131072 JarenJS music, story and ending combinations');
}
