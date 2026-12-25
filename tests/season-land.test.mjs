import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Place, TEMPLATES, parseLayout } from '../src/chamber/index.js';
import { CutscenePlace } from '../src/cutscene/place.js';
import { surround } from '../src/chamber/land.js';
import { cheer, setWind, windMaterial } from '../src/voxel.js';

const colours = (place) => place.floorList.map(({ c }) => { const k = new THREE.Color(); place.floor.getColorAt(c.instanceId, k); return k.getHexString(); });
const lesson = () => {
  const place = Object.create(Place.prototype), { w, d, cells } = parseLayout(surround(TEMPLATES.fetch[0], 'garden', 7));
  const list = [];
  cells.forEach((row, z) => row.forEach((c, x) => { if (c && c.ch !== 'V' && c.ch !== 'X') { c.instanceId = list.length; list.push({ x, z, c }); } }));
  const floor = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), list.length);
  Object.assign(place, { theme: 'garden', size: { w, d }, cells, floorList: list, floor });
  for (const { x, z, c } of list) floor.setColorAt(c.instanceId, new THREE.Color(place._floorColors(c, x, z, {})));
  return place;
};

test('the country around a lesson changes with the season, the board never does', () => {
  const place = lesson(), summer = colours(place);
  // A verb has painted a tile of the board.
  const tile = place.floorList.find(({ c }) => !c.wild && !c.scenery);
  place.tintCell(tile.x, tile.z, 0xff0000);
  place.dress('winter', [0xf5fbff, 0xbcdff6]);
  const winter = colours(place);
  let changed = 0;
  place.floorList.forEach(({ c }, i) => {
    if (c === tile.c) assert.equal(winter[i], 'ff0000');
    else if (c.wild || c.scenery) changed += winter[i] !== summer[i];
    else assert.equal(winter[i], summer[i]);
  });
  assert.ok(changed > 40);
  place.dress('summer', [1, 2]);
  colours(place).forEach((hex, i) => { if (i !== tile.c.instanceId) assert.equal(hex, summer[i]); });
});

test('a story keeps its own colours', () => {
  const place = lesson(), before = colours(place);
  CutscenePlace.prototype.dress.call(place, 'winter', [0xf5fbff, 0xbcdff6]);
  assert.deepEqual(colours(place), before);
});

test('a wave of joy starts here and now, and never where the plants stand still', () => {
  const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>' };
  windMaterial().onBeforeCompile(shader);
  const { uCheer } = shader.uniforms;
  setWind(5, 0);
  cheer(3, 4);
  assert.ok(uCheer.value.z < 0);
  setWind(6, .06);
  cheer(3, 4);
  assert.deepEqual(uCheer.value.toArray(), [3, 4, 6]);
});
