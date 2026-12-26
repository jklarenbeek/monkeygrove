import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
vi.mock('../src/audio.js', () => ({ audio: { sfx() {} } }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows } = await import('../src/island.js');
const { snowmen } = await import('../src/snowmen.js');
const { snowballs, SMALL, BIG } = await import('../src/snowballs.js');

const winter = () => {
  const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], [])), false)));
  const place = { season: 'winter', size: { w, d }, cells, markers, group: new THREE.Group(), cellAt: (x, z) => cells[z]?.[x], worldPos: (x, z) => new THREE.Vector3(x, 0, z) };
  const snow = snowmen(place), toys = snowballs(place, snow);
  const run = (seconds) => { for (let t = 0; t < seconds; t += .02) { snow.update(.02); toys.update(.02); } };
  run(.04);
  return { place, snow, toys, run };
};
const ways = [[1, 0], [0, 1], [-1, 0], [0, -1]];

test('a snowball rolls on over open lawn and grows, and clear of the snowmen', () => {
  const { place, snow, toys, run } = winter();
  assert.ok(toys.balls.length >= 6, String(toys.balls.length));
  assert.equal(new Set(toys.balls.map(b => b.id)).size, toys.balls.length, 'one on each island');
  for (const ball of toys.balls) {
    const was = { x: ball.x, z: ball.z };
    assert.ok(snow.men.every(m => Math.hypot(m.x - ball.x, m.z - ball.z) >= 2));
    assert.equal(ball.r, SMALL);
    if (!toys.step(was.x, was.z, { x: was.x - 1, z: was.z })) continue;
    run(2);
    assert.ok(ball.r > SMALL);
    assert.notDeepEqual({ x: ball.x, z: ball.z }, was);
    assert.equal(place.cellAt(ball.x, ball.z).h, place.cellAt(was.x, was.z).h);
    assert.ok(place.cellAt(ball.x, ball.z).walk);
    assert.deepEqual(ball.holder.position.toArray(), [ball.x, 0, ball.z]);
  }
});

test('a big one becomes a snowman, a new one comes later, and two are enough', () => {
  const { place, snow, toys, run } = winter(), cells = JSON.stringify(place.cells), first = snow.men.length;
  const ball = toys.balls.find(b => b.id === 'home') || toys.balls[0];
  const roll = () => {
    for (let i = 0; i < 40 && !ball.wait; i++) {
      const [dx, dz] = ways[(i >> 1) % 4];
      toys.step(ball.x, ball.z, { x: ball.x - dx, z: ball.z - dz });
      run(1.5);
    }
  };
  roll();
  assert.equal(snow.men.length, first + 1);
  assert.deepEqual([snow.men.at(-1).x, snow.men.at(-1).z], [ball.x, ball.z], 'he stands where the ball lay');
  assert.equal(ball.holder.visible, false);
  assert.ok(ball.r <= BIG);
  place.playerAt = () => ball.home;
  run(25);
  assert.ok(ball.wait, 'not under the feet of the explorer');
  place.playerAt = () => ({ x: 0, z: 0 });
  run(.1);
  assert.equal(ball.wait, 0);
  assert.equal(ball.r, SMALL);
  assert.deepEqual([ball.x, ball.z], [ball.home.x, ball.home.z]);
  roll();
  assert.equal(snow.men.length, first + 2);
  run(60);
  assert.ok(ball.wait, 'no crowd of snowmen');
  assert.equal(JSON.stringify(place.cells), cells);
});

test('snowballs melt away in the other seasons', () => {
  const { place, toys, run } = winter(), [ball] = toys.balls;
  place.season = 'spring';
  run(.1);
  assert.ok(toys.balls.every(b => !b.holder.visible));
  assert.equal(toys.step(ball.x, ball.z, null), false);
});
