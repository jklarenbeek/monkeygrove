// What makes the islands a clock when you walk there: a numbered lamp at every hour, the door to the
// wheels on the square, four landmarks and the island of the thirteenth hour.
import { makeCharacter, makeTextSprite } from '../entities.js';
import { getCreature } from '../models.js';
import { reducedMotion } from '../a11y.js';
import { sculptor } from '../grove/sculptor.js';
import { broad } from '../anim.js';
import { t } from '../i18n.js';
import { bridges, hatch, hidden, lastBridge, placeOf, places } from './dial.js';
import { buildBridge } from './terrain.js';
import { say } from './paper.js';
import { quietPlaces } from './quiet.js';

const gold = 0xffd451;
// Beside the path where you arrive. The villages keep their front doors clear.
const lampAt = { strand: [2, -5], mill: [4, 2], bloom: [4, 2], cape: [4, 2], town: [-2, 2], tide: [2, -2], vines: [2, -2], garden: [2, 2], stump: [-2, 2] };
export const spots = {
  stars: { icon: '🌠', name: () => t('voyage') },
  moon: { icon: '🐳', name: () => say('Maanbaai', 'Moon Bay') },
  coast: { icon: '🏮', name: () => say('Lichtbaai', 'Lantern Coast') },
  town: { icon: '🏗️', name: () => say('Bouwbaai', 'Build Bay') },
};

function label(place, text, x, y, z, options) {
  let sprite;
  const draw = () => {
    if (sprite) {
      place.group.remove(sprite);
      sprite.material.map?.dispose();
      sprite.material.dispose();
    }
    sprite = makeTextSprite(text(), { scale: 1, bg: '#fff7de', fontSize: 44, ...options, named: true });
    sprite.position.set(x, y, z);
    place.group.add(sprite);
  };
  draw();
  place.dockLabels.push(draw);
}

// A lamp on a post with the hour in a round face. It shines once its story has been told.
function lamp(place, b, light, { x, z }, hour, on) {
  const p = place.worldPos(x, z);
  b.box(0x2b4a6b, p.x, 0.1, p.z, 0.5, 0.2, 0.5);
  b.box(0x3d6390, p.x, 0.62, p.z, 0.13, 1.05, 0.13);
  b.box(gold, p.x, 1.16, p.z, 0.46, 0.08, 0.46);
  (on ? light : b).box(on ? 0xffe27a : 0x5d7c93, p.x, 1.42, p.z, 0.36, 0.44, 0.36);
  b.box(0x2b4a6b, p.x, 1.69, p.z, 0.52, 0.1, 0.52);
  place.cellAt(x, z).walk = false;
  place.addGroundShadow(x, z, { radius: 0.36 });
  label(place, () => String(hour), p.x, 2.2, p.z, { scale: 1.3, pad: 26, fontSize: 60, bg: on ? '#ffd451' : '#123f5c', color: on ? '#4a2c00' : '#ffffff' });
}

const build = {
  // A telescope that looks at the Star Sea.
  stars(b, light) {
    for (const [x, z] of [[-0.28, 0.2], [0.28, 0.2], [0, -0.3]]) b.box(0x7d492a, x, 0.35, z, 0.1, 0.7, 0.1);
    b.box(0x2b2d6b, 0, 0.74, 0, 0.7, 0.14, 0.6);
    for (let i = 0; i < 6; i++) b.box(i % 2 ? 0x5a5fd0 : 0x7c83f5, -0.36 + i * 0.16, 0.92 + i * 0.13, 0.36 - i * 0.16, 0.3, 0.3, 0.3);
    b.box(gold, 0.58, 1.68, -0.58, 0.36, 0.36, 0.2);
    for (const [x, y, z] of [[-0.8, 1.9, 0], [0.2, 2.3, 0.3], [1, 1.2, 0.5]]) {
      light.box(0xfff3a0, x, y, z, 0.22, 0.08, 0.08);
      light.box(0xfff3a0, x, y, z, 0.08, 0.22, 0.08);
    }
  },
  // Nori the little whale rests in a pool with the harbour bell.
  moon(b, light) {
    b.box(0xffe6a4, 0, 0.05, 0, 2.2, 0.12, 1.8);
    b.box(0x2a9ccb, 0, 0.1, 0, 1.9, 0.08, 1.5);
    b.box(0x4b7fd1, 0, 0.42, 0, 1.2, 0.6, 0.8);
    b.box(0x5f95e4, 0, 0.74, 0, 0.96, 0.14, 0.62);
    b.box(0xf3f8ff, 0.02, 0.22, 0.06, 1.14, 0.2, 0.78);
    b.box(0x4b7fd1, -0.74, 0.5, 0, 0.36, 0.2, 0.26);
    for (const s of [-1, 1]) {
      b.box(0x5f95e4, -0.96, 0.68, s * 0.2, 0.24, 0.16, 0.3);
      b.box(0x1d2440, 0.36, 0.48, s * 0.41, 0.1, 0.13, 0.03);
    }
    light.box(0xdff6ff, 0.1, 1, 0, 0.1, 0.3, 0.1);
    for (const s of [-1, 1]) light.box(0xdff6ff, 0.1 + s * 0.16, 1.16, 0, 0.16, 0.1, 0.1);
    light.box(0xfff3b0, 1, 1.5, -0.6, 0.3, 0.3, 0.14);
  },
  // A lighthouse with a paper lantern.
  coast(b, light) {
    b.box(0x8b98a5, 0, 0.12, 0, 1.2, 0.24, 1.2);
    for (let i = 0; i < 5; i++) b.box(i % 2 ? 0xe5484d : 0xfffaf0, 0, 0.44 + i * 0.36, 0, 0.8 - i * 0.07, 0.36, 0.8 - i * 0.07);
    b.box(0x2b4a6b, 0, 2.1, 0, 0.74, 0.1, 0.74);
    light.box(0xffe27a, 0, 2.34, 0, 0.42, 0.4, 0.42);
    b.box(0xe5484d, 0, 2.6, 0, 0.62, 0.16, 0.62);
    b.box(0xe5484d, 0, 2.74, 0, 0.3, 0.14, 0.3);
  },
  // A crane lifts the first house.
  town(b) {
    b.box(0x8b98a5, -0.3, 0.12, 0, 1, 0.24, 0.9);
    for (let i = 0; i < 6; i++) b.box(i % 2 ? 0xffb52b : 0xffcf5f, -0.4, 0.42 + i * 0.34, 0, 0.26, 0.34, 0.26);
    b.box(0xffb52b, 0.16, 2.36, 0, 1.9, 0.2, 0.22);
    b.box(0x5d6b78, -0.66, 2.16, 0, 0.36, 0.3, 0.34);
    b.box(0x3b4652, 0.86, 1.9, 0, 0.04, 0.8, 0.04);
    b.box(0xfffaf0, 0.86, 1.28, 0, 0.6, 0.42, 0.5);
    b.box(0x2a9ccb, 0.86, 1.28, 0.26, 0.18, 0.18, 0.02);
    for (let i = 0; i < 3; i++) b.box(0xe95d48, 0.86, 1.55 + i * 0.11, 0, 0.74 - i * 0.22, 0.12, 0.62 - i * 0.16);
  },
};

function landmark(place, art, id, x, z, mark = { kind: 'spot', id }) {
  const g = art.group(place.group);
  g.position.copy(place.worldPos(x, z));
  place.cellAt(x, z).walk = false;
  place.landmarks.set(x + ',' + z, { x, z, ...mark });
  place.registerPickable(g, { x, z }, { anchorY: 0.8, magnet: 26 });
  place.addGroundShadow(x, z, { radius: 0.8 });
  return g;
}

// A round door in the square. The hands stand still until the first hour shines.
function door(place, art, state) {
  const g = landmark(place, art, 'clock', hatch.x, hatch.z, { kind: 'clock' });
  const b = art.batch(g), light = art.batch(g, true);
  b.box(0x2b4a6b, 0, 0.5, 0, 0.9, 1, 0.5);
  b.box(0x3d6390, 0, 1.5, 0, 1.2, 1.2, 0.56);
  b.box(gold, 0, 2.16, 0, 1.36, 0.14, 0.7);
  b.box(gold, 0, 2.34, 0, 0.5, 0.24, 0.4);
  b.box(0xfffbe9, 0, 1.5, 0.29, 0.96, 0.96, 0.04);
  b.box(0x8a5530, 0, 0.42, 0.26, 0.5, 0.7, 0.04);
  for (let i = 0; i < 12; i++) {
    const a = (i + 1) * Math.PI / 6, on = state.told[i];
    (on ? light : b).box(on ? 0xffb52b : 0x8fa7b5, Math.sin(a) * 0.4, 1.5 + Math.cos(a) * 0.4, 0.32, 0.1, 0.1, 0.03);
  }
  // No snow here: the hours on its face stay easy to read. After dark the face shines (charm.js).
  b.finish().glass = [0xfffbe9];
  light.finish();
  g.rotation.y = Math.PI / 4;
  const hands = [[0.2, 0.07], [0.32, 0.05]].map(([long, wide]) => {
    const pivot = art.group(g, 0, 1.5, 0.335), h = art.batch(pivot);
    h.box(0x2b2d42, 0, long / 2, 0, wide, long, 0.02);
    h.finish();
    return pivot;
  });
  // The short hand shows the real hour of the island.
  const turn = () => {
    const now = new Date(), m = now.getMinutes();
    hands[0].rotation.z = -(now.getHours() % 12 + m / 60) * Math.PI / 6;
    hands[1].rotation.z = -m * Math.PI / 30;
  };
  turn();
  let wait = 0;
  place.addEntity({ update(dt) {
    wait += dt;
    if (wait > 5000) { wait = 0; turn(); }
  } });
}

// Everyone came: a ring of friends around a tree of light, and the book of the unwritten hour.
function unwritten(place, art) {
  buildBridge(place, art, lastBridge, true);
  const g = landmark(place, art, 'hour', hidden.x, hidden.z - 1, { kind: 'hour' });
  const b = art.batch(g), light = art.batch(g, true);
  b.box(0x8a5530, 0, 0.6, 0, 0.36, 1.2, 0.36);
  b.box(0x2b4a6b, 0, 0.1, 0.8, 0.9, 0.2, 0.5);
  b.box(0xfffbe9, 0, 0.3, 0.8, 0.8, 0.14, 0.46);
  b.box(0xe5484d, 0, 0.22, 0.8, 0.88, 0.06, 0.52);
  const tints = [0xffe27a, 0xff9fc0, 0x8fe3ff, 0xc9a6ff];
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4, r = 0.28 + (i % 5) * 0.16;
    light.box(tints[i % 4], Math.cos(a) * r, 1.3 + (i % 7) * 0.2, Math.sin(a) * r, 0.22, 0.22, 0.22);
  }
  b.finish();
  light.finish();
  const calm = reducedMotion();
  ['turtle', 'bunny', 'owl', 'kitten', 'piglet', 'redpanda', 'duckling'].forEach((id, i) => {
    const [dx, dz] = [[-3, 0], [-2, -2], [0, -3], [2, -2], [3, 0], [2, 2], [-2, 2]][i];
    const x = hidden.x + dx, z = hidden.z + dz, p = place.worldPos(x, z);
    const friend = makeCharacter(getCreature(id).full, 0.9, null, 'creature:' + id + ':f');
    friend.position.copy(p);
    friend.rotation.y = broad(Math.atan2(-dx, -dz || 0.01));
    place.group.add(friend);
    place.cellAt(x, z).walk = false;
    place.addGroundShadow(x, z, { radius: 0.36 });
    let time = i;
    if (!calm) place.addEntity({ update(dt) {
      time += dt / 420;
      friend.position.y = p.y + Math.max(0, Math.sin(time)) * 0.13;
    } });
  });
  const p = place.worldPos(hidden.x, hidden.z - 1);
  label(place, () => '✨ ' + say('Het ongeschreven uur', 'The unwritten hour'), p.x, 3.1, p.z, { bg: '#fff3b0' });
}

export function settleHours(place, state) {
  const art = sculptor(), b = art.batch(place.group), light = art.batch(place.group, true), shining = [];
  for (const bridge of bridges) if (bridge.id !== 'town' || !place.district) buildBridge(place, art, bridge);
  for (const { id, x, z, hour } of places) {
    const [dx, dz] = lampAt[id] || [2, -2], cell = { x: x + dx, z: z + dz };
    if (place.landmarks.has(cell.x + ',' + cell.z) || !place.cellAt(cell.x, cell.z)?.walk) continue;
    lamp(place, b, light, cell, hour, state.told[hour - 1]);
    if (state.told[hour - 1]) shining.push(place.worldPos(cell.x, cell.z));
  }
  for (const id of Object.keys(spots)) {
    if (id === 'town' && place.district) continue;
    const { x, z } = placeOf(id), g = landmark(place, art, id, x, z), solid = art.batch(g), glow = art.batch(g, true);
    build[id](solid, glow);
    solid.finish().snow = true;
    const top = glow.finish();
    if (id === 'coast') top.beacon = 2.34; // charm.js turns a beam of light at this height
    const p = place.worldPos(x, z);
    label(place, () => spots[id].icon + ' ' + spots[id].name(), p.x, 3.05, p.z);
  }
  const quiet = quietPlaces(place, b, light);
  shining.push(...quiet.lit);
  door(place, art, state);
  if (state.struck) {
    unwritten(place, art);
    lamp(place, b, light, { x: hidden.x + 2, z: hidden.z + 3 }, 13, true);
  }
  Object.assign(b.finish(), { snow: true, puffs: quiet.puffs, embers: quiet.embers });
  light.finish().lights.push(...shining);
}
