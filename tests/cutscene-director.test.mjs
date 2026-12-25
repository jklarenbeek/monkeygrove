// resolvePos is the director's grid brain: every scripted position flows through it.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { resolvePos } from '../src/cutscene/director.js';
import { roomy } from '../src/cutscene/place.js';
import { CUTSCENES } from '../src/cutscene/scenes.js';
import { RIM } from '../src/chamber/land.js';

test('literal [x, z] positions pass through', () => {
  assert.deepEqual(resolvePos([3, 5]), { x: 3, z: 5 });
});

test("'@actor' reads the actor's live cell; unknown actors resolve null", () => {
  const actors = { crabKing: { x: 6, z: 2 } };
  assert.deepEqual(resolvePos('@crabKing', actors), { x: 6, z: 2 });
  assert.equal(resolvePos('@ghost', actors), null);
});

test('unknown specs resolve null instead of throwing (a broken beat must not crash a scene)', () => {
  assert.equal(resolvePos(undefined), null);
  assert.equal(resolvePos({ somewhere: true }), null);
  assert.equal(resolvePos(7), null);
});

test('the country around a stage moves every written cell along and leaves the script alone', () => {
  for (const scene of Object.values(CUTSCENES)) {
    const before = JSON.stringify(scene), wide = roomy(scene), { board, rows } = wide.place;
    assert.equal(JSON.stringify(scene), before);
    board.forEach((row, z) => [...row].forEach((ch, x) => { if (ch !== '#') assert.equal(rows[z + RIM][x + RIM], ch, scene.id); }));
    assert.deepEqual(wide.camera.to, scene.camera.to.map(n => n + RIM));
    wide.actors.forEach((a, i) => assert.deepEqual(a.at, scene.actors[i].at.map(n => n + RIM)));
    wide.actors.forEach(a => assert.ok(wide.place.clear.has(a.at.join()), 'no plants where somebody stands'));
    wide.beats.filter(b => b.walk && Array.isArray(b.to)).forEach(b => assert.ok(wide.place.clear.has(b.to.join())));
    wide.beats.forEach((beat, i) => {
      for (const [key, value] of Object.entries(scene.beats[i])) {
        const cell = Array.isArray(value) && value.length === 2 && value.every(Number.isFinite);
        assert.deepEqual(beat[key], cell ? value.map(n => n + RIM) : value, scene.id + ' ' + key);
      }
    });
    wide.place.props?.forEach(([key, x, z, ...rest], i) => assert.deepEqual([key, x - RIM, z - RIM, ...rest], scene.place.props[i]));
  }
});
