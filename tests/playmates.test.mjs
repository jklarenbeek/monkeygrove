import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
vi.mock('../src/audio.js', () => ({ audio: { sfx() { throw new Error('they are quiet'); }, note() { throw new Error('they are quiet'); }, variation() {} } }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows } = await import('../src/island.js');
const { hillSlide } = await import('../src/slide.js');
const { trampoline } = await import('../src/trampoline.js');
const { starSwing, ROPE, SEAT } = await import('../src/swing.js');
const { playmates } = await import('../src/playmates.js');
const { STEP_H } = await import('../src/config.js');
const { settings } = await import('../src/state.js');

const stage = (season = 'summer', mine = []) => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  const place = { size: { w, d }, cells, markers, season, mine, landmarks: new Map(), group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x], canWalk: (a, b) => Math.abs(a.h - b.h) <= 1,
    worldPos: (x, z, lift = 0) => new THREE.Vector3(x - w / 2 + .5, (cells[z]?.[x]?.h || 0) * STEP_H + lift, z - d / 2 + .5) };
  const spring = trampoline(place), slide = hillSlide(place), before = place.group.children.length, mates = playmates(place, { spring, slide });
  mates.update(.02, null);
  const [bunny, climber] = place.group.children.slice(before);
  const run = (secs, near, look = () => {}) => { for (let t = 0; t < secs; t += .02) { spring.update(.02); mates.update(.02, near); look(); } };
  return { place, spring, slide, mates, bunny, climber, run, before, mat: place.worldPos(spring.spot.x, spring.spot.z) };
};
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
afterEach(() => { settings().reduceMotion = false; });

test('a bunny bounces on the trampoline, and rests beside it', () => {
  const { bunny, mat, run } = stage();
  let high = 0, on = 0, beside = 0, low = 9;
  run(40, null, () => { high = Math.max(high, bunny.position.y); low = Math.min(low, bunny.position.y); if (flat(bunny.position, mat) < .1) on++; else if (flat(bunny.position, mat) > 1.5) beside++; });
  assert.ok(high > mat.y + 1 && high < mat.y + 2.2, `${high}`);
  assert.ok(low > mat.y - .01);
  assert.ok(on > 300 && beside > 300, `${on} ${beside}`);
  // From the side the friends are thin: at rest it looks more or less at the child.
  run(9, mat);
  assert.ok(Math.abs(bunny.rotation.y - Math.PI / 4) < .81);
});

test('the other climbs the slide from the wrong end and comes down, never through the ground', () => {
  const { place, climber, slide, run } = stage();
  let top = 0, foot = 9;
  run(60, null, () => {
    const p = climber.position, c = place.cellAt(Math.floor(p.x + place.size.w / 2), Math.floor(p.z + place.size.d / 2));
    top = Math.max(top, p.y); foot = Math.min(foot, p.y);
    assert.ok(p.y > c.h * STEP_H - .01, `${p.x} ${p.y} ${p.z}`);
  });
  assert.ok(top > slide.base.y + 3 * STEP_H, `${top}`);
  assert.ok(foot < slide.base.y + 1 * STEP_H + .05, `${foot}`);
});

test('they make room for the explorer, and go on afterwards', () => {
  const { place, bunny, climber, mat, slide, run } = stage();
  run(6, null);
  const top = place.worldPos(slide.spot.x, slide.spot.z);
  run(8, mat); // whatever they were doing, it ends
  run(6, mat, () => assert.ok(flat(bunny.position, mat) > 1.4));
  run(8, top);
  run(6, top, () => assert.ok(climber.position.z > slide.base.z + 4, `${climber.position.z}`));
  // Somebody comes to stand where they are: they go to another corner.
  for (const who of [bunny, climber]) { const here = who.position.clone(); run(2, here); assert.ok(flat(who.position, here) > .9); }
  let on = 0;
  run(20, null, () => { if (flat(bunny.position, mat) < .1) on++; });
  assert.ok(on > 100);
});

test('at night and in the rain they sleep beside their toys, and wake up again', () => {
  const { place, bunny, climber, mat, slide, run } = stage(), tall = bunny.scale.y;
  for (const now of [{ phase: 'night', weather: 'clear' }, { phase: 'day', weather: 'rain' }]) {
    place.routine = { phase: 'day', weather: 'clear' };
    run(7, null);
    place.routine = now;
    run(6, null);
    run(5, null, () => {
      assert.ok(flat(bunny.position, mat) > 1.4 && climber.position.z > slide.base.z + 4);
      assert.ok(bunny.scale.y < tall * .8 && bunny.rotation.x > .3);
    });
  }
  place.routine = { phase: 'day', weather: 'clear' };
  let on = 0;
  run(20, null, () => { if (flat(bunny.position, mat) < .1) on++; });
  assert.ok(on > 100);
});

test('they are no copies of the explorer or the pet, and answer a finger', () => {
  const { place, bunny, mat, run } = stage(), [jumper] = place.animals;
  assert.equal(place.animals.length, 2);
  assert.equal(jumper.mesh, bunny);
  run(9, mat);
  assert.equal(jumper.cheer(), true);
  let high = 0;
  run(1, mat, () => { high = Math.max(high, bunny.position.y); });
  assert.ok(high > mat.y + .3 && flat(bunny.position, mat) > 1.4);
  place.routine = { phase: 'night', weather: 'clear' };
  run(1, mat);
  const low = bunny.scale.y;
  assert.equal(jumper.cheer(), false);
  run(.35, mat);
  assert.ok(bunny.scale.y > low * 1.1);
  const other = stage('summer', ['bunny', 'piglet']);
  assert.notEqual(other.bunny.children[0].geometry, bunny.children[0].geometry);
});

test('in winter a penguin takes the slide, and with calm motion both stand still beside the toys', () => {
  const { place, before, mates, bunny, climber, mat, slide, run } = stage();
  run(9, null);
  place.season = 'winter';
  settings().reduceMotion = true;
  run(1, null);
  const all = place.group.children.slice(before);
  assert.equal(all.length, 2);
  assert.ok(all.includes(bunny) && !all.includes(climber));
  const was = all.map(m => m.position.clone());
  run(12, null);
  all.forEach((m, i) => { assert.ok(m.position.distanceTo(was[i]) < 1e-6); });
  assert.ok(flat(bunny.position, mat) > 1.4);
  assert.ok(all.find(m => m !== bunny).position.z > slide.base.z + 4);
  mates.update(.02, null);
});

test('a red panda swings while nobody comes near, and leaves the rope to whoever sits down', () => {
  const { place } = stage(), swing = starSwing(place), before = place.group.children.length, mates = playmates(place, { swing }), at = place.worldPos(swing.spot.x, swing.spot.z);
  const run = (secs, near, look = () => {}) => { for (let t = 0; t < secs; t += .02) { swing.update(.02); mates.update(.02, near); look(); } };
  run(.02, null);
  const panda = place.group.children[before];
  let far = 0, off = 0, on = 0;
  run(20, null, () => {
    if (Math.abs(swing.angle) < .3 || flat(panda.position, at) > 1.4) return;
    on++;
    far = Math.max(far, Math.abs(swing.angle));
    off = Math.max(off, Math.hypot(panda.position.x - at.x - Math.sin(swing.angle) * ROPE, panda.position.y - at.y - SEAT - (1 - Math.cos(swing.angle)) * ROPE, panda.position.z - at.z));
  });
  assert.ok(far > .65 && on > 100 && off < 1e-6, [far, on, off].join());
  run(3, at); // somebody comes: it hops off and stays off
  run(4, at, () => assert.ok(flat(panda.position, at) > 1.2));
  for (let t = 0; t < 30 && Math.abs(swing.angle) < .5; t += .02) run(.02, null);
  assert.ok(Math.abs(swing.angle) >= .5);
  swing.guest = {}; // somebody sits down in the middle of a swing
  swing.lay(0);
  run(3, at, () => assert.equal(swing.angle, 0));
  assert.ok(flat(panda.position, at) > 1.2);
});
