// Kiki's little theatre: a wooden floor, a red curtain, instruments, strings of lights
// and log benches with friends who hop along. Only blocks, in two draws, on every tier.
import { sculptor } from '../grove/sculptor.js';
import { makeCharacter } from '../entities.js';
import { getCreature } from '../models.js';
import { ease, tween } from '../anim.js';
import { reducedMotion } from '../a11y.js';

const wood = [0xc98a4b, 0xbd7d40, 0xd4975a], red = [0xc7363f, 0xb12b36, 0xd64a4d], gold = 0xffc94d;
const LISTENERS = [['bunny', 2.2, 7, .1], ['turtle', 3.7, 7, .5], ['duckling', 8.4, 7, -.1], ['hedgehog', 9.8, 7, -.3]];

export function buildSet(place) {
  const art = sculptor(), solid = art.batch(place.group), glow = art.batch(place.group, true);
  const at = (x, z, on = x, level = z) => { // any spot, at the height of a tile
    const p = place.worldPos(0, 0), { y } = place.worldPos(Math.round(on), Math.round(level));
    return { x: p.x + x, y, z: p.z + z };
  };
  const box = (hex, x, y, z, w, h, d) => { const p = at(x, z, 6, 3); solid.box(hex, p.x, p.y + y, p.z, w, h, d); };

  // The floor, and a skirt with golden scallops along the two sides a child sees.
  for (let i = 0; i < 12; i++) box(wood[i * 7 % 3], 6, .012, 1.625 + i * .25, 7.04, .03, .24);
  for (let i = 0; i < 14; i++) {
    box(red[i % 3], 2.75 + i * .5, -.14, 4.54, .5, .3, .06);
    box(gold, 2.75 + i * .5, -.03, 4.58, .34, .1, .04);
  }
  for (let i = 0; i < 6; i++) {
    box(red[i % 3], 9.54, -.14, 1.75 + i * .5, .06, .3, .5);
    box(gold, 9.58, -.03, 1.75 + i * .5, .04, .1, .34);
  }

  // The curtain falls in folds. At both ends it is drawn aside.
  for (let i = 0; i < 28; i++) box(red[(i * 5 + (i >> 2)) % 3], 2.63 + i * .25, 1.15, 1.42 + (i % 2) * .07, .25, 2.3, .12);
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    box(red[i], 6 + side * (3.3 - i * .2), 1.15, 1.62 + i * .05, .22, 2.3 - i * .1, .16);
    box(gold, 6 + side * (3.3 - i * .2), .8, 1.64 + i * .05, .24, .1, .18);
  }
  for (let i = 0; i < 15; i++) box(i & 1 ? 0xe85a58 : gold, 2.75 + i * .4643, 2.2 - (i % 2) * .04, 1.66, .47, .34 + (i % 2) * .08, .12);
  for (const x of [2.45, 9.55]) {
    box(0x8a5230, x, 1.3, 1.5, .22, 2.8, .22);
    box(gold, x, 2.75, 1.5, .32, .16, .32);
  }
  box(0x9c6036, 6, 2.5, 1.5, 7.3, .18, .2);
  box(gold, 6, 2.72, 1.52, .5, .5, .14);
  box(0xfff3c4, 6, 2.72, 1.6, .24, .24, .06);

  // A drum with a cymbal. Kiki's own instrument is in bars.js.
  box(0x3f7fd0, 8, .3, 3, .62, .5, .62);
  box(0xfff6e4, 8, .57, 3, .56, .05, .56);
  for (const y of [.09, .51]) box(gold, 8, y, 3, .66, .06, .66);
  box(0x6f7682, 8.5, .45, 2.7, .05, .9, .05);
  box(0xffdc6b, 8.5, .92, 2.7, .46, .04, .46);

  // Logs to sit on, with an aisle in the middle.
  const lawn = (hex, x, y, z, w, h, d) => { const p = at(x, z, 6, 7); solid.box(hex, p.x, p.y + y, p.z, w, h, d); };
  for (const x of [3, 9]) {
    lawn(0x9a6238, x, .13, 7, 2.7, .24, .4);
    lawn(0xb87d4b, x, .26, 7, 2.6, .05, .32);
    for (const end of [-1.36, 1.36]) lawn(0xe7c08c, x + end, .13, 7, .04, .18, .3);
  }

  // Two poles on the grass carry the lights to the stage.
  const line = (x0, z0, y0, x1, z1, y1) => {
    const n = 11;
    for (let i = 1; i < n; i++) {
      const k = i / n, sag = Math.sin(k * Math.PI) * .45, p = at(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, 6, 7);
      const y = p.y + y0 + (y1 - y0) * k - sag;
      solid.box(0x5e4636, p.x, y + .1, p.z, .05, .06, .05);
      glow.box([0xfff0a0, 0xffe27a, 0xfff6c8][i % 3], p.x, y, p.z, .13, .14, .13);
    }
  };
  for (const x of [1, 11]) {
    lawn(0x8a5230, x, .95, 5.6, .13, 1.9, .13);
    lawn(gold, x, 1.95, 5.6, .22, .14, .22);
    line(x, 5.6, 1.9, x < 6 ? 2.45 : 9.55, 1.5, 2.95);
  }
  solid.finish().castShadow = true;
  glow.finish();

  for (const [x, z] of [[2, 7], [3, 7], [4, 7], [8, 7], [9, 7], [10, 7], [1, 6], [11, 6], [8, 3], [4, 4]]) {
    const cell = place.cellAt(x, z);
    if (cell) cell.walk = false;
  }
  // The friends on the logs look up at the stage and hop with every note.
  const friends = LISTENERS.map(([id, x, z, turn]) => {
    const creature = getCreature(id);
    if (!creature) return null;
    const mesh = makeCharacter(creature.full, .5, null, 'creature:' + id + ':f'), p = at(x, z, 6, 7);
    mesh.position.set(p.x, p.y + .28, p.z);
    mesh.rotation.y = Math.PI + turn;
    place.group.add(mesh);
    return mesh;
  }).filter(Boolean);
  const base = friends.map(f => f.position.y);
  // One that is touched jumps for joy (tricks.js), on top of what the music makes it do.
  const joy = friends.map(() => 0);
  place.animals = friends.map((mesh, i) => ({ mesh, tall: .5, follows: false, cheer() {
    if (!joy[i]) tween({ ms: 520, ease: ease.linear, onUpdate(_, k) { joy[i] = 1 - k; lift(0, i); } });
    return true;
  } }));
  const lift = (k, i) => {
    friends[i].position.y = base[i] + Math.max(0, k - i * .12) * .16 + Math.sin(joy[i] * Math.PI) * (reducedMotion() ? .05 : .34);
  };
  return { friends, hop(k) { friends.forEach((_, i) => lift(k, i)); } };
}
