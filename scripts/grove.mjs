// Authoring only. JarenJS compiles and checks these tables here, so its
// compilers never enter the PWA.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { compileMessageTemplate } from '@jarenjs/core/message';
import { compileFsm, compileDag } from '@jarenjs/flow';
import { JarenValidator } from '@jarenjs/validate';
import { buildSea } from './grove-voyage.mjs';
import { buildChorus } from './grove-chorus.mjs';
import { buildClock } from './grove-clock.mjs';
import { buildGuide } from './grove-guide.mjs';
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
import { cues, tasks } from '../src/grove/content.js';
import { languages } from '../src/locales.js';
import { phrase } from '../src/i18n/text.js';

// The suite releases in lockstep. The generated headers carry this version,
// so an upgrade stays stale until the tables are regenerated.
const installed = createRequire(import.meta.url);
const { version: jaren } = installed('@jarenjs/flow/package.json');
for (const name of ['core', 'json', 'validate']) assert.equal(installed(`@jarenjs/${name}/package.json`).version, jaren, name);

const object = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const validator = new JarenValidator();
// The slots as the game reads them, in all nine language settings.
const slots = (text) => [...compileMessageTemplate(text).parameters].sort();
const sameSlots = ({ nl, en }, id) => {
  for (const lang of Object.keys(languages)) assert.deepEqual(slots(phrase(lang, nl, en)), slots(en), `${id} in ${lang}`);
};
const short = { type: 'string', minLength: 1, maxLength: 100, pattern: '^[^<>]+$' };
const cue = validator.compile(object({ en: short, nl: short }));
for (const [id, messages] of Object.entries({ ...cues, ...festivalCues })) {
  assert(cue(messages), id);
  sameSlots(messages, id);
}
const villageLine = { ...short, maxLength: 180 };
const villageCue = validator.compile(object({ en: villageLine, nl: villageLine }));
const villageMessages = { ...mail, ...clues, ...story, ...reading, ...notes, ...moonLines, ...dailyLines, ...grocerLines };
assert.equal(Object.keys(villageMessages).length,
  [mail, clues, story, reading, notes, moonLines, dailyLines, grocerLines].reduce((n, table) => n + Object.keys(table).length, 0), 'duplicate village cue');
for (const [id, messages] of Object.entries(villageMessages)) {
  assert(villageCue(messages), id);
  sameSlots(messages, id);
}
console.log('Verified village messages in', Object.keys(languages).length, 'language settings', Object.keys(villageMessages).length);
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

verifyFestival({ validator, object });
function publish(file, text) {
  const path = 'src/grove/vendor/' + file;
  if (process.argv.includes('--write')) writeFileSync(path, text);
  else assert.equal(readFileSync(path, 'utf8'), text, 'stale ' + path);
}
publish('flow.js', `// Generated by scripts/grove.mjs with @jarenjs/flow ${jaren}\nexport const flow = ${JSON.stringify(table, null, 2)};\n`);
buildGuide({ compileFsm, publish, jaren });
await buildSea({ compileDag, publish, jaren });
await buildChorus({ compileDag, publish, jaren });
await buildClock({ compileDag, publish, jaren });
console.log('Verified all 35 ferry state/event combinations and their content');
