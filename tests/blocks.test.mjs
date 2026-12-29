import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const notes = [];
vi.mock('../src/audio.js', () => ({ audio: { sfx() {}, note(n) { notes.push(n); }, variation() {} } }));
vi.mock('../src/blobshadow.js', () => ({ makeContactShadow: () => new THREE.Group() }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout, Place } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows } = await import('../src/island.js');
const { blockSpots, starBlocks } = await import('../src/blocks.js');
const { figure, rimmed } = await import('../src/digits.js');
const { Player } = await import('../src/player.js');
const { updateTweens, cancelAllTweens } = await import('../src/anim.js');
const { settings } = await import('../src/state.js');

const island = () => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  return { size: { w, d }, cells, markers, landmarks: new Map(), group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x], canWalk: () => true,
    worldPos: (x, z) => new THREE.Vector3(x - w / 2 + .5, (cells[z]?.[x]?.h || 0) * .4, z - d / 2 + .5) };
};
const stage = () => {
  const place = island(), picks = new Set();
  place.registerPickable = m => picks.add(m);
  place.unregisterPickable = m => picks.delete(m);
  const blocks = starBlocks(place), player = new Player(new THREE.Group()), game = { mode: 'hub', place, player };
  place.heroes = () => [player];
  notes.length = 0;
  const run = (ms, look = () => {}) => { for (let t = 0; t < ms; t += 20) { updateTweens(20); blocks.update(.02); look(); } };
  const under = (i) => { const { x, z } = blocks.spots[i]; player.setPlace(place, x, z); };
  const aside = () => { const [a, b] = blocks.spots; player.setPlace(place, 2 * a.x - b.x, 2 * a.z - b.z); };
  return { place, blocks, player, game, run, under, aside, picks };
};
// The count goes on between visits: bring it back to nothing.
const empty = ({ blocks, run }) => { while (blocks.count) blocks.all[0].bump(); run(15000); notes.length = 0; };
afterEach(() => { cancelAllTweens(); settings().reduceMotion = false; });

test('three in a row on level lawn near the start, with a way in at both ends and nothing hidden behind them', () => {
  const place = island(), row = blockSpots(place), P = place.markers.P[0], [a, b, c] = row;
  assert.equal(row.length, 3);
  assert.deepEqual([c.x - b.x, c.z - b.z], [b.x - a.x, b.z - a.z]);
  const h = place.cellAt(a.x, a.z).h;
  for (const s of [...row, { x: 2 * a.x - b.x, z: 2 * a.z - b.z }, { x: 2 * c.x - b.x, z: 2 * c.z - b.z }]) {
    assert.ok(place.cellAt(s.x, s.z).walk);
    assert.equal(place.cellAt(s.x, s.z).h, h);
  }
  assert.ok(Math.hypot(b.x - P.x, b.z - P.z) < 15);
  for (const key of ['T', 'O', 'N']) for (const m of place.markers[key] || []) for (const s of row) {
    assert.ok(Math.hypot(m.x - s.x, m.z - s.z) >= 1.9);
    assert.ok(Math.abs((s.x - m.x) - (s.z - m.z)) >= 1.5 || s.x + s.z <= m.x + m.z || s.x + s.z >= m.x + m.z + 6, 'hidden');
  }
  assert.equal(starBlocks(place, () => true), null);
});

test('walking under one counts one further, standing still under it does not', () => {
  const s = stage();
  empty(s);
  s.under(0); s.run(1000);
  assert.equal(s.blocks.count, 1);
  s.under(1); s.run(200);
  assert.equal(s.blocks.count, 2);
  assert.ok(notes[1] > notes[0]);
  assert.ok(s.blocks.shown);
  s.run(3000);
  assert.equal(s.blocks.count, 2);
  assert.equal(s.blocks.shown, null, 'the number goes away by itself');
  empty(s);
});

test('a tap under a block jumps against it, once, and lands exactly where it was', () => {
  const s = stage();
  empty(s);
  s.under(1); s.run(1000);
  const y = s.player.mesh.position.y, { x, z } = s.blocks.spots[1], before = s.blocks.count;
  assert.equal(s.blocks.tap(s.game, x + 1, z), false, 'another cell is a walk');
  assert.equal(s.blocks.tap(s.game, x, z), true);
  assert.equal(s.blocks.tap(s.game, x, z), false, 'one jump at a time');
  let top = 0;
  s.run(600, () => { top = Math.max(top, s.player.mesh.position.y - y); });
  assert.ok(top > .4);
  assert.equal(s.blocks.count, before + 1);
  assert.equal(s.player.mesh.position.y, y);
  assert.equal(s.player.hopping, false);
  assert.ok(s.blocks.all[1].mesh.position.distanceTo(s.blocks.all[1].home) < 1e-9);
  s.game.mode = 'cutscene';
  assert.equal(s.blocks.tap(s.game, x, z), false);
  empty(s);
});

test('at ten they are gone for a while, and then it starts again at one', () => {
  const s = stage();
  empty(s);
  s.aside();
  for (let i = 0; i < 10; i++) { s.blocks.all[i % 3].bump(); s.run(100); }
  assert.equal(notes.length, 10);
  assert.ok(notes.every((n, i) => !i || n > notes[i - 1]));
  assert.ok(s.blocks.all.every(b => !b.mesh.visible));
  assert.equal(s.picks.size, 0, 'a finger goes through a block that is gone');
  assert.equal(s.blocks.all[0].bump(), false);
  s.under(0);
  assert.equal(s.blocks.tap(s.game, s.player.x, s.player.z), false);
  s.aside();
  s.run(15000);
  assert.ok(s.blocks.all.every(b => b.mesh.visible));
  assert.equal(s.picks.size, 3);
  s.blocks.all[2].bump();
  assert.equal(s.blocks.count, 1);
  empty(s);
});

test('with calm motion nobody jumps and no block moves, but it does count', () => {
  settings().reduceMotion = true;
  const s = stage();
  empty(s);
  s.under(1); s.run(400);
  const before = s.blocks.count, y = s.player.mesh.position.y;
  assert.equal(s.blocks.tap(s.game, s.player.x, s.player.z), true);
  s.run(300, () => { assert.equal(s.player.mesh.position.y, y); assert.equal(s.blocks.all[1].mesh.position.y, s.blocks.all[1].home.y); });
  assert.equal(s.blocks.count, before + 1);
  empty(s);
});

test('the numbers have a dark rim, and a lawn with a toy loses its bushes', () => {
  for (let n = 1; n <= 10; n++) { // the rim goes all the way around the same number
    const gold = m => m.layers.map(l => l[1].replaceAll('.', '')).join('');
    assert.equal(gold(rimmed(n)), gold(figure(n)));
    assert.ok(rimmed(n).layers.every(([back, front]) => [...front].every((c, x) => c === '.' || (back[x - 1] === 'D' && back[x] === 'D' && back[x + 1] === 'D'))));
  }
  const bush = (x) => { const m = new THREE.Object3D(); m.position.x = x; return m; }, group = new THREE.Group(), near = bush(.8), far = bush(3);
  group.add(near, far);
  const place = { loose: [near, far], nearby: { mow: vi.fn() } };
  Place.prototype.mow.call(place, { x: 0, z: 0 }, 1.12);
  assert.deepEqual(group.children, [far]);
  assert.deepEqual(place.loose, [far]);
  assert.equal(place.nearby.mow.mock.calls.length, 1);
});
