import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readAlbum } from '../src/chorus/album.js';
import { keep } from '../src/chorus/book.js';
import { readBeach } from '../src/houses/ledger.js';
import { original, recordings } from '../src/music/recordings.js';
import { saveBeat, saveMusic } from '../src/music/prize.js';

const bass = [0, 0, 255, 0], other = [128, 0, 255, 0];
const ok = () => true;

test('a failed studio write leaves the old score, money and full garden untouched', () => {
  const p = { bananas: 13, groveLand: { seedTypes: 255, starSeeds: 4, water: 2 },
    beach: { club: { beat: bass, rhythms: 15, games: [2, 1, 0, 1, 0] } } };
  const sibling = structuredClone(p);
  for (const persist of [() => false, () => { throw Error('unavailable'); }]) {
    assert.equal(saveBeat(p, other, true, persist), null);
    assert.deepEqual(p, sibling);
  }
  assert.deepEqual(saveBeat(p, other, true, ok).prize, { bananas: 1, seed: 8, water: 1 });
  assert.equal(p.groveLand.starSeeds, 5);
  assert.equal(p.groveLand.water, 3);
  assert.equal(p.beach.club.rhythms, 15);
  assert.deepEqual(p.beach.club.games, sibling.beach.club.games);
  p.beach = readBeach(JSON.parse(JSON.stringify(p.beach)));
  assert.equal(saveBeat(p, bass, true, ok).prize, null, 'legacy work');
  assert.equal(saveBeat(p, other, true, ok).prize, null, 'return to another paid beat');
  assert.equal(saveBeat(p, other, true, ok), null);
  assert.equal(p.bananas, 14);
  assert.equal(sibling.bananas, 13);
});

test('stock beats and keeping a finished Floor Band rhythm never double the win', () => {
  const p = { bananas: 2 };
  assert.equal(saveBeat(p, bass, false, ok).prize, null);
  assert.equal(saveBeat(p, other, false, ok).prize, null);
  assert.equal(saveBeat(p, bass, true, ok).prize, null);
  assert.equal(p.bananas, 2);
  assert.equal(p.groveLand, undefined);
  for (const bad of [[0, 0, 0, 0], [1, 0], Array(4).fill(1, 2), [1, 2, -1, 0], [0, 0, 256, 1]]) {
    assert.equal(saveBeat(p, bad, true, ok), null);
  }
  assert.equal(saveBeat(p, [255, 255, 255, 255], true, ok).prize.seed, 1);
  assert.equal(readBeach(p.beach).club.recordings.at(-1), 2 ** 32 - 1);
});

test('stale concert, failed save and retry commit the lesson and prize once', () => {
  const p = { bananas: 5 };
  const take = persist => keep(p, undefined, 0, [0], () => !!saveMusic(p, true, persist), true);
  assert.equal(take(() => false), false);
  assert.deepEqual(p, { bananas: 5 });
  assert.equal(take(ok), true);
  assert.equal(take(ok), false);
  assert.equal(p.bananas, 6);
  assert.equal(p.groveLand.water, 1);
  assert.equal(p.chorus.plays[0], 1);
  assert.equal(p.chorus.solo[0], 0);
});

test('all eight note positions and rests count, including after reload', () => {
  const tune = Array(8).fill(4);
  const album = { v: 1, plays: Array(7).fill(1), tune };
  assert(original(album, undefined, tune, 6));
  assert.deepEqual(album.recordings, [6 ** 8 - 1]);
  const loaded = readAlbum(album);
  for (let i = 0; i < 8; i++) {
    const changed = [...tune];
    changed[i] = -1;
    assert(original(loaded, tune, changed, 6));
    assert(!original(readAlbum(loaded), tune, changed, 6));
  }
  assert(!original(loaded, undefined, tune, 6));
  assert.equal(album.recordings.length, 1);
});

test('bounded receipt lists never evict earlier awards or block new edits', () => {
  assert.deepEqual(recordings([null, '1', 1, 1, 2.5, 0, -1, 6, 5], 6), [1, 5]);
  const all = Array.from({ length: 128 }, (_, i) => i + 1);
  const p = { bananas: 1, beach: { club: { beat: bass, recordings: [...all, 129] } } };
  assert.equal(saveBeat(p, other, true, ok).prize, null);
  assert.deepEqual(p.beach.club.beat, other);
  assert.deepEqual(p.beach.club.recordings, all);
  assert.equal(p.bananas, 1);
});
