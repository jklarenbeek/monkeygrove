import { test } from 'vitest';
import assert from 'node:assert/strict';
import { encode, decode } from '../src/voyage/transfer.js';
import { setCurriculumGroep } from '../src/curriculum/placement.js';
import { createProfile } from '../src/state.js';
import { cells, kinds, put } from '../src/sea/isle.js';
import { numberOf, served } from '../src/sea/deals.js';
import { readSea, saveIsle } from '../src/sea/save.js';
import { hexes } from '../src/town/hex.js';
import { kits, lot, starter } from '../src/town/plan.js';

const yes = () => true, looks = p => { const { isles, shelf } = readSea(p); return { isles, shelf }; };
function child(extra) {
  const p = createProfile('Ada', { lang: 'en-GB', birthDate: '2016-01-21' });
  p.curriculum = setCurriculumGroep(p.curriculum, 5);
  return Object.assign(p, extra);
}
const streets = n => ({ v: 1, plans: ['fountain'], current: 0, districts: Array.from({ length: n }, (_, i) => { const t = starter(i); t[3] = lot('wood', 2); return t; }) });

test('every island travels in the file, with the old shores, the shelf and what was earned', () => {
  assert.equal(hexes.length, 19);
  const p = child({ town: streets(6), coasts: [{ v: 1, moves: [[10, 0, 0]], links: [], lit: false }], townOrders: [1, 2, 0, 0, 0, 0] });
  const before = looks(p);
  assert.ok(before.isles.concat(before.shelf).some(b => b.from[0] === 1), 'a shore came along');
  const moved = decode(encode(p));
  assert.deepEqual(looks(moved), before);
  assert.ok(served(moved, 0, 0) && served(moved, 1, 1));
  // Also after the first change, and after a second journey.
  assert.ok(saveIsle(p, p.sea, 4, put(before.isles[4].land, 24, { id: 'land' }), 0, yes));
  p.sea.done = [0, 4, 8];
  const twice = decode(encode(decode(encode(p))));
  assert.deepEqual(looks(twice), looks(p));
  assert.deepEqual(twice.sea.done, [0, 4, 8]);
  assert.ok(served(twice, 1, 2));
});

test('a new island keeps its number, and a child who built nothing carries no sea', () => {
  const p = child({});
  assert.equal('sea' in decode(encode(p)), false);
  assert.ok(saveIsle(p, p.sea, 2, put(Array(cells).fill(null), 7, { id: 'land' }), 0, yes));
  const moved = decode(encode(p));
  assert.equal(numberOf(readSea(moved).isles[2]), numberOf(readSea(p).isles[2]));
});

test('a file cannot bring plans that were never bought, or anything else', () => {
  const p = child({}), land = put(Array(cells).fill(null), 7, { id: 'land' });
  assert.ok(saveIsle(p, p.sea, 0, land, 0, yes));
  const file = JSON.parse(encode(p));
  file.data.sea.secret = '<img>';
  file.data.sea.done = [99, 'x', 3];
  file.data.sea.isles[1] = { v: 1, land: [['<b>', 0, 0, 0, 'gggggg']] };
  const back = decode(JSON.stringify(file));
  assert.equal(back.sea.secret, undefined);
  assert.deepEqual(back.sea.done, [0, 0, 3]);
  assert.equal(back.sea.isles[1], null);
  for (const [n, kind] of kinds.entries()) {
    file.data.sea.isles[0].land[0][1] = n;
    const free = !kits.find(k => k.id === kind)?.price;
    assert.equal(readSea(decode(JSON.stringify(file))).isles[0].land[7].id, free ? kind : 'land');
  }
});
