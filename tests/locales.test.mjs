import { test } from 'vitest';
import assert from 'node:assert/strict';
import { packMessages } from '../scripts/pack-messages.mjs';
import { de, ru, en, nl, es, pt, fr } from '../src/i18n/tables.js';
import { countForms, message, phrase } from '../src/i18n/text.js';
import { browserLanguage, languages, localSpeech, measure } from '../src/locales.js';
import { migrate } from '../src/state.js';
import { localVoice } from '../src/language/course.js';
import { NZ } from '../src/language/curricula.js';
import { SKILLS } from '../src/language/items.js';
import { narrator } from '../src/grove/words.js';
import { cues } from '../src/grove/content.js';
import { festivalCues } from '../src/grove/festival-cues.js';
import { mail } from '../src/villages/letters.js';
import { clues } from '../src/villages/riddles.js';
import { notes } from '../src/villages/guide-notes.js';
import { reading } from '../src/villages/reading.js';
import { story } from '../src/villages/story.js';
import { moonLines } from '../src/villages/moon-lines.js';
import { dailyLines } from '../src/villages/daily-lines.js';
import { grocerLines } from '../src/villages/groceries.js';
import { roles } from '../src/expeditions/book.js';
import { mission } from '../src/expeditions/cases.js';
import { puzzle } from '../src/splash/pool.js';

const locales = Object.keys(languages);
const noLatinWords = s => assert.doesNotMatch(s.replace(/\{\w+\}|<[^>]*>/g, ''), /[A-Za-z]{2,}/);

// Build every language pack with production Zopfli before checking the decoded text.
test('the offline build loads complete additional language packs independently', { timeout: 12_000 }, async () => {
  const packed = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(await packMessages()));
  assert.deepEqual(packed.ru, {});
  await packed.prepareLocale('de');
  assert.deepEqual(packed.de, de);
  assert.deepEqual(packed.ru, {});
  await packed.prepareLocale('ru');
  assert.deepEqual(packed.ru, ru);
  for (const [lang, table] of Object.entries({ es, pt, fr })) {
    assert.deepEqual(packed[lang], {});
    await packed.prepareLocale(lang);
    assert.deepEqual(packed[lang], table);
    assert.throws(() => phrase(lang, 'nieuw', 'unregistered'), /Untranslated/);
  }
  for (const table of [de, ru, es, pt, fr, nl]) {
    const { activities, ...core } = table;
    assert.deepEqual(Object.keys(core).sort(), Object.keys(en).sort());
    for (const [k, text] of Object.entries(core)) {
      assert.equal(text.split('|').length, en[k].split('|').length, k);
      if ([es, pt, fr].includes(table)) {
        assert.deepEqual(text.match(/<[^>]+>/g), en[k].match(/<[^>]+>/g), k);
        assert.doesNotMatch(text, /▁|875[1-9]|undefined/);
      }
      if (table === ru) noLatinWords(text);
    }
    if (table === ru) Object.values(activities).forEach(noLatinWords);
  }
  assert.throws(() => phrase('de', 'nieuw', 'unregistered'), /Untranslated/);
});

test('Russian counters inflect the authored nouns without modifying names, numbers or answers', () => {
  const cue = narrator({ picnic: { nl: '', en: 'Picnic time! {n} rolls each.' } });
  for (const [n, coin, roll] of [[1, 'банан', 'булочке'], [2, 'банана', 'булочки'], [4, 'банана', 'булочки'],
    [5, 'бананов', 'булочек'], [11, 'бананов', 'булочек'], [12, 'бананов', 'булочек'],
    [21, 'банан', 'булочке'], [22, 'банана', 'булочки'], [111, 'бананов', 'булочек']]) {
    assert.equal(phrase('ru', '', 'Together we earn {0} bananas.', n), `Вместе заработаем ${n} ${coin}.`);
    assert.equal(cue('picnic', 'ru', { n }), `Пора на пикник! Каждому по ${n} ${roll}.`);
    assert(message('ru', 'start.rolls', { n }).includes(roll));
  }
  assert.equal(phrase('ru', '', '{0} beat', '½'), '½ доли');
  assert.equal(phrase('ru', '', 'Still need {0} beats', '2½'), 'Осталось — 2½ доли');
  assert.match(phrase('ru', '', 'Tap + for my bus! {0} road tiles left.', 2), /2 участка дороги/);
  const name = '2 [a/b/c]';
  assert.equal(phrase('ru', '', 'Still need {0} beat', name).includes(name), true);
  for (const text of [...Object.values(ru.activities), ...Object.values(ru).filter(v => typeof v === 'string')]) {
    if (!text.includes('[')) continue;
    const values = Object.fromEntries([...text.matchAll(/\{(\w+)\}/g)].map(m => [m[1], 3]));
    assert.doesNotMatch(countForms('ru', text, values), /\[/);
  }
});

test('authored quantities agree with the regional number, including zero and two variables', () => {
  const cue = narrator(cues), festival = narrator(festivalCues);
  for (const [lang, singular, plural] of [['es', 'panecillo', 'panecillos'], ['pt', 'pão', 'pães'], ['fr', 'petit pain', 'petits pains']]) {
    for (const n of [0, 1, 2, 11]) {
      const expected = n + ' ' + (n === 1 || (lang === 'fr' && n === 0) ? singular : plural) + ' ';
      assert(cue('picnicWin', lang, { n }).includes(expected));
      assert(message(lang, 'start.rolls', { n }).includes(expected.slice(String(n).length)));
    }
  }
  assert.equal(phrase('pt', '', 'Together we earn {0} bananas.', 1), 'Juntos ganhamos 1 banana.');
  assert.equal(phrase('fr', '', 'Together we earn {0} bananas.', 2), 'À nous deux, on gagne 2 bananes.');
  assert.match(festival('count', 'es', { r: 1, n: 12, total: 12 }), /1 fila de 12 luces/);
  assert.match(festival('count', 'pt', { r: 12, n: 1, total: 12 }), /12 filas de 1 luz,/);
  assert.equal(phrase('xx', '', 'Unknown'), 'Unknown');
});

test('an old English save restores its library region even without a separate preference', () => {
  for (const [id, lang] of [['EN_US_MA', 'en-US'], ['EN_NZ', 'en-NZ']]) {
    const language = { v: 2, courses: { [id]: { v: 1, course: id } } };
    const save = migrate({ v: 3, profiles: [{ id: 'a', lang: 'en', language }], activeProfile: 'a', settings: { lang: 'en' } });
    assert.equal(save.profiles[0].lang, lang);
    assert.equal(save.settings.lang, lang);
    assert.deepEqual(migrate(structuredClone(save)), save);
  }
});

test('locale selection and read-aloud stay regional and local', () => {
  assert.deepEqual(['nl-BE', 'en', 'en_US', 'en-NZ', 'de-AT', 'ru-RU', 'es-MX', 'pt-BR', 'fr-CA'].map(browserLanguage), locales);
  const voices = ['en-US', 'en-NZ', 'en-GB', 'ru_RU'].map(lang => ({ localService: true, lang }));
  assert.equal(localVoice(voices, NZ, 'en-GB'), voices[2]);
  assert.equal(localSpeech(voices, 'ru'), voices[3]);
  assert.equal(localSpeech([...voices, { lang: 'de-DE', localService: false }], 'de'), undefined);
  assert.equal(phrase('en-US', '', 'Mum likes the harbour, {0}', 'Grey'), 'Mom likes the harbor, Grey');
  assert.equal(phrase('en-GB', '', 'Gray colors'), 'Grey colours');
  assert.deepEqual(phrase('ru', ['ma', 'di'], ['Mon', 'Tue']), ['Пн', 'Вт']);
  assert.equal(measure('ru', '2 kg + 10 g · 4 cm²'), '2 кг + 10 г · 4 см²');
  assert.equal(measure('de', '2 kg'), '2 kg');
  for (const lang of locales) {
    assert.notEqual(message(lang, 'hud.hint'), 'hud.hint');
    assert.match(message(lang, 'stage.beat.whole'), /^1 /);
    assert.match(message(lang, 'stage.pad'), /\{n\}/);
  }
});

test('every narrated activity, skill label and daily raft puzzle has text in each locale', () => {
  for (const group of [cues, festivalCues, mail, clues, notes, reading, story, moonLines, dailyLines, grocerLines]) {
    const say = narrator(group);
    for (const [id, cue] of Object.entries(group)) {
      const vars = Object.fromEntries([...cue.en.matchAll(/\{(\w+)\}/g)].map(m => [m[1], 3]));
      for (const lang of locales) {
        const line = say(id, lang, vars);
        assert(line && !/undefined|\{\w+\}|\[/.test(line), lang + ' ' + id);
        if (lang === 'ru') noLatinWords(line);
      }
    }
  }
  for (const lang of locales) {
    for (const skill of Object.values(SKILLS)) assert(phrase(lang, ...skill));
    for (let i = 0; i < 12; i++) {
      const p = puzzle(Math.min(i, 8), i);
      for (const pair of [p.clue, p.hint]) assert.doesNotMatch(phrase(lang, ...pair), /undefined|\{\d+\}/);
    }
  }
});

test('regional wording preserves all expedition answers across three grades and both levels', () => {
  for (const role of roles) for (const grade of [6, 7, 8]) for (const hard of [false, true]) {
    for (let round = 0; round < 36; round++) {
      let expected;
      for (const lang of locales) {
        const { lines, question, stages, result } = mission({ role, grade, hard, round }, lang);
        const answers = stages.map(step => {
          if (!step.options) return step.answer;
          assert.equal(step.options.length, new Set(step.options).size);
          assert(step.options.includes(step.answer));
          return step.options.indexOf(step.answer);
        });
        expected ||= answers;
        assert.deepEqual(answers, expected);
        if (lang === 'ru') noLatinWords([lines, question, result, ...stages.flatMap(
          s => [s.prompt, s.hint, s.options, s.unit, s.expression])].join(' '));
      }
    }
  }
});
