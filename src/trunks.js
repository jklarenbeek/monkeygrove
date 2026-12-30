// Two hollow trunks in the grass, one near the start and one far away on the same island. Whoever stops on
// one drops in, rolls along under the ground with the pet right behind, and pops out of the other. The way
// leads only where the explorer could walk, so it is a short cut and never a way round a bridge. Two eyes
// blink in the dark until somebody comes near. On every tier. They fill no cell, and nothing is counted,
// paid or saved. With calm motion they only stand there.
import * as THREE from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { tween, ease } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { landAt } from './chamber/land.js';
import { lawn, openSpots, reach } from './playthings.js';

const NEAR = 3.5, AWAY = 15, APART = 9; // tiles: from the start, at most, and between the two

// Two free pieces of level lawn of two by two that the explorer can walk to: the trunk stands on the first
// tile, the explorer and the pet land on the two in front of it. No door, friend, sight or toy of any season
// beside them, nothing tall in front.
export function trunkSpots(place, taken = () => false, tall = []) {
  const start = place.markers?.P?.[0], { w, d } = place.size;
  if (!start) return null;
  const { d: loose, P, ...marks } = place.markers;
  const tops = [...Object.values(place.portals || {}), ...Object.values(place.buildSpots || {}), ...(place.npcs || [])].filter(Boolean), doors = [...tops, ...Object.values(marks).flat()];
  const toys = [0, 1, 2, 3].flatMap(salt => openSpots(place, { salt, each: salt % 2 ? 3 : 1, islands: { home: 1 } }));
  const sights = [...(place.landmarks?.keys() || [])].map(k => k.split(',').map(Number)), ways = reach(place, start);
  const open = (x, z, h) => { const c = place.cellAt(x, z); return lawn(c) && c.h === h && landAt(x, z).id === 'home' && ways.has(z * 1000 + x) && !place.landmarks?.has(x + ',' + z) && !taken(x, z); };
  const low = (x, z, h) => { const c = place.cellAt(x, z); return !c || (c.h <= h && !c.wild?.tree && !c.wild?.sight); };
  // As the camera sees it: somewhere behind the blocks, the balloon, a friend or a sign with its name.
  const behind = (list, wide, long) => (x, z) => list.some(t => t && Math.abs((x - t.x) - (z - t.z)) < wide && x + z < t.x + t.z && x + z > t.x + t.z - long);
  const tucked = behind(tall, 2.5, 7), signed = behind([...tops, ...sights.map(([x, z]) => ({ x, z }))], 1.8, 6), hidden = (x, z) => tucked(x, z) || signed(x, z);
  const free = [];
  for (let z = 1; z < d - 2; z++) for (let x = 1; x < w - 2; x++) {
    const c = place.cellAt(x, z), off = Math.hypot(x - start.x, z - start.z);
    if (!c || off < NEAR || hidden(x, z) || ![[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => open(x + a, z + b, c.h)) || !low(x + 2, z + 2, c.h)) continue;
    if (doors.some(t => Math.hypot(t.x - x, t.z - z) < 2.2) || toys.some(t => Math.hypot(t.x - x, t.z - z) < 1.6) || sights.some(([p, q]) => Math.hypot(p - x, q - z) < 2.8)) continue;
    free.push({ x, z, off });
  }
  // Close to the start, and as long a way as the island has.
  let best = null, most = -Infinity;
  for (const a of free) if (a.off <= AWAY) for (const b of free) {
    const far = Math.hypot(a.x - b.x, a.z - b.z);
    if (far >= APART && far - a.off * 1.5 > most) { most = far - a.off * 1.5; best = [a, b]; }
  }
  return best?.map(({ x, z }) => ({ x, z })) ?? null;
}

const N = 14, SIZE = 1.06 / N, C = (N - 1) / 2;
const palette = { B: '#8a5a34', D: '#6d4426', L: '#e2b878', M: '#c8935a', K: '#1c120c', G: '#7fb850', R: '#e5484d', W: '#fff8ea' };
const out = (x, z) => Math.hypot(x - C, z - C);
// Bark with grooves, rings on the cut, moss on one side, and a toadstool at the foot.
const TRUNK = shape(N, 5, N, palette, (x, y, z) => {
  const far = out(x, z), turn = Math.atan2(z - C, x - C);
  if (x >= 10 && z <= 3) { // the toadstool
    const cap = Math.max(Math.abs(x - 11.5), Math.abs(z - 1.5)) < 2;
    if (y === 3 && cap) return (x + z) % 3 === 0 ? 'W' : 'R';
    if (y < 3 && x > 10 && x < 13 && z > 0 && z < 3) return 'W';
  }
  if (far < 4.1) return y === 0 && 'K';
  if (far >= 6.1 + (y === 0 ? .6 : 0) || y > 3) return false;
  if (y === 3) return far > 5.2 ? 'B' : 'LM'[Math.floor(far * 2) % 2];
  return turn > 1.9 && turn < 2.9 && y > 0 ? 'G' : 'BBD'[Math.floor((turn / Math.PI + 1) * 9) % 3];
});
const EYES = shape(6, 2, 1, palette, x => x < 2 || x > 3 ? 'W' : false);
const TUNE = [76, 72, 69, 67, 64, 67, 69, 72, 76, 79], DUST = [0x9a6a3e, 0xb98a55, 0x7a4e2b];
const glow = new THREE.MeshBasicMaterial({ vertexColors: true });

// In at one, along under the ground, out of the other.
export function tumble(game, way) {
  const { player, pet, place } = game, m = player?.mesh;
  if (game.mode !== 'hub' || reducedMotion() || !m?.parent || player.hopping || player.locked || player.carrying || player.riding || player.queue.length || player.moveIntent) return false;
  const { from, to } = way, friend = pet?.mesh.parent ? pet : null, parts = [];
  const end = { x: to.x, z: to.z + 1 }, beside = { x: to.x + 1, z: to.z }, dig = 620 + 42 * from.at.distanceTo(to.at);
  let guests = friend ? 2 : 1;
  player.hopping = true;
  player.landing = { ...end }; // a tap meanwhile plans its way from there
  if (friend) friend.trail.length = 0; // it ends the hop that it is in, and follows
  // The camera, the friends and the toys see the explorer travel; nobody bumps into anything down there.
  const view = place.ride = m.userData.rest = m.position.clone();
  const show = (who, yes) => { who.mesh.visible = yes; if (who.shadow) who.shadow.visible = yes; };
  const settle = (who, { x, z }) => {
    who.x = x; who.z = z;
    who.mesh.position.copy(place.worldPos(x, z));
    who.mesh.scale.setScalar(who.baseScale);
    who.mesh.rotation.set(0, 0, 0, 'XYZ');
    who.hopping = false;
    show(who, true);
  };
  player.trick = () => {
    for (const part of parts) part.cancel();
    player.trick = way.guest = player.landing = place.ride = m.userData.rest = null;
    player.facing = 0;
    settle(player, end);
    if (friend?.place === place) settle(friend, beside);
  };
  way.guest = player;
  const step = (ms, onUpdate, onDone, delay = 0) => parts.push(tween({ ms, delay, ease: ease.linear, onUpdate: (_, k) => onUpdate(k), onDone }));
  const go = (who, wait, spot, done) => {
    const { mesh } = who, start = new THREE.Vector3(), size = who.baseScale, me = who === player, land = place.worldPos(spot.x, spot.z);
    let ready = false;
    // A hop over the hole, and down with a turn.
    step(460, (k) => {
      if (!ready) { ready = true; start.copy(mesh.position); who.hopping = true; if (who.shadow) who.shadow.visible = false; }
      mesh.position.lerpVectors(start, from.at, Math.min(1, k * 1.6)).y += k < .5 ? Math.sin(k * Math.PI) * .6 : .6 - (k - .5) ** 2 * 7;
      mesh.rotation.y = k * k * Math.PI * 3;
      mesh.scale.setScalar(size * (1 - Math.max(0, k - .55) * .9));
    }, () => {
      show(who, false);
      if (me) audio.sfx('swoosh');
      let heard = -1, puffs = 0;
      step(dig, (k) => {
        const p = mesh.position.lerpVectors(from.at, to.at, ease.inOutQuad(k));
        if (!me) return;
        view.copy(p);
        const note = Math.floor(k * TUNE.length);
        if (note !== heard && TUNE[note]) audio.note(TUNE[heard = note]);
        if (k * 14 < puffs) return;
        // The grass moves where they roll. Water stays still.
        puffs++;
        const x = Math.floor(p.x + place.size.w / 2), z = Math.floor(p.z + place.size.d / 2);
        if (place.cellAt(x, z)?.walk) place.fx?.emit(place.worldPos(x, z), 4, { colors: DUST, speed: .8, up: 1.2, life: 480, spread: .25 });
      }, () => {
        show(who, true);
        if (who.shadow) who.shadow.visible = false;
        if (me) audio.sfx('pop');
        place.fx?.emit(to.at.clone().setY(to.at.y + .35), me ? 12 : 6, { colors: DUST, speed: 1.2, up: 1.8, life: 620, spread: .25 });
        step(520, (k) => {
          const over = Math.max(0, (k - .35) / .65);
          mesh.position.lerpVectors(to.at, land, over).y += 4 * k * (1 - k) * 1.25;
          mesh.rotation.y = (1 - k) * (1 - k) * -Math.PI * 3;
          mesh.scale.setScalar(size * Math.min(1, .6 + k * 1.6));
          if (me) view.set(mesh.position.x, land.y, mesh.position.z);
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
  go(player, 0, end, () => { audio.sfx('hop'); landed(); });
  if (friend) go(friend, 240, beside, landed);
  return true;
}

export function hollowTrunks(place, taken, tall) {
  const spots = trunkSpots(place, taken, tall);
  if (!spots) return null;
  const eyes = buildVoxelMesh(EYES, { cacheKey: 'charm:eyes', castShadow: false });
  eyes.material = glow;
  eyes.scale.setScalar(.055);
  eyes.rotation.y = Math.PI / 4;
  eyes.userData.alive = true;
  const both = spots.map(({ x, z }) => {
    const mesh = buildVoxelMesh(TRUNK, { cacheKey: 'charm:trunk', receiveShadow: true }), at = place.worldPos(x, z).clone();
    mesh.scale.setScalar(SIZE);
    mesh.position.copy(at);
    place.group.add(mesh);
    for (const [a, b] of [[0, 0], [1, 0], [0, 1]]) place.mow?.({ x: at.x + a, z: at.z + b }, .6);
    // A finger on the trunk: walk to it.
    place.registerPickable?.(mesh, () => trunks.guest ? null : { x, z }, { anchorY: .2, magnet: 0 });
    return { x, z, at, mesh };
  });
  place.group.add(eyes);
  let time = 0;
  const trunks = {
    both, eyes, guest: null,
    // Stopping on one means: down. Not before the first task, and not for the monkey of the title.
    step(x, z) {
      const from = both.find(t => t.x === x && t.z === z);
      if (!from || !place.mayBoard?.()) return;
      Object.assign(trunks, { from, to: both.find(t => t !== from) });
      place.board?.(trunks, tumble);
    },
    update(dt, near) {
      time += dt;
      const here = near && both.reduce((a, b) => a.at.distanceTo(near) < b.at.distanceTo(near) ? a : b);
      const shy = !here || trunks.guest || here.at.distanceTo(near) < 1.7;
      eyes.visible = !shy;
      if (shy) return;
      const calm = reducedMotion(), t = time % 5.2;
      const shut = !calm && (t < .13 || (t > .3 && t < .42)); // twice, quickly
      eyes.position.copy(here.at).y += .2 + (calm ? 0 : Math.sin(time * .9) * .015);
      eyes.scale.set(.055, shut ? .008 : .055, .055);
    },
  };
  return trunks;
}
