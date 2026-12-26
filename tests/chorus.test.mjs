import { phrase } from '../src/i18n/text.js';
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readAlbum } from '../src/chorus/album.js';
import { story, keep } from '../src/chorus/book.js';
import { puzzle, accepts, melody } from '../src/chorus/games.js';
import { guide, question } from '../src/chorus/words.js';
import { songs } from '../src/music/beach/songs.js';
import { player } from '../src/music/beach/player.js';
import { ownBar } from '../src/music/beach/sky.js';
import { links } from '../src/grove/vendor/chorus.js';

const done = { done: 1 };

test('story joins accept old activities in any order and never skip the concert prerequisites', () => {
  assert.deepEqual(story({}).open, [true, true, false, false, false, false, false]);
  const trail = { millletter: done, sharing: done, tide: done, pilot: done, lanterns: done };
  assert.deepEqual(story({ trail }).open, [true, true, true, true, false, true, false]);
  trail.beam = done;
  assert.deepEqual(story({ trail }).open, [true, true, true, true, true, true, false]);
  assert.equal(links.length, 1024);
  for (const [i, mask] of links.entries()) {
    assert.equal((mask & 64) === 64, (i & 63) === 63);
    assert(mask & ~i & 63 || mask & 64);
    assert.equal(i & mask & 63, i & 63);
  }
  assert(story({ workshop: { rows: 3, each: 4 } }).open[5]);
  assert(!story({ trail: { market: done, bloomriddle: done } }).open[2]);
});

test('each grade and replay has a reachable, bilingual, untimed solution', () => {
  for (let grade = 1; grade <= 8; grade++) for (let n = 0; n < 8; n++) {
    for (let id = 0; id < 7; id++) {
      const album = readAlbum({ v: 1, plays: Array(7).fill(n), solo: Array(6).fill(n) });
      const q = puzzle(id, grade, album);
      for (const lang of ['nl', 'en-GB', 'en-US', 'de', 'ru']) for (const cue of [guide, question]) {
        const text = cue((...pair) => phrase(lang, ...pair), q);
        assert(text && !/undefined|NaN|\{/.test(text));
      }
      if (id !== 6) assert(!accepts(q));
      if (id === 0) q.input = q.pattern.slice(q.given);
      if (id === 1) {
        q.input = q.level === 0 ? [4, 4] :
          q.level === 1 ? q.count === 3 ? [2, 4, 2] : [2, 2, 2, 2] :
            q.count === 4 ? [2, -2, 1, 1, 2] : [2, 2, -2, 2];
      }
      if (id === 2) {
        for (let beat = 1; beat <= q.size; beat++) {
          q.input = [beat];
          assert.equal(accepts(q), beat === q.answer);
          if (beat % q.a === 0 && beat % q.b === 0) break;
        }
      }
      if (id === 3) q.input = Array.from({ length: q.size - q.taken - (q.extra ? q.size / 4 : 0) }, (_, i) => i);
      if (id === 4) q.input = q.mirror ? q.left.map(n => 4 - n) : q.left.slice().reverse();
      if (id === 5) {
        q.input = [q.bpm * q.seconds / 60];
        assert.equal(q.options.filter(n => n === q.input[0]).length, 1);
      }
      assert(accepts(q), [grade, n, id].join('/'));
    }
  }
});

test('stale or failed edits cannot replace the melody, grant credit, or spend bananas', () => {
  const p = { bananas: 13 };
  assert(!keep(p, undefined, 6, melody, () => true));
  assert(!keep(p, undefined, 1, [4, 4], () => false));
  assert.deepEqual(p, { bananas: 13 });
  assert(keep(p, undefined, 1, [4, 4], () => true, true));
  const first = p.chorus;
  assert(!keep(p, undefined, 0, [], () => true));
  assert(!keep(p, first, 1, [2, -2, 1, 1, 2], () => false));
  assert.equal(p.chorus, first);
  assert.equal(first.solo[1], 0);
  assert(keep(p, first, 1, [4, 4], () => true, true));
  assert.equal(puzzle(1, 2, p.chorus).level, 0);
  for (const i of [0, 2, 4, 3, 5]) assert(keep(p, p.chorus, i, [], () => true));
  assert(keep(p, p.chorus, 6, melody, () => true));
  assert.deepEqual(readAlbum(JSON.parse(JSON.stringify(p.chorus))), p.chorus);
  assert.deepEqual(p.chorus.tune, melody);
  assert.equal(p.bananas, 13);
  assert.equal(story(p).found, 7);
  assert.equal(story({}).found, 0);
});

test('loading drops bad and unearned music and any unrecognised keys', () => {
  const bad = { v: 1, plays: Array(7).fill(1), bar: [4, -4], tune: Array(8).fill(-1), text: 'drop' };
  const clean = readAlbum(bad);
  assert(!clean.bar && !clean.tune && !clean.text && !clean.plays[6]);
  assert.deepEqual(readAlbum({ ...bad, v: 99 }), readAlbum(null));
  assert(!readAlbum({ ...bad, plays: [1, 1, 0, 1, 1, 1, 1], tune: melody }).tune);
});

test('the main island actually plays the saved pitches, alternates Kiki’s rhythm, and observes rests', () => {
  const sky = { tune: [1, 2, -1, 4, 3, 2, 1, 0], bar: [2, -2, 1, 1, 2] };
  const crab = songs.find(s => s.id === 'crab');
  const heard = (k, sky) => {
    const p = player(crab, { seed: 1 }), own = ownBar(crab, p.plan(k), sky);
    return own && p.bar(k, own).map(({ n, at, d }) => [n, Math.round(at), d]);
  };
  // Four bars to come in, then the eighth bar of the first and of the second phrase.
  assert.deepEqual(heard(11, sky).map(e => e.slice(0, 2)), [[74, 0], [76, 1], [81, 3], [79, 4], [76, 5], [74, 6], [72, 7]]);
  assert.deepEqual(heard(19, sky), [[72, 0, 2], [79, 4, 1], [76, 5, 1], [84, 6, 2]]);
  assert.deepEqual(heard(19, { tune: sky.tune }), heard(11, sky));
  for (const k of [10, 12, 35]) assert.equal(heard(k, sky), null);
  assert.equal(heard(11, {}), null);
});

test('every door of the seventh voice shows its own stage', async () => {
  const { menu, drawDoors } = await import('../src/chorus/panel.js');
  const { theatre } = await import('../src/chorus/theatre.js');
  const html = menu({ found: 0, album: { plays: [] }, open: [true, true], clues: [] });
  const ids = [...html.matchAll(/data-scene="(\d)"/g)].map(m => m[1]);
  assert.deepEqual(ids, ['0', '1', '2', '3', '4', '5', '6']);
  const pictures = ids.map((id) => {
    const strokes = [], ctx = { createLinearGradient: () => ({ addColorStop() {} }), fillRect: (...box) => strokes.push(box.join()) };
    const canvas = { dataset: { scene: id }, getContext: () => ctx };
    drawDoors({ querySelectorAll: () => [canvas] }, c => theatre(c, {}, true));
    assert(strokes.every(box => !box.includes('NaN')));
    return strokes.join(' ');
  });
  assert.equal(new Set(pictures).size, 7);
});
