// What the friends on the island say is true. In spring somebody planted flowers in a pair of
// boots, in summer a rubber duck bobs on the pond, in autumn a coin lies under the leaves and
// in winter there is one mitten in the snow. Whoever finds it gets a small surprise and
// nothing else: no cell, no task, no bananas and nothing in a save.
import * as THREE from 'three';
import { buildVoxelMesh } from './voxel.js';
import { makeContactShadow } from './blobshadow.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { lawn, openSpots } from './playthings.js';

const BOOT = {
  palette: { G: '#3f9b5a', g: '#2f7d47', Y: '#f6c945', K: '#4a3a30', P: '#ff7fae', p: '#ffd1e2', L: '#7ed16a' },
  layers: [
    ['.KKK.', '.KKK.', '.KKK.', '.KKK.', '.KKK.'],
    ['.GGG.', '.GGG.', '.GGG.', '.GGG.', '.gGg.'],
    ['.GGG.', '.GGG.', '.GGG.', '.gGg.', '.....'],
    ['.GGG.', '.GGG.', '.GGG.', '.....', '.....'],
    ['.YYY.', '.YKY.', '.YYY.', '.....', '.....'],
    ['.....', 'L.L.L', '..L..', '.....', '.....'],
    ['.....', '.P.P.', '..L..', '.....', '.....'],
    ['.P.P.', 'PpPpP', '.PPP.', '.....', '.....'],
    ['.....', '.P.P.', '..p..', '.....', '.....'],
  ],
};
const DUCK = {
  palette: { Y: '#ffd23e', y: '#f2b522', O: '#ff8a2b', K: '#2b2f3a' },
  layers: [
    ['..yyy..', '.yyyyy.', '.yyyyy.', '.yyyyy.', '.yyyyy.', '..yyy..', '.......'],
    ['..YYY..', '.YYYYY.', 'YYYYYYY', 'YYYYYYY', 'yYYYYYy', '..YYY..', '.......'],
    ['..YYY..', '...Y...', '.YYYYY.', '.YYYYY.', '.YYYYY.', '..YYY..', '.......'],
    ['...Y...', '.......', '.......', '..YYY..', '..YYY..', '..YYY..', '.......'],
    ['.......', '.......', '.......', '..YYY..', '..YYY..', '..YYY..', '..OOO..'],
    ['.......', '.......', '.......', '..YYY..', '..YYY..', '..KYK..', '.......'],
    ['.......', '.......', '.......', '.......', '..YYY..', '..YYY..', '.......'],
  ],
};
const COIN = { palette: { Y: '#ffd23e', O: '#e8a11f' }, layers: [['.OOO.'], ['OYYYO'], ['OYOYO'], ['OYYYO'], ['.OOO.']] };
const MITTEN = {
  palette: { R: '#e5484d', r: '#c23a40', W: '#ffffff' },
  layers: [
    ['.WWW...', '.RRRR..', '.RRRRR.', '.RRRRR.', '.RRRR..', '..RR...'],
    ['.WWW...', '.RRRRR.', '.RWWRRr', '.RWWRRr', '.RRRR..', '..RR...'],
    ['.WWW...', '.rRRr..', '.rRRRr.', '.rRRRr.', '.rRRr..', '.......'],
  ],
};

const near = (a, x, z) => a.x === x && a.z === z;

const thing = (model, key, size) => {
  const mesh = buildVoxelMesh(model, { cacheKey: 'find:' + key });
  mesh.scale.setScalar(size);
  return mesh;
};
// Two of a kind on one tile, side by side.
const pair = (place, at, model, key, size, gap) => {
  if (!at) return null;
  const group = new THREE.Group(), two = [-gap, gap].map(x => { const m = thing(model, key, size); m.position.x = x; group.add(m); return m; });
  group.add(makeContactShadow({ radius: .3 }));
  group.position.copy(place.worldPos(at.x, at.z));
  group.rotation.y = Math.PI / 4;
  group.userData.alive = true;
  place.group.add(group);
  return { x: at.x, z: at.z, group, two, t: Infinity };
};
// Water of two tiles by two at the shore, close to the arrival, with nothing tall in front.
export function openWater({ size, markers, cells }) {
  const p = markers?.P?.[0], land = (x, z) => cells[z]?.[x];
  if (!p) return null;
  let best = null;
  for (let z = 3; z < size.d - 6; z++) for (let x = 3; x < size.w - 6; x++) {
    const far = Math.hypot(x + .5 - p.x, z + .5 - p.z);
    if (far < 4 || far > 16 || (best && far >= best.far)) continue;
    const own = [[0, 0], [1, 0], [0, 1], [1, 1]], front = [2, 3, 4].flatMap(n => [[n, n], [n, n - 1], [n - 1, n]]);
    const shore = [[-1, 0], [-1, 1], [0, -1], [1, -1], [2, 0], [2, 1], [0, 2], [1, 2]];
    if (own.some(([a, b]) => land(x + a, z + b)) || !shore.some(([a, b]) => lawn(land(x + a, z + b)))) continue;
    if (front.every(([a, b]) => { const c = land(x + a, z + b); return !c || (lawn(c) && !(c.h > 0)); })) best = { x: x + .5, z: z + .5, far };
  }
  return best;
}
// What each season hides. `at` is a quiet spot on the lawn of the home island.
const MAKE = {
  // They dance a few steps for whoever comes to look.
  spring(place, at) {
    const it = pair(place, at, BOOT, 'boot', .085, .23);
    return it && { ...it, long: 1.9, start: () => [72, 76, 79, 76, 79, 84].forEach((n, i) => audio.note(n, i * .3)),
      show(k) {
        it.two.forEach((boot, i) => {
          const beat = k * 6 - i, up = k < 1 && beat > 0 ? Math.abs(Math.sin(beat * Math.PI)) * (Math.floor(beat) % 2 === 0) : 0;
          boot.position.y = up * .34;
          boot.rotation.z = up * (i ? -.22 : .22);
        });
      } };
  },
  // One mitten, until somebody looks closer: there is its partner.
  winter(place, at) {
    const it = pair(place, at, MITTEN, 'mitten', .062, .2);
    if (!it) return null;
    it.two[1].visible = false;
    it.two[1].rotation.y = -.35;
    it.two[0].rotation.y = .35;
    return { ...it, long: 1.2, start: () => [76, 83, 88].forEach((n, i) => audio.note(n, i * .16)),
      show(k) {
        it.two[1].visible = true;
        it.two.forEach((m, i) => {
          m.position.y = Math.sin(Math.min(1, k * 1.25) * Math.PI) * (i ? .75 : .45);
          m.rotation.x = i ? (1 - Math.min(1, k * 1.25)) * -Math.PI * 2 : 0;
        });
      } };
  },
  summer(place) {
    const at = openWater(place);
    if (!at) return null;
    const group = new THREE.Group(), duck = thing(DUCK, 'duck', .085), home = place.worldPos(at.x, at.z);
    group.add(duck);
    group.position.set(home.x, -.22, home.z);
    group.userData.alive = true;
    place.group.add(group);
    return { x: at.x, z: at.z, group, two: [duck], t: Infinity, long: 1.3, wide: 3.2, start: () => [93, 98, 93].forEach((n, i) => audio.note(n, i * .14)),
      idle(time) {
        group.position.set(home.x + Math.cos(time * .31) * .32, -.22 + Math.sin(time * 1.9) * .025, home.z + Math.sin(time * .31) * .32);
        duck.rotation.y = -time * .31;
        duck.rotation.z = Math.sin(time * 1.4) * .06;
      },
      show(k) { group.rotation.y = k * Math.PI * 4 * (2 - k); duck.position.y = Math.sin(k * Math.PI) * .3; } };
  },
  // Out of the leaves it comes, and back into them it goes.
  autumn(place) {
    const group = new THREE.Group(), coin = thing(COIN, 'coin', .1);
    group.add(coin);
    group.visible = false;
    group.userData.alive = true;
    place.group.add(group);
    return { group, two: [coin], t: Infinity, long: 1.7, hidden: true, start: () => audio.sfx('coin'),
      show(k) {
        group.visible = k < 1;
        coin.position.y = .25 + Math.sin(k * Math.PI) * 1.25;
        coin.rotation.y = k * Math.PI * 7;
      } };
  },
};

export function finds(place) {
  const made = {};
  // Not next to the snowman of winter or a puddle of spring.
  let hidden; // the same for as long as this island stands, and looked at for every tile by whoever wants a free one
  const look = () => {
    const toys = [...openSpots(place), ...openSpots(place, { salt: 3, each: 3 })];
    return openSpots(place, { salt: 4, each: 30, apart: 1 }).find(s => s.id === 'home' && toys.every(t => Math.hypot(t.x - s.x, t.z - s.z) >= 2)) || null;
  };
  const spot = () => hidden === undefined ? hidden = look() : hidden;
  let time = 0, close = false;
  const play = (it) => {
    it.t = 0;
    it.start();
    if (reducedMotion()) { it.show(it.hidden ? .5 : 1); it.still = true; }
  };
  return {
    get made() { return made; },
    get spot() { return spot(); },
    update(dt) {
      const { season } = place, calm = reducedMotion();
      if (!(season in made)) made[season] = MAKE[season]?.(place, spot()) ?? null;
      for (const [id, it] of Object.entries(made)) if (it && !it.hidden) it.group.visible = id === season;
      const it = made[season];
      if (!it) return;
      if (!calm) { time += dt; it.idle?.(time); }
      if (it.t === Infinity) return;
      it.t += dt;
      const k = Math.min(1, it.t / it.long);
      if (!it.still || k === 1) it.show(k);
      if (k === 1) { it.t = Infinity; it.still = false; }
    },
    // A finger on the water, in the measure of the world.
    touch(x, z) {
      const it = made[place.season];
      if (!it?.wide || it.t !== Infinity || Math.hypot(x - it.group.position.x, z - it.group.position.z) > 1) return false;
      play(it);
      return true;
    },
    // The explorer lands on (x, z). `heaps` are the leaves of this autumn (playthings.js).
    step(x, z, heaps = []) {
      const it = made[place.season];
      if (!it) return false;
      if (it.wide) {
        const was = close;
        close = Math.hypot(x - it.x, z - it.z) < it.wide;
        if (!close || was || it.t !== Infinity) return false;
      } else if (it.hidden) {
        // Always the same heap, the first one near the houses.
        const heap = heaps.find(h => h.id === 'home');
        if (!heap || !near(heap, x, z) || heap.full <= .5) return false;
        it.group.position.copy(heap.at);
      } else if (!near(it, x, z) || it.t !== Infinity) return false;
      play(it);
      return true;
    },
  };
}
