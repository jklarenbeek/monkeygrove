import { afterEach, expect, test, vi } from 'vitest';
import * as THREE from 'three';
import { aboard, shores } from '../src/cruise.js';
import { updateTweens } from '../src/anim.js';
import { settings } from '../src/state.js';

vi.mock('../src/audio.js', () => ({ audio: { sfx() {}, note() {} } }));
afterEach(() => { settings().reduceMotion = false; });

// Two islands without a bridge. The first has a portal, a friend and a high rock near the sea.
const MAP = ['.....###.....', '..O..###.....', '.....###.....', '....3###.....'];
function world() {
  const cells = MAP.map(row => [...row].map(ch => ch === '#' ? null : { ch, walk: true, h: ch === '3' ? 3 : 0 }));
  const place = {
    cellAt: (x, z) => cells[z]?.[x] ?? null, worldPos: (x, z) => new THREE.Vector3(x, 0, z),
    canWalk: (a, b) => !!a && !!b && Math.abs(a.h - b.h) <= 1, portals: { tide: { x: 4, z: 1 } }, npcs: [{ x: 4, z: 0 }], markers: { O: [{ x: 2, z: 1 }] },
  };
  const mesh = new THREE.Group(), boat = { mesh: new THREE.Group(), pace: 1, joy: 0 };
  const player = { mesh, x: 1, z: 1, queue: [], hopping: false, stop() { this.queue.length = 0; }, arrived: [], onArrive(x, z) { this.arrived.push([x, z]); } };
  mesh.position.set(1, 0, 1);
  boat.mesh.position.set(6, 0, 1);
  boat.mesh.updateMatrix();
  return { place, boat, player, game: { mode: 'hub', place, player } };
}
const run = (boat, ms) => { for (let t = 0; t < ms; t += 20) { updateTweens(20); boat.rider?.(); } };

test('only open ground that the child could walk to counts as a shore', () => {
  const { place, player } = world(), spots = shores(place, player).map(({ x, z }) => `${x},${z}`);
  expect(spots).toContain('3,1');
  expect(spots.some(s => +s.split(',')[0] > 4)).toBe(false);
  for (const job of ['4,1', '4,0', '2,1', '4,3']) expect(spots).not.toContain(job);
});

test('the explorer jumps aboard, sails along and comes ashore on this side of the water', () => {
  const { boat, player, game } = world();
  expect(aboard(game, boat)).toBe(true);
  expect(boat.pace).toBe(0);
  expect(aboard(game, boat)).toBe(false);
  run(boat, 1500);
  expect(boat.pace).toBeGreaterThan(1);
  boat.mesh.position.set(6, 0, 2);
  boat.mesh.updateMatrix();
  run(boat, 40);
  expect(player.mesh.position.distanceTo(boat.mesh.position)).toBeLessThan(.8);
  player.queue.push({ dx: 1, dz: 0 }); // the first step means: ashore
  run(boat, 2500);
  expect([player.x, player.z]).toEqual([4, 2]);
  expect(player.arrived).toEqual([[4, 2]]);
  expect(player.hopping || player.riding || player.trick || boat.rider || game.place.ride).toBeFalsy();
  expect(boat.pace).toBe(1);
});

test('a story that begins sets everybody ashore at once, and calm motion or a far boat means no ride', () => {
  const { boat, player, game } = world();
  aboard(game, boat);
  run(boat, 1500);
  game.mode = 'cutscene';
  run(boat, 20);
  expect(player.riding).toBeFalsy();
  expect(player.mesh.position.x).toBe(player.x);
  game.mode = 'hub';
  boat.mesh.position.set(30, 0, 1);
  expect(aboard(game, boat)).toBe(false);
  boat.mesh.position.set(6, 0, 1);
  settings().reduceMotion = true;
  expect(aboard(game, boat)).toBe(false);
});
