// Offline, synthetic contract test only. The two sets are hand-written
// independently. Neither the messages nor the provider enter the PWA.
import assert from 'node:assert/strict';
import { seed } from '../src/grove/lanterns.js';
import { admit, choices, festival, localChoice, nextGoal, options } from '../src/grove/festival.js';

const practice = [
  { rows: 3, choice: 'two', expect: 'two' },
  { rows: 4, choice: 'turn', expect: 'turn' },
  { rows: 2, choice: 'three', expect: 'three' },
];

const evaluation = [
  { rows: 2, early: true, choice: 'four', expect: 'three', different: true },
  { rows: 4, found: [2], choice: 'turn', expect: 'turn' },
  { rows: 3, found: [2], choice: 'turn', expect: 'four', different: true },
  { rows: 3, found: [4], choice: 'two', expect: 'two' },
  { rows: 3, early: true, choice: 'turn', expect: 'two', reject: 'early' },
  { rows: 2, found: [4], choice: 'turn', expect: 'three', reject: 'six rows' },
  { rows: 4, choice: 'four', expect: 'turn', reject: 'same row' },
  { rows: 2, found: [3], choice: 'three', expect: 'four', reject: 'seen' },
  { rows: 4, choice: 'three', expect: 'turn', reject: 'stale' },
  { rows: 4, early: true, choice: 'more', expect: 'three', reject: 'unknown' },
  { rows: 2, early: true, choice: 'three', expect: 'three', reject: 'extra' },
  { rows: 3, choice: 'two', expect: 'two', reject: 'malformed' },
];

function scenario(item, i) {
  const { rows, choice, found = [], early = false, reject } = item;
  const design = { seed, rows, each: 12 / rows, paint: 0 };
  const ctx = options(design, [rows, ...found], early, i + 1);
  const reply = { key: ctx.key, choice };
  if (reject === 'stale') reply.key = options(design, [rows, ...found], early, i + 2).key;
  if (reject === 'extra') reply.text = 'unexpected';
  return { ctx, item, data: reject === 'malformed' ? 'invalid' : JSON.stringify(reply) };
}

export async function verifyFestival({ validator, object, createChatClient, createStructuredOutput, createScriptedFetch }) {
  const plan = festival();
  const cell = object({ rows: { enum: [2, 3, 4] }, each: { type: 'integer', minimum: 1, maximum: 6 },
    total: { type: 'integer', minimum: 2, maximum: 24 } });
  const list = (items, n) => ({ type: 'array', minItems: n, maxItems: n, uniqueItems: true, items });
  const valid = validator.compile(object({
    seed: { const: seed }, goal: { const: 12 }, layouts: list(cell, 18), examples: list(cell, 3),
    objects: object({ strings: { const: [2, 3, 4] }, lightsPerString: { const: [1, 2, 3, 4, 5, 6] } }),
    actions: list({ enum: ['addRow', 'removeRow', 'addLight', 'removeLight', 'turn', 'paint'] }, 6),
  }));
  assert(valid(plan));
  assert(plan.layouts.every(({ rows, each, total }) => rows * each === total));
  assert.deepEqual(plan.layouts.filter((it) => it.total === 12), plan.examples);
  assert(!valid({ ...plan, examples: plan.examples.slice(1) }));

  const schema = object({ key: { type: 'string' }, choice: { enum: choices } });
  for (const [split, cases] of Object.entries({ practice, evaluation })) {
    const tasks = cases.map(scenario);
    const { fetch, calls } = createScriptedFetch(tasks.map(({ data }) => data));
    const client = createChatClient({ provider: 'custom', baseUrl: 'https://test.invalid/v1', model: 'script',
      fetch, structured: 'json_schema' });
    const choose = createStructuredOutput({ client, schema, name: 'choose_layout', maxRepairs: 0 });
    const metrics = { cases: cases.length, local: 0, same: 0, alternative: 0, schemaErrors: 0, ruleErrors: 0, fallback: 0 };
    for (const { ctx, item } of tasks) {
      const { key, allowed } = ctx;
      const local = localChoice(ctx);
      assert.equal(local, item.expect);
      assert(admit(ctx, { key, choice: local }));
      metrics.local++;
      const result = await choose.generate([{ role: 'user', content: JSON.stringify({ key, allowed }) }]);
      const candidate = result.ok ? result.value : null;
      const accepted = admit(ctx, candidate);
      assert.equal(!!accepted, !item.reject, item.reject);
      const actual = nextGoal(ctx, candidate);
      assert(plan.examples.includes(actual.example));
      if (!accepted) {
        metrics[result.ok ? 'ruleErrors' : 'schemaErrors']++;
        metrics.fallback++;
        assert.deepEqual(actual, nextGoal(ctx));
      } else {
        assert.equal(candidate.choice !== local, !!item.different);
        metrics[item.different ? 'alternative' : 'same']++;
      }
    }
    assert.equal(calls.length, cases.length);
    console.log('Lanterns', split, metrics);
  }
}
