// In winter a meadow near the arrival has been flooded: an ice rink. A penguin and a rabbit skate figures
// of eight on it and leave real tracks, which the frost slowly wipes away. The explorer can walk on it,
// leaves tracks as well, and the skaters turn round in time. They twirl for whoever comes, and for a tap.
// On Medium and High. It fills no cell, and nothing is counted, paid, saved or sent.
import * as THREE from 'three';
import { buildVoxelMesh } from './voxel.js';
import { getCreature } from './mesh/creatures.js';
import { makeGlowPlane } from './glow.js';
import { reducedMotion } from './a11y.js';
import { PENGUIN } from './floes.js';
import { bits, lawn, openSpots } from './playthings.js';
import { landAt } from './chamber/land.js';
import { touches } from './tricks.js';
import { audio } from './audio.js';

const WIDE = 5, DEEP = 4, DOT = 48, ICE = [2.35, 1.86]; // tiles, pixels in a tile, how far the ice reaches
const LONG = 1.5, SIDE = .7; // half a figure of eight
const TWIRL = 1.7, ROUND = 9; // seconds
const FLAKES = [0xffffff, 0xd9f1ff, 0xa9dcf5];
const POSTS = [[-1, -1], [1, -1], [-1, 1], [1, 1]], CORNER = [2.44, 1.94], HIGH = .72;

// A friend with a scarf on layer `neck`, of which one end hangs out.
const dressed = (model, neck, colour) => ({ palette: { ...model.palette, S: colour }, layers: model.layers.map((rows, y) => y === neck
  ? rows.map(row => row.replace(/[^.]/g, 'S')) : rows) });

// Where a skater is at `t`, on a lying eight. Two of them a quarter apart never touch.
export const eight = t => ({ x: Math.sin(t) * LONG, z: Math.sin(t * 2) * SIDE });

// The nearest level meadow of the first island where the ice fits, beside nothing that stands there in
// winter. `taken` knows the toys. The spot is the middle, between two tiles.
export function rinkSpot(place, taken = () => false) {
  const start = place.markers?.P?.[0], { w, d } = place.size;
  if (!start) return null;
  const near = [...Object.values(place.portals || {}), ...Object.values(place.buildSpots || {}), ...(place.npcs || []), ...openSpots(place, { islands: { home: 1 } })].filter(Boolean);
  let best = null, least = 22;
  for (let z = 1; z < d - DEEP; z++) for (let x = 1; x < w - WIDE; x++) {
    const { h } = place.cellAt(x, z) || {}, mid = { x: x + (WIDE - 1) / 2, z: z + (DEEP - 1) / 2 }, off = Math.hypot(mid.x - start.x, mid.z - start.z);
    if (h === undefined || off < 4 || off >= least || landAt(x, z).id !== 'home') continue;
    let free = true;
    for (let a = 0; free && a < WIDE; a++) for (let b = 0; free && b < DEEP; b++) {
      const c = place.cellAt(x + a, z + b);
      free = lawn(c) && c.h === h && !place.landmarks?.has(`${x + a},${z + b}`);
    }
    const beside = t => t.x >= x - 1 && t.x <= x + WIDE && t.z >= z - 1 && t.z <= z + DEEP;
    if (free && !near.some(beside) && !taken(beside)) { least = off; best = { ...mid, h }; }
  }
  return best;
}

function sheet() {
  const paint = () => {
    const canvas = globalThis.document?.createElement('canvas'), pen = canvas?.getContext?.('2d', { willReadFrequently: true });
    if (pen) { canvas.width = WIDE * DOT; canvas.height = DEEP * DOT; }
    return pen;
  };
  const clean = paint(), pen = clean && paint();
  if (!pen) return null;
  const blob = (more, wave) => {
    clean.beginPath();
    for (let i = 0; i <= 90; i++) {
      const a = i / 90 * Math.PI * 2, far = more + wave * (Math.sin(a * 5 + 1) + Math.sin(a * 8) * .6), round = v => Math.sign(v) * Math.abs(v) ** .8;
      clean.lineTo((WIDE / 2 + round(Math.cos(a)) * (ICE[0] + far)) * DOT, (DEEP / 2 + round(Math.sin(a)) * (ICE[1] + far)) * DOT);
    }
    clean.fill();
  };
  clean.fillStyle = '#fff'; // the snow that was swept aside
  blob(.06, .045);
  const shine = clean.createLinearGradient(0, 0, WIDE * DOT, DEEP * DOT);
  [[0, '#d3eefa'], [.36, '#a9d9f0'], [.44, '#d2eef9'], [.5, '#b2def2'], [.56, '#cdebf8'], [1, '#9acfea']].forEach(([k, colour]) => shine.addColorStop(k, colour));
  clean.fillStyle = shine;
  blob(-.13, .06);
  pen.drawImage(clean.canvas, 0, 0);
  pen.globalCompositeOperation = 'source-atop'; // tracks end where the ice ends
  const map = new THREE.CanvasTexture(pen.canvas), px = v => (v + WIDE / 2) * DOT, pz = v => (v + DEEP / 2) * DOT;
  map.colorSpace = THREE.SRGBColorSpace;
  return {
    map,
    groove(from, to) {
      const dx = to.x - from.x, dz = to.z - from.z, far = Math.hypot(dx, dz) || 1, a = -dz / far * .07, b = dx / far * .07;
      pen.lineWidth = 1.1;
      for (const [side, colour] of [[1.3, '#7fb9d8'], [-.7, '#7fb9d8'], [1, '#fff'], [-1, '#fff']]) {
        pen.strokeStyle = colour;
        pen.beginPath();
        pen.moveTo(px(from.x + a * side), pz(from.z + b * side));
        pen.lineTo(px(to.x + a * side), pz(to.z + b * side));
        pen.stroke();
      }
    },
    frost() {
      pen.globalAlpha = .03;
      pen.drawImage(clean.canvas, 0, 0);
      pen.globalAlpha = 1;
      map.needsUpdate = true;
    },
  };
}

// Four lanterns in one draw: a post, a lamp and a roof each.
function lanterns(group, own) {
  const m = new THREE.Matrix4(), c = new THREE.Color(), mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), own(new THREE.MeshBasicMaterial({ toneMapped: false })), 12);
  POSTS.forEach(([x, z], i) => [[.09, HIGH, HIGH / 2, 0x5b3a26], [.19, .2, HIGH + .1, 0xffd884], [.28, .06, HIGH + .23, 0x6b452d]].forEach(([wide, high, y, colour], k) => {
    mesh.setMatrixAt(i * 3 + k, m.makeScale(wide, high, wide).setPosition(x * CORNER[0], y, z * CORNER[1]));
    mesh.setColorAt(i * 3 + k, c.set(colour));
  }));
  const shine = makeGlowPlane(0xffc46b, 6.4, 0); // a pool of light on the ice
  shine.rotation.x = -Math.PI / 2;
  shine.position.y = .05;
  group.add(mesh, shine);
  return shine;
}

export function iceRink(place, taken) {
  const spot = place.season === 'winter' && rinkSpot(place, taken);
  if (!spot) return null;
  const home = place.worldPos(spot.x, spot.z).setY(place.worldPos(Math.floor(spot.x), Math.floor(spot.z)).y), group = new THREE.Group(), paper = sheet();
  const own = mat => { mat._owned = true; return mat; };
  const ice = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, DEEP).rotateX(-Math.PI / 2), own(new THREE.MeshLambertMaterial(paper ? { map: paper.map, alphaTest: .5 } : { color: 0xc4e6f5 })));
  ice.position.y = .025;
  ice.receiveShadow = true;
  group.add(ice);
  const shine = lanterns(group, own);
  const skaters = [[dressed(PENGUIN, 6, '#e5484d'), .072, 'penguin'], [dressed(getCreature('bunny').full, 5, '#3f8fd6'), .08, 'bunny']].map(([model, size, name], i) => {
    const mesh = buildVoxelMesh(model, { cacheKey: 'rink:' + name, castShadow: false });
    mesh.scale.setScalar(size);
    mesh.rotation.order = 'YXZ';
    group.add(mesh);
    return { mesh, t: i * Math.PI / 2, twirl: 0, face: null, lean: 0, at: null, mark: null };
  });
  group.position.copy(home);
  group.userData.alive = true;
  place.group.add(group);
  for (const x of [-1.1, 0, 1.1]) place.nearby?.mow({ x: home.x + x, z: home.z }, 2);
  const flakes = bits(place.group), over = new THREE.Vector3();
  let near = false, frost = 0, fun = 5, turns = 0, way = 1, turned = 0;

  const stand = (s, dt) => {
    const now = eight(s.t), next = eight(s.t + .05 * way), dx = next.x - now.x, dz = next.z - now.z, to = Math.atan2(dx, dz);
    const bend = s.face === null ? 0 : Math.atan2(Math.sin(to - s.face), Math.cos(to - s.face));
    s.face = s.face === null ? to : s.face + bend * Math.min(1, dt * 9);
    s.lean += (Math.max(-1, Math.min(1, bend * 2.2)) * .3 - s.lean) * Math.min(1, dt * 6);
    const k = s.twirl > 0 ? 1 - s.twirl / TWIRL : 0;
    s.mesh.position.set(now.x, .035 + Math.sin(k * Math.PI) * .3, now.z);
    s.mesh.rotation.set(k ? 0 : .1, s.face + k * k * (3 - 2 * k) * Math.PI * 6, k ? 0 : -s.lean);
    s.at = now;
  };
  skaters.forEach(s => stand(s, 0));

  // In a calm world only the bells are heard.
  const twirl = (who = skaters, heard = true) => {
    if (heard) [79, 84, 88, 91, 96].forEach((n, i) => audio.note(n, i * .1));
    if (reducedMotion()) return;
    for (const s of who) if (s.twirl <= 0) {
      s.twirl = TWIRL;
      if (heard) flakes.burst(over.set(home.x + s.at.x, home.y + .1, home.z + s.at.z), false, 7, FLAKES);
    }
  };
  const covers = (x, z) => Math.abs(x - spot.x) <= WIDE / 2 && Math.abs(z - spot.z) <= DEEP / 2;
  // Is one of them about to skate into the explorer?
  const meets = guest => skaters.some(s => {
    const soon = eight(s.t + .25 * way), gap = p => Math.hypot(p.x - guest.x, p.z - guest.z);
    return gap(soon) < 1.1 && gap(soon) < gap(s.at);
  });
  return {
    group, spot, skaters, twirl,
    covers,
    update(dt, night = 0) {
      group.visible = place.season === 'winter';
      if (!group.visible) return;
      shine.visible = night > .02;
      shine.material.opacity = .28 * night;
      flakes.update(dt);
      if (reducedMotion()) return;
      const who = place.playerAt?.(), guest = who && { x: who.x - spot.x, z: who.z - spot.z };
      if (guest && !place.ride && Math.hypot(guest.x, guest.z) > 20) return; // out of sight
      turned -= dt;
      let wait = !!guest && Math.abs(guest.x) < 4 && Math.abs(guest.z) < 4 && meets(guest);
      if (wait && turned <= 0) {
        way = -way;
        wait = meets(guest);
        if (wait) way = -way; // no way out on either side: they wait
        else turned = .8;
      }
      // Now and then one of them twirls for the fun of it.
      if ((fun -= dt) < 0) { fun = 7 + (turns * 5) % 6; twirl([skaters[turns++ % 2]], false); }
      for (const s of skaters) s.twirl = Math.max(0, s.twirl - dt);
      // Both slow down for a twirl, so that they stay a quarter apart.
      const slow = wait ? 0 : skaters.some(s => s.twirl > 0) ? .3 : 1;
      for (const s of skaters) {
        s.t += dt * Math.PI * 2 / ROUND * slow * way;
        stand(s, dt);
        s.mark ??= s.at;
        if (paper && Math.hypot(s.at.x - s.mark.x, s.at.z - s.mark.z) > .09) { paper.groove(s.mark, s.at); s.mark = s.at; }
      }
      if (paper && (frost += dt) > .25) { frost = 0; paper.frost(); }
    },
    // The explorer lands on (x, z), and comes from `was`.
    step(x, z, was) {
      const at = { x: x - spot.x, z: z - spot.z }, close = Math.hypot(at.x, at.z) < 3.7;
      if (!group.visible) return;
      if (covers(x, z)) {
        if (paper && was && Math.hypot(was.x - x, was.z - z) < 1.5) paper.groove({ x: was.x - spot.x, z: was.z - spot.z }, at);
        audio.sfx('swoosh', { gain: .25, pitch: 1.5 });
      }
      if (close && !near && place.mayBoard?.()) twirl();
      near = close;
    },
    // A finger on one of the skaters. The ice itself is ground to walk on.
    touch({ world }, x, y) {
      const s = group.visible && skaters.find(({ mesh }) => touches(world, mesh, .9, x, y, 18));
      if (!s) return false;
      twirl([s]);
      return true;
    },
  };
}
