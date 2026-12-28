// Hide-and-seek without a word. A friend hides behind a tree near the explorer and now and then looks round
// the trunk. Who taps it, or walks up to it, has found it: it jumps for joy and hops away to the next tree.
// On every tier: one draw while it shows itself. Nothing is counted, paid or saved, it uses no random
// numbers of the game, and at night and in the rain it is at home.
import { Box3, Matrix4, Ray, Vector3 } from 'three';
import { audio } from './audio.js';
import { friend } from './playmates.js';
import { makeCharacter } from './entities.js';
import { getCreature } from './models.js';
import { reducedMotion } from './a11y.js';
import { resting } from './seasons.js';
import { hearts, touches } from './tricks.js';

const CLOSE = 1.7, NEAR = 2.2, FAR = 10, LOST = 13; // cells: found, and where the next tree may stand

const VIEWER = new Vector3(1, 1.15, 1).normalize(), TRUNK = .62; // half as wide as the crown of the gem tree

// The gem tree and the houses of the home square, as boxes.
function corners(place) {
  return place.group.children.filter(o => o.isMesh && o.userData.pickCell && (o.glass || o === place.tree)).map((o) => {
    const box = new Box3().setFromObject(o), { x, z } = o.userData.pickCell;
    if (o === place.tree) { const c = box.getCenter(new Vector3()); box.min.set(c.x - TRUNK, box.min.y, c.z - TRUNK); box.max.set(c.x + TRUNK, box.max.y, c.z + TRUNK); }
    return { x, z, box };
  }).filter(({ box }) => box.max.y - box.min.y > 1.2);
}

// Where a friend can hide. It looks out on the side of the screen where nothing stands before it, and jumps
// out on a free cell beside its tree or house.
export function hideouts(place) {
  const all = [], m = new Matrix4(), up = new Vector3(), houses = corners(place), ray = new Ray();
  const low = (x, z, h) => { const c = place.cellAt(x, z); return !c || (c.h <= h && !c.wild?.tree && !c.wild?.sight && !place.landmarks?.has(x + ',' + z)); };
  const door = (x, z, k) => [[k, -k], [1, 0], [0, 1], [1, 1], [-k, k]].map(([a, b]) => [x + a, z + b]).find(([a, b]) => {
    const c = place.cellAt(a, b);
    return c?.walk && Math.abs(c.h - place.cellAt(x, z).h) < 2 && low(a, b, 9);
  });
  const seen = p => houses.every(({ box }) => !ray.set(up.copy(p).setY(p.y + .3), VIEWER).intersectsBox(box));
  const add = (x, z, k, back, out) => {
    const free = door(x, z, k);
    if (free && seen(out)) all.push({ x, z, back, out, free: place.worldPos(...free).clone() });
    return !!free && seen(out);
  };
  for (const { mesh, spots, layers } of place.woods?.trees || []) {
    spots.forEach(({ x, z, cell }, i) => {
      mesh.getMatrixAt(i, m);
      const tall = layers * up.setFromMatrixColumn(m, 1).length(), p = new Vector3().setFromMatrixPosition(m), side = Math.min(.46, tall * .28);
      const right = [[1, -1], [1, 0], [2, 1]], left = right.map(([a, b]) => [b, a]);
      const s = [right, left].findIndex(way => way.every(([a, b]) => low(x + a, z + b, cell.h))), k = s ? -1 : 1;
      if (s < 0 || tall < .8) return; // too small to hide behind
      add(x, z, k, new Vector3(p.x - .3, p.y, p.z - .3), new Vector3(p.x + side * k - .1, p.y, p.z - side * k - .1));
    });
  }
  for (const { x, z, box: { min, max } } of houses) {
    const { y } = place.worldPos(x, z), flat = (a, b) => { const c = place.cellAt(x + a, z + b); return !!c && c.h === place.cellAt(x, z).h && low(x + a, z + b, 9); };
    const right = flat(1, -1) && flat(0, -1) && add(x, z, 1, new Vector3(max.x - .45, y, min.z - .25), new Vector3(max.x + .06, y, min.z - .16));
    if (!right && flat(-1, 1) && flat(-1, 0)) add(x, z, -1, new Vector3(min.x - .25, y, max.z - .45), new Vector3(min.x - .16, y, max.z + .06));
  }
  return all;
}

// A little purple dragon that lives nowhere else: easy to see between the leaves, and nobody's own pet.
const hider = () => makeCharacter(getCreature('dragon').full, .54, { M: '#8d62e0', w: '#ff9d3c', B: '#ffe08a', P: '#ff9d3c' }, 'creature:hider');

export function peekaboo(place) {
  const trees = hideouts(place);
  if (!trees.length) return null;
  const pal = friend(place), corner = place.worldPos(0, 0).clone(), top = new Vector3();
  const ground = (p) => { const x = Math.round(p.x - corner.x), z = Math.round(p.z - corner.z), c = place.cellAt(x, z); return c && (c.walk || c.wild?.tree) ? place.worldPos(x, z).y : null; };
  let tree = null, mode = 'in', wait = 2, round = 0;

  // The way over land from one tree to another, or null when there is water or a house in between.
  const clear = (a, b) => {
    const steps = Math.ceil(a.distanceTo(b) * 9);
    for (let i = 0, before = a.y; i <= steps; i++) {
      const y = ground(top.lerpVectors(a, b, i / steps));
      if (y === null || Math.abs(y - before) > 1) return false;
      before = y;
    }
    return true;
  };
  // On a narrow phone the next hiding place had better be one that the child can see.
  const inView = ({ out }) => {
    const { screenPos, renderer } = place.world || {}, frame = screenPos && renderer?.domElement.getBoundingClientRect();
    if (!frame) return false;
    const { x, y } = place.world.screenPos(out);
    return x > frame.left + 24 && x < frame.right - 24 && y > frame.top + 90 && y < frame.bottom - 40;
  };
  const next = (near, from) => {
    const far = t => Math.hypot(t.free.x - near.x, t.free.z - near.z);
    const some = trees.filter(t => t !== tree && far(t) > NEAR && far(t) < FAR && (!from || (from.distanceTo(t.free) > 2 && clear(from, t.free)))).sort((a, b) => far(a) - far(b));
    const shown = some.filter(inView);
    // Nothing else in sight: twice it slips back behind the same tree, then it goes and shows the way.
    if (from && !shown.length && tree && inView(tree) && round % 3) return null;
    const good = shown.length ? shown.slice(0, 5) : some.slice(0, 1);
    return good[round * 3 % (good.length || 1)] || null;
  };
  const settle = (t) => { tree = t; mode = 'in'; wait = 1.6 + round * 5 % 3; pal.at.copy(t.back); };
  const found = () => {
    round++;
    mode = 'found';
    pal.go(tree.free, { ms: 760, high: .7, turn: 2 });
  };

  return {
    pal, trees,
    get tree() { return tree; },
    get mode() { return mode; },
    // Asked before the house whose corner this is (hub.js), so only while it looks out.
    touch(game, x, y) {
      if (mode !== 'out' || !touches(game.world, pal.mesh, pal.tall, x, y, 24)) return false;
      audio.sfx('pop');
      hearts(game, pal.mesh, pal.tall);
      found();
      return true;
    },
    update(dt, near) {
      const now = place.routine, home = !now || resting('bunny', now) || now.shelter || now.weather === 'rain';
      if (!near || place.flight || place.ride || home) {
        if (!pal.busy) pal.mesh?.removeFromParent();
        if (tree && !pal.busy) settle(tree);
        if (!pal.busy) return;
      }
      pal.be('hider', hider);
      if (near && !pal.busy && (!tree || (mode === 'in' && Math.hypot(tree.free.x - near.x, tree.free.z - near.z) > LOST))) {
        const t = next(near);
        if (!t) { pal.mesh.removeFromParent(); tree = null; return; }
        settle(t);
      }
      if (!pal.mesh.parent) place.group.add(pal.mesh);
      if (!pal.busy) step(dt, near);
      pal.mesh.visible = mode !== 'in' || pal.busy;
      pal.update(dt);
    },
  };

  function step(dt, near) {
    wait -= dt;
    if (mode === 'found') return leave(near);
    if (mode === 'run') return settle(tree);
    if (near && Math.hypot(tree.free.x - near.x, tree.free.z - near.z) < CLOSE) {
      if (mode === 'out') { audio.sfx('pop'); place.fx?.poof?.(tree.out.clone().setY(tree.out.y + .5), 10, 0xffd166); return found(); }
    }
    if (wait > 0) return;
    if (mode === 'in') {
      mode = 'out';
      wait = reducedMotion() ? Infinity : 1.8;
      pal.go(tree.out, { ms: 260, high: .06, yaw: Math.PI / 4 });
    } else {
      mode = 'in';
      wait = 1.8 + round * 5 % 3;
      pal.go(tree.back, { ms: 220, high: 0, yaw: Math.PI / 4 });
    }
  }

  function leave(near) {
    const t = near && next(near, pal.at);
    if (!t) { mode = 'in'; wait = 4; pal.go(tree.back, { ms: 300, high: .1 }); return; }
    const from = pal.at.clone(), long = from.distanceTo(t.free), hops = Math.max(2, Math.round(long / .8));
    tree = t;
    mode = 'run';
    pal.go(t.back, { ms: 260 * hops, high: 0, path(k, out) {
      const far = Math.min(1, k * (long + .8) / long);
      out.lerpVectors(from, t.free, far);
      if (far === 1) out.lerp(t.back, (k * (long + .8) - long) / .8);
      out.y = (ground(out) ?? t.back.y) + Math.abs(Math.sin(k * hops * Math.PI)) * .3;
    } });
  }
}
