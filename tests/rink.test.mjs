import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const heard = [];
let calm = false;
vi.mock('../src/audio.js', () => ({ audio: { note: n => heard.push(n), sfx: name => heard.push(name) } }));
vi.mock('../src/a11y.js', async load => ({ ...await load(), reducedMotion: () => calm }));
vi.mock('../src/glow.js', async load => ({ ...await load(), makeGlowPlane: () => new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial()) }));
const { archipelago } = await import('../src/atlas/grove.js');
const { strand } = await import('../src/atlas/strand.js');
const { TEMPLATES, parseLayout } = await import('../src/chamber/index.js');
const { grow } = await import('../src/chamber/land.js');
const { applyIslandRows, BUILDS } = await import('../src/island.js');
const { lawn } = await import('../src/playthings.js');
const { snowSpots } = await import('../src/snowmen.js');
const { eight, iceRink, rinkSpot } = await import('../src/rink.js');

class Island {
  constructor(built = [], season = 'winter') {
    const { w, d, cells, markers } = parseLayout(grow(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], built)), false)));
    Object.assign(this, { season, size: { w, d }, cells, markers, group: new THREE.Group(), mayBoard: () => true, mown: [], nearby: { mow: (at, r) => this.mown.push([at, r]) } });
  }
  cellAt(x, z) { return this.cells[z]?.[x]; }
  worldPos(x, z) { return new THREE.Vector3(x, 0, z); }
}
beforeEach(() => { heard.length = 0; calm = false; });
const all = BUILDS.map(b => b.id);
const run = (rink, seconds, each = () => {}) => { for (let t = 0; t < seconds; t += .04) { rink.update(.04, 0); each(); } };

test('the ice lies on a level, open meadow near the arrival, whatever has been built', () => {
  for (const built of [[], ...all.map(id => [id]), all]) {
    const place = new Island(built), spot = rinkSpot(place), start = place.markers.P[0];
    assert.ok(spot, `a place with ${built}`);
    assert.ok(Math.hypot(spot.x - start.x, spot.z - start.z) < 12);
    for (let x = spot.x - 2; x <= spot.x + 2; x++) for (let z = spot.z - 1.5; z <= spot.z + 1.5; z++) {
      assert.ok(lawn(place.cellAt(x, z)), `${x},${z}`);
      assert.equal(place.cellAt(x, z).h, spot.h);
      assert.ok(!snowSpots(place).some(s => s.x === x && s.z === z), 'no snowman on the ice');
    }
  }
});

test('it asks the toys that are there already, and without room there is no rink', () => {
  const place = new Island(all), first = rinkSpot(place), other = rinkSpot(place, beside => beside({ x: Math.floor(first.x), z: Math.floor(first.z) }));
  assert.notDeepEqual(other, first);
  assert.equal(iceRink(place, () => true), null);
  assert.equal(place.group.children.length, 0);
});

test('only in winter', () => {
  for (const season of ['spring', 'summer', 'autumn']) assert.equal(iceRink(new Island(all, season)), null);
  const place = new Island(all), rink = iceRink(place);
  assert.equal(place.mown.length, 3);
  place.season = 'spring';
  rink.update(.04);
  assert.equal(rink.group.visible, false);
});

test('the skaters stay on the ice, never touch each other, and turn round for the explorer', () => {
  for (let t = 0; t < 7; t += .01) {
    const a = eight(t), b = eight(t + Math.PI / 2);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > 1, String(t));
    assert.ok(Math.abs(a.x) < 1.6 && Math.abs(a.z) < 1);
  }
  const place = new Island(all), rink = iceRink(place), { spot, skaters: [a, b] } = rink;
  run(rink, 60, () => assert.ok(Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z) > 1));
  for (const [x, z] of [[1, .5], [-1, -.5], [2, 1.5], [0, .5]]) {
    place.playerAt = () => ({ x: spot.x + x, z: spot.z + z });
    run(rink, 4); // they may stand close at the start
    let least = 9;
    const from = a.t;
    run(rink, 40, () => { for (const s of rink.skaters) least = Math.min(least, Math.hypot(s.at.x - x, s.at.z - z)); });
    assert.ok(least > .7 || Math.abs(a.t - from) < 1e-9, `${x},${z}: ${least}`);
  }
});

test('they twirl once for whoever comes near, not in the title film, and rest in a calm world', () => {
  const place = new Island(all), rink = iceRink(place), { x, z } = rink.spot;
  place.mayBoard = () => false;
  rink.step(x + 1, z + .5);
  assert.equal(heard.length, 0 + heard.filter(h => h === 'swoosh').length);
  rink.step(x + 9, z + .5);
  place.mayBoard = () => true;
  heard.length = 0;
  rink.step(x + 3, z + .5, { x: x + 4, z: z + .5 });
  assert.equal(heard.length, 5);
  assert.ok(rink.skaters.every(s => s.twirl > 0));
  rink.step(x + 2, z + .5, { x: x + 3, z: z + .5 });
  assert.equal(heard.filter(h => h !== 'swoosh').length, 5);
  run(rink, 3);
  calm = true;
  const at = rink.skaters.map(s => s.mesh.position.clone()), twirls = rink.skaters.map(s => s.twirl);
  rink.twirl();
  run(rink, 5);
  assert.deepEqual(rink.skaters.map(s => s.mesh.position.clone()), at);
  assert.deepEqual(rink.skaters.map(s => s.twirl), twirls);
});
