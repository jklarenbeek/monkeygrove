import assert from 'node:assert/strict';
import { test } from 'vitest';
import { story } from '../src/chorus/book.js';
import { journal, change, passages } from '../src/voyage/book.js';
import { pattern } from '../src/voyage/sea.js';
import { languages, baseLanguage } from '../src/locales.js';

test('a new player can sail to all eight stories, unlock every ending and alter earlier stories', () => {
  const p = {};
  function play(i, ending) {
    for (let step = 0; step <= 4; step++) {
      const row = story(p).sea.islands[i];
      assert(row.open);
      assert.equal(row.step, step);
      p.voyage = change(p.voyage, row, i, step === 4 ? ending : 0);
      assert(p.voyage);
    }
  }
  assert(!story(p).sea.islands[0].secret);
  assert(story({ trail: { millletter: { done: true } } }).sea.islands[2].secret);
  assert.equal(change(undefined, story(p).sea.islands[7], 7), null);
  play(0, 1);
  assert.equal(story(p).paths[0], 1);
  assert.equal(story(p).gifts[0], 0);
  assert(story(p).sea.islands[1].secret);
  for (let i = 1; i < 8; i++) play(i, 1);
  assert(story(p).open.slice(0, 6).every(Boolean));
  assert(!story(p).open[6]);
  const first = pattern(7, story(p));
  play(2, 2);
  assert.deepEqual(story(p).sea.recent, [2, 7, 6, 5, 4, 3, 1, 0]);
  assert.notDeepEqual(pattern(7, story(p)), first);
  for (const n of [2, 3]) for (let i = 0; i < 8; i++) play(i, n);
  assert(story(p).sea.islands.every(v => v.seen === 7 && v.last === 3));
  assert.deepEqual(story(p).paths, [3, 3, 3]);
  assert.equal(story(p).coda, 0);
  assert.equal(passages({ v: 1, chapters: [{ seen: -1, last: 100 }] }, 0).visits, 0);
  assert.deepEqual(journal(null), journal({ v: 1, chapters: [null] }));
});

test('each language has all scenes, secrets, choices and distinct consequences', async () => {
  let keys;
  for (const l of new Set(Object.keys(languages).map(baseLanguage))) {
    const { default: w } = await import('../src/voyage/text/' + l + '.js');
    keys ??= Object.keys(w);
    assert.deepEqual(Object.keys(w), keys);
    for (let i = 0; i < 8; i++) {
      for (const k of 'tabs') assert(w[k + i].length > 8);
      assert.equal(new Set(w['e' + i].split('~')).size, 6);
    }
  }
});
