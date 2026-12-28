// Tap a tree and it shakes. Leaves come down in the colours it wears now: green, blossom, autumn
// or snow. In some trees a bird was asleep, and some let something fall. It costs nothing, gives nothing and is not saved.
import { BoxGeometry, Color, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, RingGeometry, Vector3 } from 'three';
import { tween, ease } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { sit } from './tricks.js';

const base = new Vector3(), tip = new Vector3(), away = new Vector3(), still = new Matrix4(), lean = new Matrix4(), petal = new Vector3();
const feathers = [0x4aa8d8, 0xff7a6b, 0xffd166];
const busy = new Set();

// The tree under the finger. Of two behind each other, the one in front.
function under(place, world, x, y) {
  let found = null, near = Infinity;
  world.camera.getWorldDirection(away);
  for (const wood of place.woods?.trees || []) {
    for (let i = 0; i < wood.mesh.count; i++) {
      wood.mesh.getMatrixAt(i, still);
      base.setFromMatrixPosition(still);
      const tall = wood.layers * tip.setFromMatrixColumn(still, 1).length(), far = base.dot(away);
      if (far >= near) continue;
      const foot = world.screenPos(place.group.localToWorld(tip.copy(base)));
      if (Math.abs(foot.x - x) > 90 || foot.y < y - 40) continue;
      const top = world.screenPos(place.group.localToWorld(tip.set(base.x, base.y + tall, base.z))), size = foot.y - top.y;
      // The crown is a ball in the upper two thirds.
      if (Math.hypot(foot.x - x, (foot.y - size * .64 - y) * .9) > size * .36) continue;
      found = { wood, i, tall, key: wood.mesh.uuid + i };
      near = far;
    }
  }
  return found;
}

// Colours of the crown, from the shape as this season paints it.
function leaves({ geometry }) {
  const { position, color } = geometry.attributes, all = [], c = new Color();
  let high = 0;
  for (let i = 0; i < position.count; i++) high = Math.max(high, position.getY(i));
  for (let i = 0; i < position.count; i += 7) if (position.getY(i) > high * .45) all.push(c.fromBufferAttribute(color, i).getHex());
  return all.length ? all : [0x62bd58];
}

// They flutter down nearer to the camera than the wood around. In a view without perspective
// that is the same spot in the picture.
const NEARER = 3;
function shed(place, from, wide, colours, calm, { n = 14, big = 1, hop = 0, rise = -wide * 3, light = false } = {}) {
  if (calm) n = Math.ceil(n / 3);
  const mesh = new InstancedMesh(new BoxGeometry(.13 * big, .03 * big, .09 * big), new MeshBasicMaterial(), n);
  mesh.material._owned = true;
  mesh.frustumCulled = false;
  const fall = Array.from({ length: n }, (_, i) => {
    const colour = new Color(colours[Math.floor(Math.random() * colours.length)]);
    mesh.setColorAt(i, light ? colour : colour.offsetHSL(0, .08, .1 + Math.random() * .16));
    const a = i / n * 6.28, r = wide * (.55 + Math.random() * .6);
    return { x: from.x - away.x * NEARER + Math.cos(a) * r, y: from.y - away.y * NEARER + (Math.random() - .3) * wide, z: from.z - away.z * NEARER + Math.sin(a) * r, a, late: Math.random() * .3 };
  });
  const spin = new Matrix4(), draw = (k) => {
    fall.forEach(({ x, y, z, a, late }, i) => {
      const t = Math.max(0, (k - late) / (1 - late)), size = Math.min(1, k * 12, (1 - t) * 5);
      spin.makeRotationY(a + t * 5).multiply(lean.makeRotationX(Math.sin(a + t * 16) * .9));
      spin.scale(tip.setScalar(size || .001)).setPosition(x + Math.sin(a + t * 9) * .16, y + t * rise + Math.sin(Math.min(1, t * 1.6) * Math.PI) * hop, z + Math.cos(a + t * 8) * .12);
      mesh.setMatrixAt(i, spin);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
  draw(0);
  place.group.add(mesh);
  tween({ ms: 1900, ease: ease.linear, onUpdate: draw, onDone() {
    mesh.removeFromParent();
    mesh.geometry.dispose();
    mesh.material.dispose();
    mesh.dispose();
  } });
}

// What falls out of a tree: boxes of [colour, width, height, x, y], the note of its landing, and when it hangs there.
const DROPS = {
  fruit: { parts: [[0xffc53d, .28, .26, 0, .13], [0x4aa84c, .12, .06, .06, .29]], note: 72, not: ['winter'] },
  oak: { parts: [[0xd9994f, .21, .22, 0, .11], [0x7d5138, .27, .09, 0, .26]], note: 79, not: ['winter', 'spring'] },
  pine: { parts: [[0x9a6640, .27, .13, 0, .065], [0xc08a58, .21, .12, 0, .19], [0x9a6640, .13, .1, 0, .3]], note: 67, not: [] },
};
// It falls beside the trunk, on the side of the viewer and never off the tile of the tree, jumps up twice
// and is gone a moment later. Like the leaves it is drawn in front of the wood around.
const JUMPS = [[.2, 0], [.4, .42], [.54, .14]]; // when it touches the ground, and how high it jumped before
function drop(place, foot, high, kind) {
  const what = DROPS[kind];
  if (!what || what.not.includes(place.season)) return;
  const thing = new Group(), front = away.clone();
  for (const [color, w, h, x, y] of what.parts) {
    const material = new MeshLambertMaterial({ color }), mesh = new Mesh(new BoxGeometry(w, h, w), material);
    material._owned = true;
    mesh.position.set(x, y, 0);
    thing.add(mesh);
  }
  thing.rotation.y = foot.x * 3;
  place.group.add(thing);
  let landed = 0;
  tween({ ms: 2600, ease: ease.linear, onUpdate(_, k) {
    let y = 0;
    const next = JUMPS.findIndex(([at]) => k < at);
    if (next === 0) y = high * (1 - (k / JUMPS[0][0]) ** 2);
    else if (next > 0) {
      const from = JUMPS[next - 1][0], t = (k - from) / (JUMPS[next][0] - from);
      y = 4 * t * (1 - t) * JUMPS[next][1];
    }
    if (landed < 2 && k >= JUMPS[landed][0]) audio.note(what.note + 5 * landed++);
    const out = Math.min(1, k / JUMPS[2][0]) * .2; // to the right on the screen, so the trunk is not behind it
    thing.position.set(foot.x + .25 + out, foot.y + y, foot.z + .15 - out).addScaledVector(front, -NEARER);
    thing.rotation.z = Math.sin(Math.min(1, k / JUMPS[2][0]) * Math.PI * 2) * .5;
    thing.scale.setScalar(Math.min(1, k * 20, (1 - k) * 9) || .01);
  }, onDone() {
    thing.removeFromParent();
    for (const { geometry, material } of thing.children) { geometry.dispose(); material.dispose(); }
  } });
}

function fly(place, from, colour, { size = 1, wing = 0 } = {}) {
  const bird = new Group(), part = (hex, w, h, d, x = 0, y = 0, z = 0) => {
    const material = new MeshLambertMaterial({ color: hex });
    material._owned = true;
    const mesh = new Mesh(new BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    bird.add(mesh);
    return mesh;
  };
  part(colour, .13, .12, .2);
  part(colour, .11, .11, .1, 0, .08, .12);
  if (!wing) part(0xffb03a, .05, .04, .07, 0, .07, .2);
  const wings = [-1, 1].map(side => part(wing || 0xffffff, wing ? .26 : .2, .03, wing ? .3 : .13, side * (wing ? .18 : .15), .04, 0)), turn = (from.x * 7 + from.z * 3) % 6.28;
  bird.rotation.y = turn;
  place.group.add(bird);
  tween({ ms: 2400, ease: ease.linear, onUpdate(_, k) {
    const flap = Math.sin(k * 75) * .8;
    wings.forEach((wing, i) => { wing.rotation.z = (i ? 1 : -1) * flap; });
    bird.position.set(from.x + Math.sin(turn) * k * k * 9, from.y + k * 4.5 + Math.sin(k * 19) * .12, from.z + Math.cos(turn) * k * k * 9);
    bird.scale.setScalar(size * Math.min(1, k * 8, (1 - k) * 6) || .01);
  }, onDone() {
    bird.removeFromParent();
    for (const { geometry, material } of bird.children) { geometry.dispose(); material.dispose(); }
  } });
}

export function rustle(game, x, y) {
  const { place, world } = game, tree = world.camera && under(place, world, x, y);
  if (!tree || busy.has(tree.key)) return false;
  const { wood: { mesh, kind }, i, tall, key } = tree, rest = new Matrix4(), calm = reducedMotion();
  mesh.getMatrixAt(i, rest);
  const crown = base.setFromMatrixPosition(rest).clone();
  crown.y += tall * .7;
  busy.add(key);
  audio.sfx('swoosh', { gain: .45, pitch: 260 });
  shed(place, crown, tall * .3, leaves(mesh), calm);
  tween({ ms: 760, ease: ease.linear, onUpdate(_, k) {
    if (calm) return;
    // It leans to and fro over its foot, less and less.
    const swing = Math.sin(k * Math.PI * 6) * (1 - k) * .13, e = lean.identity().elements;
    e[4] = swing;
    e[6] = -swing * .5;
    mesh.setMatrixAt(i, still.copy(rest).setPosition(0, 0, 0).premultiply(lean).setPosition(rest.elements[12], rest.elements[13], rest.elements[14]));
    mesh.instanceMatrix.needsUpdate = true;
  }, onDone() {
    busy.delete(key);
    mesh.setMatrixAt(i, rest);
    mesh.instanceMatrix.needsUpdate = true;
  } });
  const { elements: e } = rest;
  if (!calm) drop(place, new Vector3(e[12], e[13], e[14]), tall * .5, kind);
  if (!calm && Math.round(e[12] * 5 + e[14] * 11) % 4 === 0) fly(place, crown, feathers[i % 3]);
  return true;
}

// All star stones in a row, from low to high: the stars fly.
function inOrder(place, { spot, step, last }) {
  if (!step) return;
  place.tune = step === (place.tune || 0) + 1 ? step : step === 1 ? 1 : 0;
  if (!last || !place.tune) return;
  place.tune = 0;
  audio.sfx('chest', { gain: .6 });
  shed(place, spot.clone().setY(spot.y + .5), 1.6, [0xfff3a0, 0x9fe3ff, 0xffb3d1, 0xc9b6ff], reducedMotion(), { n: 46, big: 1.3, rise: 2.4, light: true });
  if (!reducedMotion()) place.charm?.sky?.launch(spot.x, spot.z, { ground: spot.y, heard: true });
}

// The things around the quiet places (atlas/quiet.js) answer with their own sound. A number is a
// note: whoever is quick can play a tune on the star stones, so each thing waits only for itself. Close to a
// seat the explorer sits down in it: then the tap is no walk ('sat').
export function poke(game, x, y, crate = false) {
  const { place, world } = game;
  let found = null, near = 1;
  if (world.camera) for (const toy of place.toys || []) {
    const at = world.screenPos(place.group.localToWorld(petal.copy(toy.spot)));
    const px = at.x, py = at.y, top = world.screenPos(place.group.localToWorld(petal.set(toy.spot.x, toy.spot.y + 1, toy.spot.z)));
    const far = Math.hypot(px - x, py - y) / Math.max(24, toy.wide * Math.hypot(top.x - px, top.y - py) * 1.2);
    if (far < near) { near = far; found = toy; }
  }
  if (!found || (crate && !found.sends)) return false;
  if (busy.has(found)) return true;
  const { spot, wide, sound, colours } = found, tone = typeof sound === 'number';
  world.camera.getWorldDirection(away);
  busy.add(found);
  if (tone) { audio.note(sound); inOrder(place, found); }
  else audio.sfx(sound, { gain: .4 });
  found.sends?.(place, spot.clone().setY(spot.y + .2), colours);
  shed(place, spot.clone().setY(spot.y + .3), wide * .6, colours, reducedMotion(), tone ? { n: 6, big: .8, rise: 1.2, light: true } : { n: 14, big: 1.15, hop: 1, light: true });
  tween({ ms: tone ? 160 : 700, onDone() { busy.delete(found); } });
  return found.seat && sit(game, found) ? 'sat' : true;
}

// The crate of lanterns goes before the explorer who may stand in front of it, and nobody has to walk there.
export const send = (game, x, y) => poke(game, x, y, true);

// Fireflies rise from a lamp that burns. A lamp stands still, so only its light answers.
export function glimmer(game, x, y) {
  const { place, world } = game;
  if (!(place.lamp > .2) || !world.camera || busy.has('sparks')) return false;
  let found = null, near = 32;
  for (const spot of place.lampSpots || []) {
    const at = world.screenPos(petal.copy(spot)), far = Math.hypot(at.x - x, at.y - y);
    if (far < near) { near = far; found = spot; }
  }
  if (!found) return false;
  world.camera.getWorldDirection(away);
  busy.add('sparks');
  audio.sfx('swoosh', { gain: .18, pitch: 760 });
  shed(place, place.group.worldToLocal(found.clone()), .3, [0xffd54a, 0xffe27a, 0xffc02e], reducedMotion(), { n: 12, big: .5, rise: 1.5, light: true });
  tween({ ms: 900, onDone() { busy.delete('sparks'); } });
  return true;
}

// Petals jump up from the flowers under a finger. By day a butterfly may have been sitting there.
const REACH = 34;
export function pluck(game, x, y) {
  const { place, world } = game, batches = place.meadow?.blooms() || [];
  if (!batches.length || !world.camera || busy.has('petals')) return false;
  let found = null, near = REACH;
  for (const { mesh, spots } of batches) for (const spot of spots) {
    const p = place.worldPos(spot.x, spot.z);
    petal.set(p.x + spot.dx, p.y + .15, p.z + spot.dz);
    const at = world.screenPos(place.group.localToWorld(petal)), far = Math.hypot(at.x - x, at.y - y);
    if (far < near) {
      near = far;
      found = { mesh, spot, from: new Vector3(p.x + spot.dx, p.y + .25, p.z + spot.dz) };
    }
  }
  if (!found) return false;
  const { mesh, spot, from } = found, calm = reducedMotion(), colours = leaves(mesh);
  world.camera.getWorldDirection(away);
  busy.add('petals');
  audio.sfx('swoosh', { gain: .2, pitch: 520 });
  shed(place, from, .2, colours, calm, { n: 9, big: .62, hop: .55 });
  tween({ ms: 700, onDone() { busy.delete('petals'); } });
  const sunny = place.season !== 'winter' && !(place.night > .4);
  if (!calm && sunny && Math.floor(spot.turn * 100) % 3 === 0) fly(place, from, 0x4a3b52, { size: .62, wing: [0xff9ec4, 0xffd45e, 0x8fc4ff][Math.floor(spot.turn * 10) % 3] });
  return true;
}

// A finger on open water, for a slow device. Others get the rings, fish and whale of charm.js.
export function ripple(place, x, z) {
  if (place.cellAt(Math.floor(x + place.size.w / 2), Math.floor(z + place.size.d / 2))) return false;
  const ring = new Mesh(new RingGeometry(.84, 1, 24).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0xeeffff, transparent: true, depthWrite: false }));
  ring.material._owned = true;
  ring.position.set(x, -.15, z); // just above the sea
  ring.renderOrder = 2;
  ring.scale.setScalar(.1);
  place.group.add(ring);
  audio.sfx('splash');
  tween({ ms: 1000, onUpdate(_, k) {
    ring.scale.setScalar(.1 + .9 * k);
    ring.material.opacity = .85 * (1 - k);
  }, onDone() {
    ring.removeFromParent();
    ring.geometry.dispose();
    ring.material.dispose();
  } });
  return true;
}
