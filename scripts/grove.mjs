// Authoring only. JarenJS comes from the lockfile. TangleAI still needs the
// checkout or package tree in GROVE_TOOLS. The PWA depends on neither.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { compileFsm, compileDag } from '@jarenjs/flow';
import { JarenValidator } from '@jarenjs/validate';
import { buildSea } from './grove-voyage.mjs';
import { buildChorus } from './grove-chorus.mjs';
import { buildMentor } from './grove-mentor.mjs';
import { verifyFestival } from './grove-festival.mjs';
import { grocerLines } from '../src/villages/groceries.js';
import { dailyLines } from '../src/villages/daily-lines.js';
import { moonLines } from '../src/villages/moon-lines.js';
import { notes } from '../src/villages/guide-notes.js';
import { reading } from '../src/villages/reading.js';
import { mail } from '../src/villages/letters.js';
import { clues } from '../src/villages/riddles.js';
import { story } from '../src/villages/story.js';
import { festivalCues } from '../src/grove/festival-cues.js';
import { cues, tasks, allowedHints } from '../src/grove/content.js';

const root = resolve(process.env.GROVE_TOOLS || '../tangleai');
const from = createRequire(resolve(root, 'package.json'));
const lib = (id) => import(from.resolve(id));
// The suite releases in lockstep. The generated headers carry this version,
// so an upgrade stays stale until the tables are regenerated.
const installed = createRequire(import.meta.url);
const { version: jaren } = installed('@jarenjs/flow/package.json');
const tangle = '0.100.0';
for (const name of ['core', 'json', 'validate']) assert.equal(installed(`@jarenjs/${name}/package.json`).version, jaren, name);
assert.equal(from('@jarenjs/core/package.json').version, jaren, 'JarenJS in GROVE_TOOLS');
for (const name of ['context', 'models', 'memory', 'core']) assert.equal(from(`@tangleai/${name}/package.json`).version, tangle, name);
const { createChatClient } = await lib('@tangleai/models/client');
const { createStructuredOutput } = await lib('@tangleai/models/structured');
const { createScriptedFetch } = await lib('@tangleai/models/testing');

const object = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const validator = new JarenValidator();
const short = { type: 'string', minLength: 1, maxLength: 100, pattern: '^[^<>]+$' };
const cue = validator.compile(object({ en: short, nl: short }));
for (const [id, messages] of Object.entries({ ...cues, ...festivalCues })) {
  assert(cue(messages), id);
  const vars = (s) => (s.match(/\{\w+\}/g) || []).sort();
  assert.deepEqual(vars(messages.nl), vars(messages.en), id);
}
const villageLine = { ...short, maxLength: 180 };
const villageCue = validator.compile(object({ en: villageLine, nl: villageLine }));
const villageMessages = { ...mail, ...clues, ...story, ...reading, ...notes, ...moonLines, ...dailyLines, ...grocerLines };
assert.equal(Object.keys(villageMessages).length,
  [mail, clues, story, reading, notes, moonLines, dailyLines, grocerLines].reduce((n, table) => n + Object.keys(table).length, 0), 'duplicate village cue');
for (const [id, messages] of Object.entries(villageMessages)) {
  assert(villageCue(messages), id);
  const vars = (s) => (s.match(/\{\w+\}/g) || []).sort();
  assert.deepEqual(vars(messages.nl), vars(messages.en), id);
}
console.log('Verified village messages in both languages', Object.keys(villageMessages).length);
const task = validator.compile(object({
  total: { type: 'integer', minimum: 2, maximum: 12 }, groups: { enum: [2, 3] },
  scene: { enum: ['ferry', 'picnic'] },
}));
for (const item of tasks) {
  assert(task(item));
  assert(item.scene !== 'ferry' || item.groups === 2);
}
// Project only unconditional transitions. Anything outside this schema fails closed.
const states = ['play', 'compare', 'pair', 'small', 'won'];
const events = ['help', 'match', 'next', 'try', 'win', 'move'];
const transitions = [
  ['play', 'help', 'compare'], ['play', 'match', 'pair'],
  ['compare', 'try', 'play'], ['compare', 'next', 'pair'], ['pair', 'next', 'small'], ['small', 'try', 'play'],
  ...states.slice(0, -1).flatMap((s) => [[s, 'win', 'won'], [s, 'move', 'play']]),
].map(([from, event, to]) => ({ from, event, to }));
const state = { enum: states };
const definition = { $fsm: '0.1', initial: 'play', states, transitions };
const valid = validator.compile(object({
  $fsm: { const: '0.1' }, initial: state, states: { type: 'array', uniqueItems: true, items: state },
  transitions: { type: 'array', items: object({ from: state, event: { enum: events }, to: state }) },
}));
assert(valid(definition));
assert(!valid({ ...definition, transitions: [{ ...transitions[0], guard: true }] }));
const fsm = compileFsm(definition);
const table = Object.fromEntries(fsm.states.map((s) => [s,
  Object.fromEntries(fsm.events(s).map((e) => [e, fsm.step(s, e).state]))]));
for (const s of states) for (const e of [...events, 'unknown']) assert.equal(table[s][e] ?? s, fsm.step(s, e).state);

// The test transport can only ever receive synthetic counts. No AI service in the PWA.
const { fetch, calls } = createScriptedFetch(['{"hintId":"compare"}', '{"hintId":"pair"}',
  '{"hintId":"array"}', '{"hintId":"answer"}', '{"hintId":"compare","answer":5}', 'invalid']);
const client = createChatClient({ provider: 'custom', baseUrl: 'https://test.invalid/v1', model: 'script', fetch, structured: 'json_schema' });
const schema = object({ hintId: { enum: [...allowedHints, 'array'] } });
const choose = createStructuredOutput({ client, schema, name: 'choose_hint', maxRepairs: 0 });
for (const expected of ['compare', 'pair', null, null, null, null]) {
  const reply = await choose.generate([{ role: 'user', content: JSON.stringify({ task: 'share', counts: [6, 4, 5, 5] }) }]);
  assert.equal(reply.ok && allowedHints.includes(reply.value.hintId) ? reply.value.hintId : null, expected);
}
assert.equal(calls.length, 6);
await verifyFestival({ validator, object, createChatClient, createStructuredOutput, createScriptedFetch });
const result = await build({
  stdin: {
    contents: "export {compileMessageCatalog} from '@jarenjs/core/message'; export {createSlotLedgerStorage} from '@tangleai/context/storage/slot';",
    resolveDir: root,
  },
  format: 'esm', bundle: true, write: false, target: 'es2022', platform: 'browser',
});
function publish(file, text) {
  const path = 'src/grove/vendor/' + file;
  if (process.argv.includes('--write')) writeFileSync(path, text);
  else assert.equal(readFileSync(path, 'utf8'), text, 'stale ' + path);
}
const code = result.outputFiles[0].text.replace(/^\/\/ .+$/gm, '').trim();
const digest = createHash('sha256').update(code).digest('hex');
publish('runtime.js', `// Generated by scripts/grove.mjs • JarenJS ${jaren} + TangleAI ${tangle} (MIT) • ${digest}\n${code}\n`);
publish('flow.js', `// Generated by scripts/grove.mjs with @jarenjs/flow ${jaren}\nexport const flow = ${JSON.stringify(table, null, 2)};\n`);
await buildSea({ compileDag, publish, jaren });
await buildChorus({ compileDag, publish, jaren });
await buildMentor({ root, lib, validator, compileFsm, publish, jaren, tangle });
for (const name of ['@jarenjs/core', '@tangleai/context', '@tangleai/memory']) {
  publish(name.split('/')[1] + '.LICENSE', readFileSync(resolve(root, 'node_modules', name, 'LICENSE'), 'utf8'));
}
console.log('Verified all 35 state/event combinations, content, six ferry replies and runtime', digest);
