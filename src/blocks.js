// Three star blocks in a row, just above the head of the explorer, near the start. Who hops along under
// them bumps each with the head: it jumps up, a golden number comes out, and the next one is one more. After
// ten there is a small party, the blocks are gone for a moment, and it starts again at one. Counting is all
// there is to it: nothing is paid or saved. Three draws on every tier. Under a block a tap means: jump.
import { Color, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { rimmed } from './digits.js';
import { tween, ease } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { landAt } from './chamber/land.js';
import { lawn, openSpots } from './playthings.js';
import { touches } from './tricks.js';

const N = 10, SIZE = .74 / N, HIGH = 1.42, LAST = 10, AWAY = 14; // seconds without blocks after the party
const STAR = ['..........', '....YY....', '....YY....', '.YYYYYYYY.', '..YYYYYY..', '...YYYY...', '..YYYYYY..', '..YY..YY..', '..Y....Y..', '..........'];
const palette = { B: '#f08a2c', D: '#b9591a', Y: '#fff3c4' };
const edge = (...at) => at.filter(k => k === 0 || k === N - 1).length > 1;
// The same star on the four sides and on top, and a dark rim.
const BLOCK = shape(N, N, N, palette, (x, y, z) => {
  const side = x === 0 || x === N - 1 ? [z, y] : z === 0 || z === N - 1 ? [x, y] : y === N - 1 ? [x, N - 1 - z] : null;
  if (edge(x, y, z)) return 'D';
  return side ? (STAR[N - 1 - side[1]][side[0]] === 'Y' ? 'Y' : 'B') : 'B';
});
// After sunset the blocks give a warm light of their own. The number is as bright by night as by day.
const wood = new MeshLambertMaterial({ vertexColors: true }), gold = new MeshBasicMaterial({ vertexColors: true });
const EMBER = new Color(0x8a4a18);
const TUNE = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76];

// Three level cells in a row on the first island, as near to the start as it gets, with a free cell at both
// ends to come from. No door, friend, sight or toy beside them.
export function blockSpots(place, taken = () => false) {
  const start = place.markers?.P?.[0], { w, d } = place.size;
  if (!start) return null;
  // No door, friend or house stands behind a block, as the camera sees it.
  const { d: loose, P, ...marks } = place.markers;
  const doors = [...Object.values(place.portals || {}), ...Object.values(place.buildSpots || {}), ...Object.values(marks).flat(), ...(place.npcs || [])].filter(Boolean);
  const toys = [0, 1, 2, 3].flatMap(salt => openSpots(place, { salt, each: salt % 2 ? 3 : 1, islands: { home: 1 } }));
  const hides = (s, t) => Math.abs((s.x - t.x) - (s.z - t.z)) < 1.5 && s.x + s.z > t.x + t.z && s.x + s.z < t.x + t.z + 6;
  const clear = (list, row, far) => list.every(t => row.every(s => Math.hypot(t.x - s.x, t.z - s.z) >= far));
  const sights = [...(place.landmarks?.keys() || [])].map(k => k.split(',').map(Number));
  const open = (x, z, h) => { const c = place.cellAt(x, z); return lawn(c) && c.h === h && landAt(x, z).id === 'home' && !place.landmarks?.has(x + ',' + z) && !taken(x, z); };
  let best = null, least = 15;
  for (let z = 2; z < d - 2; z++) for (let x = 2; x < w - 2; x++) for (const [a, b] of [[1, 0], [0, 1]]) {
    const { h } = place.cellAt(x, z) || {}, off = Math.hypot(x - start.x, z - start.z);
    if (off < 2.5 || off >= least || ![-2, -1, 0, 1, 2].every(k => open(x + a * k, z + b * k, h))) continue;
    const row = [-1, 0, 1].map(k => ({ x: x + a * k, z: z + b * k }));
    if (clear(doors, row, 1.9) && !doors.some(t => row.some(s => hides(s, t))) && clear(toys, row, 1.6) && sights.every(([p, q]) => Math.hypot(p - x, q - z) >= 3.2)) { least = off; best = row; }
  }
  return best;
}

let count = 0; // goes on after a lesson, until the page is closed

// Straight up against the block and down again.
function jump(game, block) {
  const { player } = game, m = player?.mesh;
  if (game.mode !== 'hub' || !m?.parent || player.hopping || player.locked || player.carrying || player.riding || player.queue.length || player.moveIntent) return false;
  if (reducedMotion()) return block.bump();
  const y = m.position.y;
  let hit = false;
  player.hopping = true; // a step that is asked for meanwhile waits in the queue
  tween({ ms: 300, ease: ease.linear, onUpdate(_, k) {
    m.position.y = y + 4 * k * (1 - k) * .46;
    if (!hit && k > .45) { hit = true; block.bump(); }
  }, onDone() {
    m.position.y = y;
    player.hopping = false;
    if (game.player === player) player._next();
  } });
  return true;
}

export function starBlocks(place, taken) {
  const spots = blockSpots(place, taken);
  if (!spots) return null;
  let away = 0, shown = null, age = 0;
  const show = (n, at) => {
    shown?.removeFromParent();
    shown = buildVoxelMesh(rimmed(n), { cacheKey: 'blocks:n' + n, castShadow: false });
    shown.material = gold;
    shown.userData.alive = true;
    shown.rotation.set(-.6, Math.PI / 4, 0, 'YXZ'); // straight towards the camera, or the holes fill up with gold
    shown.position.copy(at);
    place.group.add(shown);
    age = 0;
  };
  // From afar a tap on a block walks to it. While they are gone a finger goes through.
  const there = (yes) => { for (const { mesh, spot } of all) if (yes) place.registerPickable?.(mesh, spot, { magnet: 0 }); else place.unregisterPickable?.(mesh); };
  const all = spots.map((spot) => {
    const mesh = buildVoxelMesh(BLOCK, { cacheKey: 'charm:starblock' }), at = place.worldPos(spot.x, spot.z).clone();
    mesh.material = wood;
    mesh.scale.setScalar(SIZE);
    mesh.position.copy(at).y += HIGH;
    mesh.userData.alive = true;
    place.group.add(mesh);
    place.mow?.(at, .5);
    const block = { spot, mesh, home: mesh.position.clone(), up: 1, under: false, bump() {
      if (away) return false;
      count++;
      block.up = 0;
      audio.note(TUNE[count - 1]);
      show(count, block.home);
      if (count === LAST) {
        count = 0;
        away = AWAY;
        there(false);
        audio.sfx('chest');
        for (const { home } of all) place.fx?.emit(home, 14, { speed: 2.2, up: 2.4, life: 900, spread: .4 });
      } else place.fx?.emit(block.home, 5, { colors: [0xffd23f, 0xffffff], speed: 1, up: 1.4, life: 500, spread: .2 });
      return true;
    } };
    return block;
  });
  there(true);
  return {
    all, spots,
    get count() { return count; },
    get shown() { return shown; },
    // The explorer stands under a block and a finger comes on the block, on the ground below or on the explorer: jump.
    tap(game, x, z) {
      const { player } = game, block = !away && player?.x === x && player.z === z && all.find(({ spot }) => spot.x === x && spot.z === z);
      return !!block && jump(game, block);
    },
    touch(game, x, y) {
      const { player, world } = game;
      return !!player?.mesh && touches(world, player.mesh, player.headH, x, y, 20) && this.tap(game, player.x, player.z);
    },
    update(dt) {
      const calm = reducedMotion(), body = place.heroes?.()[0]?.mesh?.position;
      wood.emissive.copy(EMBER).multiplyScalar(place.lamp || 0);
      if (away && (away = Math.max(0, away - dt)) === 0) {
        for (const b of all) b.up = 0;
        there(true);
      }
      for (const b of all) {
        const { mesh, home } = b;
        // The head comes against it in the middle of a hop, not after the landing.
        const under = !!body && Math.hypot(body.x - home.x, body.z - home.z) < .45 && body.y < home.y;
        if (under && !b.under && !place.ride) b.bump();
        b.under = under;
        mesh.visible = !away;
        if (b.up < 1) {
          b.up = Math.min(1, b.up + dt / .34);
          const k = calm ? 0 : Math.sin(b.up * Math.PI) * (1 - b.up * .3);
          mesh.position.y = home.y + k * .34;
          mesh.scale.set(SIZE * (1 + k * .1), SIZE * (1 - k * .12), SIZE * (1 + k * .1));
        }
      }
      if (!shown) return;
      age += dt;
      const out = Math.min(1, age / .22), gone = Math.max(0, (age - 1.1) / .3);
      shown.scale.setScalar(.15 * (calm ? 1 : ease.outBack(out)) * Math.max(.001, 1 - gone));
      shown.position.y = shown.userData.from ??= shown.position.y;
      shown.position.y += .8 + (calm ? .3 : .5 * Math.sin(out * Math.PI / 2));
      if (gone >= 1) { shown.removeFromParent(); shown = null; }
    },
  };
}
