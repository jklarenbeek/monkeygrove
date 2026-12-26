import { test } from 'vitest';
import assert from 'node:assert/strict';
import { tasks, otherPicnic, nextTrip } from '../src/grove/content.js';
import { Quest } from '../src/grove/quest.js';
import { Shore, cargoPosition } from '../src/grove/shore.js';
import { voxelMaterial, buildVoxelMesh } from '../src/voxel.js';
import { PROPS } from '../src/models/props.js';

test('a picnic demonstration follows the child, then fades after one round', () => {
  const q = new Quest(3, { aided: true, matchedFirst: false, hint: 'compare' });
  assert.equal(q.suggestedPlate, -1);
  q.help();
  assert.equal(q.cue(), 'guide');
  assert.equal(q.suggestedPlate, 0);
  assert.equal(q.board.pile, 12);
  q.tap(2);
  assert.equal(q.cue(), 'guideLess');
  assert.equal(q.suggestedPlate, 0);
  q.tap(0);
  assert.equal(q.suggestedPlate, 1);
  q.tap(1);
  assert.equal(q.suggestedPlate, -1);
  assert.equal(q.cue(), 'carryOn');
  assert.equal(q.board.pile, 9);
  q.help();
  q.help();
  assert.equal(q.guiding, false);
  assert.equal(q.board.pile, 9);
  q.help();
  q.undo();
  assert.equal(q.suggestedPlate, -1);
  assert.deepEqual(q.board.counts, [1, 0, 1]);
  q.tap(1);
  for (let i = 0; i < 9; i++) q.tap(i % 3);
  assert.equal(q.summary().aided, true);
  assert.equal(q.summary().matchedFirst, true);
  const retry = new Quest(otherPicnic[q.index], q.summary());
  assert.equal(retry.board.pile, 9);
  assert.equal(retry.guiding, false);
  for (let i = 0; i < 9; i++) retry.tap(i % 3);
  assert.equal(retry.summary().aided, false);
  assert.equal(otherPicnic[retry.index], 3);
  assert.deepEqual(nextTrip, [1, 2, 3, 4, 1, 4]);
  assert.deepEqual(tasks[4], { scene: 'ferry', total: 9, groups: 2 });
});

test('every reachable picnic can be repaired in place, including every uneven full plate', () => {
  for (const index of [3, 5, 10]) {
    const { total } = tasks[index];
    for (let a = 0; a <= total; a++) for (let b = 0; b <= total - a; b++) {
      for (let c = 0; c <= total - a - b; c++) {
        const q = new Quest(index);
        [a, b, c].forEach((amount, plate) => {
          for (let k = 0; k < amount; k++) q.tap(plate);
        });
        const full = q.board.pile === 0;
        if (q.state === 'won') continue;
        q.help();
        if (full) assert.equal(q.cue(), 'guideMove');
        for (let step = 0; step < total && q.guiding; step++) {
          const suggested = q.suggestedPlate;
          assert.equal(q.board.counts[suggested], Math.min(...q.board.counts));
          assert.ok(q.tap(suggested));
          assert.equal(q.board.pile + q.board.counts.reduce((x, y) => x + y), total);
        }
        assert.equal(q.guiding, false);
        assert.equal(q.board.even, true);
        if (full) {
          assert.deepEqual(q.summary().firstFull, [a, b, c]);
          assert.equal(q.summary().matchedFirst, false);
        }
      }
    }
  }
});

test('the shore uses the island props and voxel material, with independent animation and disposal', () => {
  for (const i of [1, 3]) {
    const q = new Quest(i);
    const shore = new Shore(q.task);
    const shared = new Set();
    let disposed = 0;
    const onDispose = () => { disposed++; };
    shore.scene.traverse((node) => {
      if (!node.isMesh) return;
      if (node.geometry._cached) shared.add(node.geometry);
      if (node.material.isMeshBasicMaterial || node.material.isShaderMaterial) return; // light, not blocks
      assert.equal(node.material, voxelMaterial());
      const normals = node.geometry.attributes.normal.array;
      assert(normals.every((v) => [0, -1, 1].includes(v)), 'flat, axis-aligned local voxel faces');
    });
    for (const id of i === 1 ? ['basket', 'coconut', 'palm', 'lighthouse'] : ['palm', 'lighthouse']) {
      const expected = buildVoxelMesh(PROPS[id], { cacheKey: 'prop:' + id });
      assert(shared.has(expected.geometry), id);
    }
    const resources = [...shared, voxelMaterial()];
    for (const r of resources) r.addEventListener('dispose', onDispose);
    shore.resize(320, 568, 180, 78);
    shore.sync(q, q.tap(0), true);
    const renderer = { render() {} };
    shore.draw(renderer, .016, true, false);
    assert.equal(shore.items.filter((item) => item.visible).length, 1);
    assert.equal(shore.deck.rotation.z !== 0, i === 1);
    assert(!shore.back.rainbow.visible);
    for (let k = 1; k < q.task.total; k++) q.tap(k % q.task.groups);
    shore.sync(q, null, true);
    shore.draw(renderer, .016, true, true);
    assert(shore.friends.every((f) => f.smile.visible && !f.eyes.visible));
    assert.equal(shore.back.rainbow.visible, i === 1);
    assert.equal(shore.deck.rotation.z, 0);
    assert(shore.positions.every(({ x, y }) => x > 24 && x < 296 && y > 180 && y < 490));
    shore.dispose();
    for (const r of resources) r.removeEventListener('dispose', onDispose);
    assert.equal(disposed, 0, 'leaving the shore must preserve shared island assets');
  }
});

test('the first tap after a retry or rotation has a separate target on each plate before animation', () => {
  for (const index of tasks.keys()) {
    const shore = new Shore(tasks[index]);
    for (const [w, h, top, bottom, inset] of [[320, 568, 180, 78, 0], [568, 320, 58, 12, 125]]) {
      shore.resize(w, h, top, bottom, inset);
      const points = shore.positions;
      for (const [i, { x, y }] of points.entries()) {
        assert(x > inset + 24 && x < w - inset - 24);
        assert(y > top + 24 && y < h - bottom - 24);
        if (i) assert(x - points[i - 1].x >= 48);
      }
    }
    shore.dispose();
  }
});

test('individual rolls remain countable from the front of a plate', () => {
  for (let n = 1; n <= 12; n++) {
    const centres = Array.from({ length: n }, (_, k) => cargoPosition(0, k, n, true));
    for (const a of centres) for (const b of centres) {
      if (a === b) continue;
      assert(Math.abs(a.x - b.x) > .8 || Math.abs(a.y - b.y - (a.z - b.z) * 18 / 76) > .45);
    }
  }
});
