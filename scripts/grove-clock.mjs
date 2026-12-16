import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Twelve stories drive the wheels under the island clock: eight at sea turn four quarters, these turn
// the sun and the moon, and both together let the clock strike thirteen.
export async function buildClock({ compileDag, publish, jaren }) {
  const doc = JSON.parse(readFileSync(new URL('./clock.dag.json', import.meta.url), 'utf8'));
  const quarters = ['forest', 'sea', 'tower', 'band'];
  const stories = ['pocket', 'fog', 'rain', 'library', 'rail', 'reef', 'winter', 'atlas', 'ink', 'deep', 'dawn', 'concert'];
  const pairs = quarters.map(q => ['first', 'second', 'own'].map(port =>
    stories.indexOf(doc.edges.find(e => e.to === q && e.port === port).select.slice(2))));
  assert.deepEqual(pairs.flat().sort((a, b) => a - b), stories.map((_, i) => i));
  const dag = compileDag(doc, { tasks: {
    quarter: ({ input: { first, second, own } }) => ({ on: first && second && own }),
    half: ({ input: { first, second } }) => ({ on: first.on && second.on }),
    strike: ({ input: { first, second, ...rest } }) => quarters.reduce((n, q, i) => n | (Number(rest[q].on) << i), 0)
      | (Number(first.on) << 4) | (Number(second.on) << 5) | (Number(first.on && second.on) << 6),
  } });
  const run = bits => dag.run(Object.fromEntries(stories.map((id, i) => [id, !!(bits & (1 << i))])));
  // A quarter only looks at its own three stories, so sixteen rows hold every answer.
  const wheels = [];
  for (let i = 0; i < 16; i++) wheels.push(await run(pairs.reduce((n, list, q) => i & (1 << q) ? list.reduce((m, s) => m | (1 << s), n) : n, 0)));
  for (let bits = 0; bits < 4096; bits++) {
    const row = pairs.reduce((n, list, q) => list.every(s => bits & (1 << s)) ? n | (1 << q) : n, 0);
    assert.equal(await run(bits), wheels[row]);
  }
  publish('clock.js', `// Generated from scripts/clock.dag.json with @jarenjs/flow ${jaren}\n` +
    Object.entries({ quarters: pairs, wheels }).map(([name, list]) => 'export const ' + name + ' = ' + JSON.stringify(list) + ';\n').join(''));
  console.log('Verified all 4096 JarenJS island clock states');
}
