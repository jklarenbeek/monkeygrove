import { test } from 'vitest';
import assert from 'node:assert/strict';
import { compileMessageTemplate } from '@jarenjs/core/message';
import { de, en, es, fr, nl, pt, ru } from '../src/i18n/tables.js';
import { fill } from '../src/i18n/text.js';

test('every key exists in both English and Dutch — no half-translated strings', () => {
  const enKeys = new Set(Object.keys(en));
  const nlKeys = new Set(Object.keys(nl));
  const missingInNl = [...enKeys].filter((k) => !nlKeys.has(k));
  const missingInEn = [...nlKeys].filter((k) => !enKeys.has(k));
  assert.deepEqual(missingInNl, [], `keys present in en but missing from nl: ${missingInNl.join(', ')}`);
  assert.deepEqual(missingInEn, [], `keys present in nl but missing from en: ${missingInEn.join(', ')}`);
});

test('no translation is blank', () => {
  for (const [k, v] of Object.entries(en)) assert.ok(String(v).trim().length, `en '${k}' is blank`);
  for (const [k, v] of Object.entries(nl)) assert.ok(String(v).trim().length, `nl '${k}' is blank`);
});

// Ask the formatter itself which slots a message has. A second expression
// could accept a slot that the game never fills.
const slots = (text) => [...compileMessageTemplate(text).parameters].sort();

test('every translation of a message and an activity keeps the slots of its source', () => {
  for (const [lang, table] of Object.entries({ nl, de, ru, es, pt, fr })) {
    const { activities = {}, ...core } = table;
    for (const [key, text] of Object.entries(core)) assert.deepEqual(slots(text), slots(en[key]), `${lang} ${key}`);
    for (const [source, text] of Object.entries(activities)) assert.deepEqual(slots(text), slots(source), `${lang} ${source}`);
  }
});

test('messages use only the slot spelling that every formatter agrees on', () => {
  for (const [lang, table] of Object.entries({ en, nl, de, ru, es, pt, fr })) {
    const { activities = {}, ...core } = table;
    for (const text of [...Object.values(core), ...Object.keys(activities), ...Object.values(activities)]) {
      assert.doesNotMatch(text, /\{\{/, lang);
      for (const slot of slots(text)) assert.match(slot, /^\w+$/, `${lang} ${text}`);
    }
  }
});

test('values enter a message as text, and never become part of its template', () => {
  assert.equal(fill('{a} and {b}', { a: '{b}', b: '$& {{x' }), '{b} and $& {{x');
  assert.equal(fill('{a} and {b}', { a: 0 }), '0 and {b}');
  assert.equal(fill('{0} + {1} = {0}', [1, null]), '1 + null = 1');
  assert.equal(fill('{n}', {}), '{n}');
  // The same template serves another explorer.
  assert.equal(fill('Hi {name}', { name: 'Bo & <Li>' }), 'Hi Bo & <Li>');
  assert.equal(fill('Hi {name}', { name: 'Pim' }), 'Hi Pim');
});

// "3 €" on two lines reads as two things. French also writes a space before ? ! : ; and », and without
// this the mark begins a line of its own. The space that holds them together looks the same (U+00A0).
test('a number keeps its unit, and a French sentence its last mark, at the end of a line', () => {
  const unit = /[\d}½¼¾] (?:€|%|[cdm]?m[²³]?|km[²³]?|k?g|[cdm]?l|min|°C|км|[смд]?м[²³]?|к?г|м?л|мин)(?![\p{L}\d])/u;
  for (const [lang, { activities = {}, ...core }] of Object.entries({ de, ru, es, pt, fr }))
    for (const text of [...Object.values(core), ...Object.values(activities)]) {
      assert.doesNotMatch(text, unit, `${lang}: use a no-break space (U+00A0) before the unit`);
      if (lang === 'fr') assert.doesNotMatch(text, /\S [?!:;»]|« /, 'fr: use a no-break space (U+00A0) before the mark');
    }
});
