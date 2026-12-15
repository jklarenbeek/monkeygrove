import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

export async function buildSea({ compileDag, publish, jaren }) {
  const doc = JSON.parse(readFileSync(new URL('./voyage.dag.json', import.meta.url), 'utf8'));
  const keys = Object.keys(doc.nodes).filter(k => doc.nodes[k].run === 'crossing');
  const memories = ['letter', 'ferry', 'moon', 'lights', 'moth', 'whale', 'tower', 'song'];
  assert.equal(keys.length, 8);
  const gates = keys.map(k => doc.edges.filter(e => e.to === k && keys.includes(e.from)).map(e => keys.indexOf(e.from)));
  const dag = compileDag(doc, { tasks: {
    crossing: ({ input: { seen, neighbour, memory, ...requires } }) => ({
      seen, open: seen || Object.values(requires).every(v => v.seen), hidden: neighbour || memory,
    }),
    chart: ({ input }) => {
      const flags = name => keys.reduce((bits, k, i) => bits | (Number(input[k][name]) << i), 0);
      // The first six visits open a pair of routes per book. Winter
      // unlocks the train and the final atlas opens all side concerts.
      const visits = flags('seen');
      const returns = (visits & 63) | (visits & 128 ? 15 << 6 : (visits & 64 ? 8 << 6 : 0));
      return flags('open') | (flags('hidden') << 8) | (returns << 16);
    },
  } });
  const flags = (list, i) => Object.fromEntries(list.map((k, n) => [k, !!(i & (1 << n))]));
  const run = (i, j) => dag.run({ ...flags(keys, i), ...flags(memories, j) });
  const routes = [], echoes = [];
  for (let i = 0; i < 256; i++) {
    const row = await run(i, 0);
    assert.equal(row & i, i);
    assert(i === 255 || (row & 255 & ~i));
    routes.push(row);
    echoes.push(((await run(0, i)) >> 8) & 255);
  }
  for (let i = 0; i < 256; i++) for (let j = 0; j < 256; j++) {
    assert.equal(await run(i, j), routes[i] | (echoes[j] << 8));
  }
  publish('sea.js', `// Generated from scripts/voyage.dag.json with @jarenjs/flow ${jaren}\n` +
    Object.entries({ gates, routes, echoes }).map(([name, list]) => 'export const ' + name + ' = ' + JSON.stringify(list) + ';\n').join(''));
  console.log('Verified all 65536 JarenJS Star Sea visits and memories');
}
