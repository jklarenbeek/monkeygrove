// The sandcastle on Music Beach grows. Every time the explorer comes to stand beside it, and with every
// tap from close by, something is added: walls, taller towers, a keep, a gate, shells and at last a flag.
// Once it is finished and the explorer has gone, the sea takes most of it back, and it can begin again.
// On every tier, one draw. Nothing is counted, paid or saved.
import * as THREE from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { broad } from './anim.js';
import { bits } from './playthings.js';

const N = 17, M = 8, HIGH = 23, SIZE = 1.5 / N, NEAR = 2.3, FAR = 9, TIDE = 6; // tiles, and seconds away before the sea comes
const palette = { S: '#f7d694', s: '#eec57e', w: '#d2a465', D: '#6d4630', R: '#e8505b', Y: '#ffd64a', P: '#ff9fb8', O: '#ff9466', W: '#fff6ea', B: '#2aa7c9' };
export const FIRST = 1, LAST = 7;
const TUNE = [60, 62, 64, 67, 69, 72, 76, 79], SAND = [0xf7d694, 0xeec57e, 0xfff0cc], PARTY = [0xff5f7e, 0xffd84a, 0x5cc8ff, 0xffffff];

// The castle after `n` additions. Steps never take away what was there.
export function castleModel(n) {
  const corner = n >= 2 ? 10 : 6, wall = 5, keep = n >= 3 ? 13 : 0;
  return shape(N, HIGH, N, palette, (x, y, z) => {
    const a = Math.abs(x - M), b = Math.abs(z - M), out = Math.max(a, b), sand = (x * 3 + y * 5 + z * 7) % 6 ? 'S' : 's';
    if (y === 0) return Math.hypot(a, b) < 9.6 ? 'w' : '.';
    // Four towers on the corners, with teeth and later with a shell on every top.
    const tx = a - 5.5, tz = b - 5.5;
    if (Math.abs(tx) <= 1.5 && Math.abs(tz) <= 1.5) {
      // A starfish on the outside of every tower.
      const star = n >= 5 && (a === 7) !== (b === 7) && Math.abs(y - 6) + Math.abs(Math.min(a, b) - 5) < 1.5;
      if (y < corner) return star ? 'O' : sand;
      if (y === corner) return Math.abs(tx) === 1.5 && Math.abs(tz) === 1.5 ? sand : '.';
      return '.';
    }
    // Walls in between, with the gate towards the sea.
    if (n >= 1 && out >= 5 && out <= 6 && Math.min(a, b) < 4) {
      const gate = n >= 4 && out === 6 && ((z > M && a < 2) || (x > M && b < 2));
      if (gate && y < 4 && !(y === 3 && Math.min(a, b) === 1)) return 'D';
      if (n >= 5 && out === 6 && y === 3 && Math.min(a, b) > 1) return Math.min(a, b) === 2 ? 'P' : 'W'; // shells
      if (y < wall) return sand;
      return y === wall && out === 6 && Math.min(a, b) % 2 === 1 ? sand : '.';
    }
    // The keep in the middle, its windows, its roof and the flag.
    if (keep && out <= 3) {
      if (y < keep) return n >= 4 && out === 3 && (y === 9 || y === 10) && Math.min(a, b) === 0 ? 'D' : sand;
      if (n < 6) return y === keep && out === 3 && Math.min(a, b) % 2 === 1 ? sand : '.';
      if (y < keep + 4) return out <= 3 - (y - keep) ? 'R' : '.';
    }
    if (n >= 7 && x === M && z === M && y >= keep + 4) return 'W';
    if (n >= 7 && z === M && x > M && x < M + 5 && y >= HIGH - 4 && y < HIGH - 1) return x - M < 4 || y !== HIGH - 3 ? 'Y' : '.';
    return '.';
  });
}

// The little bucket of whoever began it stays beside it.
const PAIL = shape(6, 6, 6, palette, (x, y, z) => {
  const far = Math.hypot(x - 2.5, z - 2.5);
  if (y === 5) return far < 1.6 ? 'S' : '.';
  return far < 2 + y * .25 ? (y === 3 ? 'W' : 'B') : '.';
});

export function sandcastle(place, x, z) {
  const at = place.worldPos(x, z), group = new THREE.Group(), over = new THREE.Vector3();
  group.position.copy(at);
  group.userData.alive = true;
  place.group.add(group);
  const pail = buildVoxelMesh(PAIL, { cacheKey: 'sandcastle:pail' });
  pail.scale.setScalar(.07);
  pail.position.set(-.2, 0, 1.02);
  group.add(pail);
  const paper = bits(place.group);
  let mesh = null, step = FIRST, pop = 0, beside = true, gone = 0;
  const show = () => {
    if (mesh) group.remove(mesh);
    mesh = buildVoxelMesh(castleModel(step), { cacheKey: 'sandcastle:' + step, receiveShadow: true });
    mesh.scale.setScalar(SIZE);
    group.add(mesh);
  };
  const near = () => { const p = place.playerAt?.(); return p ? Math.hypot(p.x - x, p.z - z) : Infinity; };
  const add = () => {
    const calm = reducedMotion();
    if (step === LAST) {
      TUNE.slice(-4).forEach((note, i) => audio.note(note, i * .11));
      if (!calm && !paper.busy) paper.burst(over.set(at.x, HIGH * SIZE, at.z), false, 14, PARTY);
      return;
    }
    step++;
    show();
    pop = calm ? 0 : 1;
    audio.note(TUNE[step]);
    if (calm) return;
    paper.burst(over.set(at.x, .5, at.z), false, step === LAST ? 22 : 8, step === LAST ? PARTY : SAND);
    if (step === LAST) audio.sfx('sparkle');
  };
  show();
  const castle = {
    group, spot: { x, z }, add,
    get step() { return step; },
    // A finger on it. From far away it stays a tap on the ground: the explorer comes closer.
    touch({ world, player }, px, py) {
      if (near() > NEAR) return false;
      const [top, foot, side] = [[0, step === LAST ? 1.9 : 1.2, 0], [0, 0, 0], [.75, 0, -.75]].map(([a, h, b]) => world.screenPos(over.set(at.x + a, at.y + h, at.z + b)));
      const wide = Math.max(24, side.x - foot.x);
      if (py < top.y - 10 || py > foot.y + wide * .6 || Math.abs(px - foot.x) > wide) return false;
      if (player && !player.hopping && !player.trick) {
        player.face(Math.sign(x - player.x), Math.sign(z - player.z));
        player.facing = broad(player.facing);
      }
      add();
      return true;
    },
    update(ms) {
      const dt = Math.min(.05, ms / 1000), far = near();
      if (far < 1.5 && !beside && step < LAST && place.mayBoard?.()) add(); // not for the monkey of the title
      beside = far < 1.5;
      paper.update(dt);
      if (pop > 0) {
        pop = Math.max(0, pop - dt * 4);
        const k = Math.sin(pop * Math.PI) * .12;
        mesh.scale.set(SIZE * (1 + k), SIZE * (1 - k), SIZE * (1 + k));
      }
      gone = step > FIRST && far > FAR ? gone + dt : 0;
      if (gone < TIDE) return;
      gone = 0;
      step = FIRST;
      show();
    },
  };
  place.addEntity(castle);
  return castle;
}
