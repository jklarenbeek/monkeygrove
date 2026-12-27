// A slide down the hill of the first island. The highest corner by the sea is a dead end; now whoever
// gets there goes down with a whoosh, the pet right behind, and lands on the lawn below. It hugs the
// terraces, so nobody has to climb anything new, and it leads only where the explorer could walk. On
// every tier. Nothing is counted, paid or saved. With calm motion it only stands there.
import * as THREE from 'three';
import { tween, ease } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { landAt } from './chamber/land.js';
import { STEP_H } from './config.js';

const LONG = 5; // tiles from the top to the end
// Along the hill: how far from the top tile, and how high above the terrace below the top.
const LINE = [[.42, 3, .2], [1.5, 3, .12], [2.5, 2, .14], [3.5, 1, .2], [4.55, 1, .07]];
const WIDE = .36, WALL = .1, HIGH = .2, SKIRT = .34;
const TUNE = [88, 86, 84, 81, 79, 76, 74, 72];

// The top of a hill of three terraces that goes down towards the child, with the sea on its right,
// and a free place beside its end.
export function slideSpot(place) {
  const { w, d } = place.size, at = (x, z) => place.cellAt(x, z);
  const heights = [3, 3, 2, 1, 1, 1], grass = c => !!c?.walk && (c.wild ? !c.wild.tree && !c.wild.crop && !c.wild.sight : '.1234'.includes(c.ch));
  for (let z = 1; z < d - heights.length; z++) for (let x = 1; x < w - 1; x++) {
    if (landAt(x, z).id !== 'home' || at(x + 1, z)?.walk || at(x + 1, z + 1)?.walk || !grass(at(x + 1, z + LONG)) || at(x + 1, z + LONG).h !== 1) continue;
    if (heights.every((h, i) => { const c = at(x, z + i); return grass(c) && c.h === h && !place.landmarks?.has(x + ',' + (z + i)); })) return { x, z };
  }
  return null;
}

function build(line) {
  const at = [], colour = [], c = new THREE.Color();
  const sheet = (...p) => { for (const i of [0, 1, 2, 0, 2, 3]) { at.push(...p[i]); colour.push(c.r, c.g, c.b); } };
  const N = 16, points = Array.from({ length: N + 1 }, (_, i) => line.getPoint(i / N));
  for (let i = 0; i < N; i++) {
    const { y: a, z: s } = points[i], { y: b, z: e } = points[i + 1], out = WIDE + WALL;
    c.set(i % 2 ? 0x7fd6f2 : 0x9be3f8);
    sheet([-WIDE, a, s], [-WIDE, b, e], [WIDE, b, e], [WIDE, a, s]);
    for (const side of [-1, 1]) {
      const near = side * WIDE, far = side * out, wall = (x, low, high) => side * (x === far ? 1 : -1) > 0
        ? sheet([x, a + high, s], [x, b + high, e], [x, b + low, e], [x, a + low, s])
        : sheet([x, a + low, s], [x, b + low, e], [x, b + high, e], [x, a + high, s]);
      c.set(0xd93f47); wall(near, 0, HIGH);
      c.set(0xe5484d); wall(far, -SKIRT, HIGH);
      c.set(0xff7a6b);
      const [l, r] = side < 0 ? [far, near] : [near, far];
      sheet([l, a + HIGH, s], [l, b + HIGH, e], [r, b + HIGH, e], [r, a + HIGH, s]);
    }
  }
  const box = (x, y, z, w, h, d, ink) => {
    const [l, r, n, f, u] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h];
    c.set(ink); sheet([l, u, n], [l, u, f], [r, u, f], [r, u, n]);
    sheet([l, y, f], [r, y, f], [r, u, f], [l, u, f]);
    sheet([r, y, f], [r, y, n], [r, u, n], [r, u, f]);
    sheet([l, y, n], [l, y, f], [l, u, f], [l, u, n]);
    sheet([r, y, n], [l, y, n], [l, u, n], [r, u, n]);
  };
  // The end of the chute, and a gate at the top with a little sun on it.
  const { y, z } = points[N];
  c.set(0xe5484d); sheet([-WIDE - WALL, y - SKIRT, z], [WIDE + WALL, y - SKIRT, z], [WIDE + WALL, y, z], [-WIDE - WALL, y, z]);
  const foot = points[0].y - .2;
  box(0, foot, .28, .92, .16, .34, 0xc98a4b);
  for (const x of [-.5, .5]) for (let i = 0; i < 5; i++) box(x, foot + i * .29, .42, .1, .29, .1, i % 2 ? 0xffffff : 0x2f9fd8);
  box(0, foot + 1.4, .42, 1.24, .14, .14, 0xffd23f);
  box(0, foot + 1.54, .42, .34, .22, .1, 0xff9142);
  box(0, foot + 1.6, .42, .54, .1, .09, 0xffd23f);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colour, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat._owned = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Down it goes, from wherever on the slide the explorer stands.
export function whoosh(game, slide) {
  const { player, pet, place } = game, m = player?.mesh;
  if (game.mode !== 'hub' || reducedMotion() || !m?.parent || player.hopping || player.locked || player.carrying || player.riding || player.queue.length || player.moveIntent) return false;
  const { line, base, end } = slide, friend = pet?.mesh.parent ? pet : null, parts = [];
  const from = Math.min(.5, Math.max(0, (player.z - slide.spot.z) / LONG)), last = place.worldPos(end.x, end.z), beside = place.worldPos(end.x - 1, end.z);
  let guests = friend ? 2 : 1;
  player.hopping = true;
  player.landing = { ...end }; // a tap meanwhile plans its way from there
  if (friend) friend.trail.length = 0; // it ends the hop that it is in, and follows
  // Down on the lawn, whatever happened on the way.
  const settle = (who, x, z, to) => {
    who.x = x; who.z = z;
    who.mesh.position.copy(to);
    who.mesh.scale.setScalar(who.baseScale);
    who.mesh.rotation.set(0, 0, 0, 'XYZ');
    who.hopping = false;
  };
  player.trick = () => {
    for (const part of parts) part.cancel();
    player.trick = slide.guest = player.landing = null;
    player.facing = 0;
    settle(player, end.x, end.z, last);
    if (friend?.place === place) settle(friend, end.x - 1, end.z, beside);
  };
  slide.guest = player;
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  const on = (k, out) => out.copy(line.getPoint(k)).add(base);
  const go = (who, wait, to, high, done) => {
    const { mesh } = who, start = new THREE.Vector3(), size = who.baseScale;
    let turn = null;
    const step = (ms, onUpdate, onDone, delay = 0) => parts.push(tween({ ms, delay, ease: ease.linear, onUpdate: (_, k) => onUpdate(k), onDone }));
    step(380, (k) => {
      if (turn === null) {
        const { y } = mesh.rotation;
        turn = Math.atan2(Math.sin(y), Math.cos(y));
        start.copy(mesh.position);
        mesh.rotation.order = 'YXZ';
        who.hopping = true;
      }
      mesh.position.lerpVectors(start, on(from, p), k).y += Math.sin(k * Math.PI) * .5;
      mesh.rotation.y = turn * (1 - k);
    }, () => {
      if (who === player) audio.sfx('swoosh');
      let heard = -1;
      step(1250 * (1 - from), (k) => {
        const way = from + (1 - from) * (k * .35 + k * k * .65);
        on(way, p);
        on(Math.min(1, way + .02), q);
        mesh.position.copy(p);
        // Leaning back, arms in the air.
        mesh.rotation.x = -.42 - Math.atan2(p.y - q.y, q.z - p.z) * .2 + Math.sin(k * 14) * .04;
        mesh.rotation.z = Math.sin(k * 9) * .07;
        mesh.scale.set(size * .97, size * 1.05, size * .97);
        const note = Math.floor(way * TUNE.length);
        if (who === player && note !== heard && TUNE[note]) audio.note(TUNE[heard = note]);
      }, () => {
        const off = mesh.position.clone();
        step(300, (k) => {
          mesh.position.lerpVectors(off, to, k).y += Math.sin(k * Math.PI) * high;
          mesh.rotation.x = -.42 * (1 - k);
          mesh.rotation.z = 0;
        }, done);
      });
    }, wait);
  };
  const landed = () => {
    if (--guests) return;
    player.trick?.();
    if (game.player !== player || game.mode !== 'hub') return;
    player.onArrive?.(end.x, end.z);
    player._next();
  };
  go(player, 0, last, .45, () => { audio.sfx('hop'); game.particles?.emit(last.clone().setY(last.y + .1), 10, { colors: slide.dust(), speed: 1.3, up: 1.4, life: 650, spread: .3 }); landed(); });
  if (friend) go(friend, 260, beside, .3, landed);
  return true;
}

const DUST = { winter: [0xffffff, 0xe4f1ff], autumn: [0xf08a2c, 0xf7bd3f, 0xd9542b], spring: [0xffb7d5, 0xffffff, 0x9fe0b0], summer: [0x8fd18a, 0xffe07a, 0xffffff] };

export function hillSlide(place) {
  const spot = slideSpot(place);
  if (!spot) return null;
  const line = new THREE.CatmullRomCurve3(LINE.map(([z, h, up]) => new THREE.Vector3(0, h * STEP_H + up, z)));
  const top = place.worldPos(spot.x, spot.z), base = top.clone().setY(top.y - 3 * STEP_H), mesh = build(line);
  mesh.position.copy(base);
  place.group.add(mesh);
  for (let i = 0; i < LONG; i++) place.nearby?.mow({ x: base.x, z: base.z + i }, .62);
  const slide = {
    mesh, spot, line, base, guest: null, end: { x: spot.x + 1, z: spot.z + LONG }, // in sight, and not behind the balloon
    dust: () => DUST[place.season] || DUST.summer,
    // Stopping on the upper half means: down.
    step(x, z) { if (x === spot.x && z >= spot.z && z < spot.z + 3) place.board?.(slide, whoosh); },
  };
  // A finger anywhere on the slide: walk to the top.
  place.registerPickable?.(mesh, () => slide.guest ? null : spot, { anchorY: .4, magnet: 0 });
  return slide;
}
