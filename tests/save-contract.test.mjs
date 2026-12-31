// A healthy save described once. The schema compiler runs here, never in the game.
// The fixtures are literals. Building them with the current writers would let a
// changed writer approve its own output.
import { beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JarenValidator } from '@jarenjs/validate';
import { languages } from '../src/locales.js';
import { createProfile, loadSave, migrate, persistNow } from '../src/state.js';
import { tasks } from '../src/grove/content.js';
import { Quest, openTutor } from '../src/grove/quest.js';

const schema = JSON.parse(readFileSync(new URL('./save.schema.json', import.meta.url), 'utf8'));
const check = new JarenValidator({ collectErrors: true }).compile(schema);
const faults = (save) => check(save).errors.map((e) => `${e.instancePath} ${e.keyword}`);
const copy = (value) => JSON.parse(JSON.stringify(value));

const played = {
  trail: { sharing: { done: 1, solo: 0, level: 1, run: -1, round: 1, recent: [1] } },
  grove: {
    sharing: {
      total: 6, groups: 2, scene: 'ferry', completed: true, aided: true, hint: 'compare',
      firstFull: [2, 4], matchedFirst: false,
    },
  },
  post: {
    plays: [0, 1, 0, 0, 0, 0, 0, 0, 0], flights: 0, level: 2, gift: null,
    yards: [{ roof: 0, crop: 0, water: 0 }, { roof: 2, crop: 1, water: 0 }, { roof: 0, crop: 0, water: 0 }],
    mimi: {
      v: 1, used: 2,
      weights: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 13, 5, 2, 10, 10, 10,
        10, 10, 20, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10],
    },
  },
  expeditions: {
    rows: {
      hotel7F: {
        role: 'hotel', grade: 7, hard: false, domain: 'ratio', done: 1, turn: 1,
        lastSolo: false, solo: 0, support: [0, 0, 1, 0],
      },
    },
    bookmarks: { detective7S: { role: 'detective', grade: 7, hard: true, round: 0, index: 2, help: 2 } },
    weights: [10, 10, 10, 10, 10, 10, 10, 5, 10, 10, 10, 10],
    last: 'hotel7F',
    draft: { role: 'trade', grade: 7, hard: false, round: 0, index: 0, help: 0 },
  },
};

const comfort = {
  sfx: true, music: false, reduceMotion: null, dyslexiaFont: true, highContrast: false, colorblind: false,
  textScale: 1.15, season: 'winter', phase: 'auto', weather: 'snow', graphics: 'low', ambience: true, retro: true,
};

const version3 = (lang) => ({
  v: 3, activeProfile: 'p3', settings: { lang, ...comfort },
  profiles: [{ id: 'p3', name: 'Pim', lang, bananas: 41, created: 1781500000000, ...played }],
});

// A street and a shore of the old bays, an island from the mist, and the receipts that go with them.
const sea = {
  v: 1, seat: 12, shelf: [[0, 2], { v: 1, from: [1, 0], land: [[7, 16, 0, 0, 'rggrgg']] }], done: [0, 3, 8],
  isles: [{ v: 1, from: [0, 0], land: [[10, 0, 0, 0, 'rggggg'], [11, 4, 3, 1, 'gggrgg']] }, null,
    { v: 1, no: 5, land: [[12, 17, 0, 0, 'wggwgg']] }, null, null],
};

const fixtures = {
  'version 3 with islands in the sea': {
    v: 3, activeProfile: 'p1', settings: { lang: 'nl', sfx: true, music: true },
    profiles: [{ id: 'p1', name: 'Noor', lang: 'nl', created: 1, sea }],
  },
  'version 1': {
    v: 1, activeProfile: 'p1', settings: { lang: 'en', sfx: true, music: true },
    profiles: [{ id: 'p1', name: 'Old', bananas: 12, created: 1 }],
  },
  'version 2 with one shop': {
    v: 2, activeProfile: 'p1', settings: { lang: 'en', sfx: true, music: true },
    profiles: [{
      id: 'p1', name: 'Partial', created: 1,
      business: { shopCoins: 555, stock: { flour: 2 }, progress: { money_make_amounts: { attempts: 4, correct: 3 } } },
    }],
  },
  'version 3 with the former German library': {
    v: 3, activeProfile: 'p1', settings: { lang: 'nl', sfx: true, music: true, germanLibrary: true },
    profiles: [{ id: 'p1', name: 'Lotte', lang: 'nl', created: 1 }],
  },
  ...Object.fromEntries(Object.keys(languages).map((lang) => ['version 3 in ' + lang, version3(lang)])),
};

beforeEach(() => {
  Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-US' }, configurable: true });
});

for (const [name, fixture] of Object.entries(fixtures)) {
  test(`${name} meets the save contract, and a second migration changes nothing`, () => {
    const first = JSON.stringify(migrate(copy(fixture)));
    assert.deepEqual(faults(JSON.parse(first)), []);
    assert.equal(JSON.stringify(migrate(JSON.parse(first))), first);
  });
}

test('migration keeps the progress and comfort choices of a version 3 save', () => {
  for (const lang of Object.keys(languages)) {
    const save = copy(migrate(version3(lang)));
    const [profile] = save.profiles;
    for (const [key, value] of Object.entries(played)) assert.deepEqual(profile[key], value, `${lang} ${key}`);
    assert.deepEqual(save.settings, { lang, ...comfort });
    assert.equal(profile.bananas, 41);
    assert.equal(profile.lang, lang);
  }
});

test('a new explorer is stored in the same shape', () => {
  const data = new Map();
  globalThis.localStorage = {
    getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)), removeItem: (k) => data.delete(k),
  };
  loadSave();
  createProfile('Ari', { age: 8, today: '2026-06-15' });
  assert(persistNow());
  const stored = JSON.parse(data.get('monkeygrove.save'));
  assert.deepEqual(faults(stored), []);
  assert.equal(JSON.stringify(migrate(copy(stored))), JSON.stringify(stored));
});

test('every ferry and picnic summary is stored in the same shape', async () => {
  const save = migrate(version3('nl'));
  const [profile] = save.profiles;
  const tutor = openTutor(profile, () => profile, () => true);
  for (const index of tasks.keys()) for (const help of [0, 1, 2, 3]) {
    const quest = new Quest(index);
    for (let i = 0; i < help; i++) quest.help();
    while (quest.state !== 'won' && quest.board.pile > quest.board.remainder) quest.tap(quest.board.counts.indexOf(Math.min(...quest.board.counts)));
    quest.leave();
    assert.equal(quest.state, 'won', `${index} ${help}`);
    await tutor.set('sharing', quest.summary());
    assert.deepEqual(profile.grove, { sharing: quest.summary() });
    assert.deepEqual(faults(copy(save)), [], `${index} ${help}`);
  }
});

// Break a migrated copy. Migration itself would repair most of these.
test('the contract names the place of each fault', () => {
  const healthy = JSON.stringify(migrate(version3('nl')));
  const broken = (change) => {
    const save = JSON.parse(healthy);
    change(save, save.profiles[0]);
    return faults(save);
  };
  assert.deepEqual(broken(() => {}), []);
  for (const [fault, change] of [
    ['/profiles/0/post/mimi/weights/14 maximum', (s, p) => { p.post.mimi.weights[14] = 21; }],
    ['/profiles/0/post/mimi/weights minItems', (s, p) => { p.post.mimi.weights.pop(); }],
    ['/profiles/0/post/mimi/used maximum', (s, p) => { p.post.mimi.used = 8; }],
    ['/profiles/0/expeditions/weights/7 minimum', (s, p) => { p.expeditions.weights[7] = 1; }],
    ['/profiles/0/grove/sharing/aided type', (s, p) => { p.grove.sharing.aided = 'yes'; }],
    ['/profiles/0 required', (s, p) => { delete p.math; }],
    ['/settings/retro type', (s) => { s.settings.retro = 'on'; }],
    ['/settings/sfx type', (s) => { s.settings.sfx = null; }],
    [' required', (s) => { delete s.settings; }],
  ]) assert(broken(change).includes(fault), `${fault} in ${JSON.stringify(broken(change))}`);
  // A key no screen reads points to a misspelled binding.
  assert(broken((s) => { s.settings.sound = true; }).some((f) => f.startsWith('/settings')));
  assert(broken((s, p) => { p.grove.revision = 1; }).some((f) => f.startsWith('/profiles/0/grove')));
});

test('the contract lists the languages the game offers', () => {
  assert.deepEqual([...schema.$defs.lang.enum].sort(), Object.keys(languages).sort());
});
