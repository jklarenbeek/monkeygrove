// Place: an ASCII-template diorama — instanced tile floor, shader water, themed
// decoration, landmark + islets, and the pickable/reactor/entity plumbing every
// scene shares. The base class behind chambers (chamberflow), the hub (HubPlace),
// and the business/cutscene/stage scenes; buildFrom(rows) turns a template into a
// live board. Marker vocabulary and template data live in templates.js/layout.js.
import * as THREE from 'three';
import { TILE, STEP_H, PALETTE, WORLD_THEME, FLOOR_CHARS } from '../config.js';
import { makeProp } from '../entities.js';
import { PROPS } from '../models.js';
import { buildScatter, decorateSpot } from '../scatter.js';
import { Rng } from '../rng.js';
import { GFX, ambientMotionScale } from '../gfx.js';
import { reducedMotion } from '../a11y.js';
import { makeContactShadow } from '../blobshadow.js';
import { createWaterSurface } from '../water.js';
import { groundAttributes, groundMaterial, kindsOf, plainGround } from '../ground.js';
import { beyond, noise } from './land.js';
import { plantWoods } from './woods.js';
import { plantMeadow } from './meadow.js';
import { Nearby } from '../nearby.js';
import { Settle } from '../settle.js';
import { Crowd } from '../crowd.js';
import { programsReady } from '../programs.js';
import { parseLayout } from './layout.js';

// Hero props that may gently sway (CPU path A). Rocks/coconuts/lanterns/shells stay
// rock-still; only foliage breathes.
const SWAYABLE = new Set(['palm', 'palmSmall', 'flowerPink', 'flowerYellow', 'flowerBlue', 'bush', 'sprout']);

const _shadeA = new THREE.Color(), _shadeB = new THREE.Color(), SHADE = { shade: true };
// The ground has thousands of tiles in a handful of paints. Each paint is mixed only once.
const paints = new Map();
const mixed = (color, hex) => {
  if (!paints.has(hex)) paints.set(hex, new THREE.Color(hex));
  return color.copy(paints.get(hex));
};

export class Place {
  constructor(world, theme = 'hub') {
    this.world = world;
    this.theme = theme;
    this.group = new THREE.Group();
    this.entities = [];          // anything with update(dt)
    this._reactors = [];         // anything with react(type, payload) — the world-reactivity event bus
    this.size = { w: 0, d: 0 };
    this.cells = [];
    this.markers = {};
    world.scene.add(this.group);
    // Answer stones, labels and flags leave before the place does. What they hold in
    // memory is given back together with the rest.
    this.gone = new Set();
    this.group.addEventListener('childadded', ({ child }) => this.gone.delete(child));
    this.group.addEventListener('childremoved', ({ child }) => this.gone.add(child));
  }

  worldPos(x, z, lift = 0) {
    const c = this.cellAt(x, z);
    const h = c ? c.h : 0;
    return new THREE.Vector3(
      (x - this.size.w / 2 + 0.5) * TILE,
      h * STEP_H + lift,
      (z - this.size.d / 2 + 0.5) * TILE,
    );
  }

  cellAt(x, z) {
    if (x < 0 || z < 0 || z >= this.size.d || x >= this.size.w) return null;
    return this.cells[z]?.[x] || null;
  }

  canWalk(from, to) {
    if (!from || !to) return false;
    return Math.abs(to.h - from.h) <= 1 && to.walk !== false;
  }

  center() {
    return new THREE.Vector3(0, 0, 0);
  }

  buildFrom(rows, opts) {
    const steps = this.raise(rows, opts);
    while (!steps.next().done);
    return this;
  }

  // The same in steps, for whoever wants to answer a child in between (attract.js).
  * raise(rows, opts = {}) {
    const { w, d, cells, markers } = parseLayout(rows);
    this.size = { w, d };
    this.cells = cells;
    this.markers = markers;
    // The country around a lesson is there to look at. No path, no pet and no stone ends up in it.
    if (opts.board) cells.forEach((row, z) => row.forEach((c, x) => {
      if (c && beyond(opts.board, x, z)) { c.scenery = true; c.walk = false; }
    }));
    if (this.lawns) {
      this.addEntity(this.nearby = new Nearby(this.world));
      this.addEntity(this.settle = new Settle(this.group));
      this.crowd = this.world.crowd = new Crowd(this.group);
    }
    this._buildFloor(opts);
    yield;
    this._buildWater();
    yield;
    this._decorate(opts);
    this._scatter(opts);
    this.woods = plantWoods(this, opts);
    this.meadow = plantMeadow(this);
    this._charm();
  }

  _floorColors(cell, x, z, opts) {
    const theme = WORLD_THEME[this.theme] || WORLD_THEME.hub;
    // The painted ground brings its own texture. Its two shades sit closer together,
    // still far enough apart to count tiles.
    if ((GFX.toneMap || this.lawns || this.yard) && !opts?.shade) {
      const near = mixed(_shadeA, this._floorColors(cell, x, z, SHADE));
      const far = mixed(_shadeB, this._floorColors(cell, x + 1, z, SHADE));
      // The lawns of the island are for walking, not for counting: softer tiles, with
      // lighter and darker patches as in a real meadow.
      if (this.lawns) {
        near.lerp(far, .4);
        return (cell.alt ? near : this._meadowColor(near, cell, x, z)).getHex();
      }
      return near.lerp(far, this.yard ? .43 : .24).getHex();
    }
    const checker = (x + z) % 2 === 0;
    let base;
    // Wild land has no checker: only the ground of the lessons is meant for counting.
    if (cell.wild || cell.scenery) return this._wildColor(cell, theme, x, z);
    if (cell.ch === 'o') base = checker ? PALETTE.soil : PALETTE.soilDark;
    else if (theme.floor === 'sand') base = checker ? PALETTE.sand : PALETTE.sandDark;
    else if (theme.floor === 'soil') base = checker ? PALETTE.soil : PALETTE.soilDark;
    else base = this.turf?.[checker ? 0 : 1] ?? (checker ? PALETTE.grass : PALETTE.grassDark);
    // Terraces on the island are green, and white in winter.
    if (cell.h > 0 && !this.lawns) base = checker ? PALETTE.stone : PALETTE.sandDark;
    if (cell.alt) base = PALETTE.sandDark;
    return base;
  }

  _meadowColor(color, cell, x, z) {
    const patch = noise(x, z, 4.6, 21) - .5;
    if (this.season === 'autumn') color.lerp(mixed(_shadeB, 0xe59a3a), Math.max(0, patch) * 1.1); // fallen leaves
    else if (this.season !== 'winter') color.lerp(mixed(_shadeB, patch > 0 ? 0xd3e676 : 0x4faa62), Math.abs(patch) * .75);
    const snow = !GFX.toneMap && this.season === 'winter' ? .24 : 0; // Low has no shimmer of its own on the snow
    return color.lerp(mixed(_shadeB, 0xffffff), snow + .06 * cell.h);
  }

  // The country around a lesson follows the season. The board stays as it is: there the
  // tiles are for counting, and a verb may have painted some of them. A yard has no board.
  dress(season, turf) {
    if (this.indoors || !this.floor?.instanceColor) return;
    this.season = season;
    this.around = season === 'summer' ? null : turf; // read by _wildColor only
    if (this.yard) this.turf = this.around;
    const color = new THREE.Color();
    for (const { x, z, c } of this.floorList) {
      if (!c.wild && !c.scenery && !this.yard) continue;
      this.floor.setColorAt(c.instanceId, color.setHex(this._floorColors(c, x, z, {})));
    }
    this.floor.instanceColor.needsUpdate = true;
    this.relight?.(); // lamps.js, on Low
  }

  _wildColor(cell, theme, x, z) {
    if (cell.wild?.crop) return PALETTE.soil;
    const sand = cell.alt || this.theme === 'tide';
    const [light, dark] = sand ? [PALETTE.sand, PALETTE.sandDark] : this.around || this.turf || [PALETTE.grass, PALETTE.grassDark];
    // Higher ground catches more light.
    return mixed(_shadeA, dark).lerp(mixed(_shadeB, light), .18 + .26 * cell.h + .12 * ((x * 7 + z * 13) % 5) / 4).getHex();
  }

  _buildFloor(opts) {
    const { w, d } = this.size;
    const list = [];
    for (let z = 0; z < d; z++) {
      for (let x = 0; x < w; x++) {
        const c = this.cells[z][x];
        if (!c || c.ch === 'V' || c.ch === 'X') continue; // planks and hex land supply their own floor
        list.push({ x, z, c });
      }
    }
    const geo = new THREE.BoxGeometry(1, 1, 1); // per-place, disposed with it
    const mat = GFX.toneMap ? groundMaterial() : plainGround();
    mat._owned = true;
    (GFX.toneMap ? groundAttributes : kindsOf)(list, this, geo, { sand: WORLD_THEME[this.theme]?.floor === 'sand', dunes: this.theme === 'tide' });
    const inst = new THREE.InstancedMesh(geo, mat, list.length);
    const m4 = new THREE.Matrix4();
    const color = new THREE.Color();
    list.forEach((it, i) => {
      const top = it.c.h * STEP_H;
      const depth = top + 0.55;
      m4.makeScale(TILE, depth, TILE);
      m4.setPosition(
        (it.x - w / 2 + 0.5) * TILE,
        top - depth / 2,
        (it.z - d / 2 + 0.5) * TILE,
      );
      inst.setMatrixAt(i, m4);
      color.setHex(this._floorColors(it.c, it.x, it.z, opts));
      inst.setColorAt(i, color);
      it.c.instanceId = i;
    });
    inst.receiveShadow = true;
    inst.castShadow = !this.indoors; // a step in the land throws its shade like all that stands on it
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    this.floor = inst;
    this.floorList = list;
    this.group.add(inst);
    this.world.pickables = [inst];
    inst.userData.place = this;
    inst.userData.gridList = list;

    // bridge planks
    for (const v of this.markers.V || []) {
      const plank = makeProp(PROPS.plank, 0.15, 'prop:plank');
      const p = this.worldPos(v.x, v.z);
      plank.position.set(p.x, -0.06, p.z);
      this.group.add(plank);
    }
    const bridgeList = (this.markers.V || []).concat(this.markers.X || []);
    if (bridgeList.length) {
      const pickGeo = new THREE.BoxGeometry(1, 1, 1);
      const pickMat = new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0, depthWrite: false,
      });
      pickGeo._owned = true;
      pickMat._owned = true;
      const pick = new THREE.InstancedMesh(pickGeo, pickMat, bridgeList.length);
      bridgeList.forEach((v, i) => {
        const p = this.worldPos(v.x, v.z);
        m4.makeScale(TILE, 0.16, TILE);
        m4.setPosition(p.x, 0.02, p.z);
        pick.setMatrixAt(i, m4);
      });
      pick.instanceMatrix.needsUpdate = true;
      pick.userData.place = this;
      pick.userData.gridList = bridgeList;
      this.bridgePick = pick;
      this.group.add(pick);
      this.world.pickables.push(pick);
    }
  }

  tintCell(x, z, hex) {
    const c = this.cellAt(x, z);
    if (!c || c.instanceId === undefined || !this.floor.instanceColor) return;
    const col = new THREE.Color(hex);
    this.floor.setColorAt(c.instanceId, col);
    this.floor.instanceColor.needsUpdate = true;
  }

  resetCellTint(x, z) {
    const c = this.cellAt(x, z);
    if (!c) return;
    this.tintCell(x, z, this._floorColors(c, x, z, {}));
  }

  // The sea follows the coast of the board, or of the land a scene lays around it.
  _buildWater(land = this) {
    // Water lives in water.js. 'flat' (low) is one painted picture that bobs;
    // 'animated' (med/high) adds waves, shimmer and moving foam.
    this.water = createWaterSurface(land, {
      // Reduced motion on a capable device keeps the painted sea and holds it still.
      size: land.size, quality: GFX.water === 'flat' && GFX.toneMap ? 'still' : GFX.water, theme: this.theme,
    });
    this.group.add(this.water.group);
  }

  _decorate(opts) {
    const rng = new Rng(opts.seed ?? 1234);
    this.swayProps = []; // capped hero-prop sway list (gentle foliage breathing)
    const themed = {
      hub: ['palm', 'flowerPink', 'flowerYellow', 'bush', 'palmSmall', 'flowerBlue'],
      tide: ['shell', 'rockA', 'palmSmall', 'flowerBlue', 'rockB'],
      garden: ['bush', 'flowerYellow', 'sprout', 'palmSmall', 'flowerPink'],
      stump: ['rockA', 'bush', 'coconut', 'rockB', 'lantern'],
      vines: ['flowerPink', 'flowerBlue', 'bush', 'lantern', 'flowerYellow'],
    }[this.theme] || ['bush'];
    for (const spot of this.markers.d || []) {
      const key = rng.pick(themed);
      const model = PROPS[key];
      if (!model) continue;
      const prop = makeProp(model, undefined, 'prop:' + key);
      const s = 0.06 + rng.float() * 0.015;
      prop.scale.setScalar(s);
      const p = this.worldPos(spot.x, spot.z);
      prop.position.copy(p);
      prop.rotation.y = rng.float() * Math.PI * 2;
      this.group.add(prop);
      // a small, capped set of foliage props sway (CPU); everything else stays still
      if (SWAYABLE.has(key) && this.swayProps.length < 8) {
        this.swayProps.push({ mesh: prop, phase: rng.float() * Math.PI * 2, amp: 0.05 + rng.float() * 0.05, freq: 0.6 + rng.float() * 0.5 });
      }
      const cell = this.cellAt(spot.x, spot.z);
      if (key === 'palm' || key === 'rockA' || key === 'rockB') cell.walk = false;
      else (this.loose ??= []).push(prop); // may make way for a toy
    }
    if (this.theme !== 'hub') this._landmark(rng);
  }

  // A toy stands on this lawn: no meadow grows through it and no bush of the decoration stands on it.
  mow(at, r) {
    this.nearby?.mow(at, r);
    this.loose = this.loose?.filter((prop) => {
      const free = Math.hypot(prop.position.x - at.x, prop.position.z - at.z) > r + .45;
      if (!free) prop.removeFromParent();
      return free;
    });
  }

  // Every walkable tile reachable from (any) start over the |dh|<=1 hop graph —
  // used to prove a landmark can block its cell without pinching off a path.
  _reachableWalk(blocked) {
    const { w, d } = this.size;
    let start = null;
    for (let z = 0; z < d && !start; z++) {
      for (let x = 0; x < w && !start; x++) {
        const c = this.cellAt(x, z);
        if (c && c.walk && !(blocked && x === blocked.x && z === blocked.z)) start = { x, z };
      }
    }
    const seen = new Set(start ? [start.x + ',' + start.z] : []);
    const q = start ? [start] : [];
    while (q.length) {
      const { x, z } = q.pop();
      const from = this.cellAt(x, z);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, nz = z + dz;
        if (blocked && nx === blocked.x && nz === blocked.z) continue;
        const to = this.cellAt(nx, nz);
        if (!to || !to.walk || seen.has(nx + ',' + nz)) continue;
        if (Math.abs(to.h - from.h) > 1) continue;
        seen.add(nx + ',' + nz);
        q.push({ x: nx, z: nz });
      }
    }
    return seen;
  }

  // One recognizable set piece per world — a postcard silhouette so two
  // chambers in different worlds can never be mistaken for each other:
  // Tide Pools a lighthouse, Banana Garden a mushroom ring, Sharing Stump a
  // grand old palm, Vine Heights a flowering arch. Placed on a shore-side
  // plain tile far from every task cell; the tile is blocked like a tree, and
  // only when blocking it provably cuts off nothing (same reachability rule
  // the coastline carver uses). Seeded rng → duel boards stay identical.
  _landmark(rng) {
    const build = {
      tide: (g) => g.add({ key: 'lighthouse', h: 1.7 }),
      garden: (g) => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + 0.4;
          g.add({ key: 'mushroom', s: 0.055 + rng.float() * 0.02, dx: Math.cos(a) * 0.34, dz: Math.sin(a) * 0.34 });
        }
        g.add({ key: 'sprout', s: 0.06 });
      },
      stump: (g) => {
        g.add({ key: 'palm', s: 0.095 });
        g.add({ key: 'coconut', s: 0.05, dx: 0.3, dz: 0.18 });
        g.add({ key: 'coconut', s: 0.05, dx: -0.26, dz: 0.3 });
      },
      vines: (g) => g.add({ key: 'vineArch', h: 1.5 }),
    }[this.theme];
    if (!build) return;
    const { w, d } = this.size;
    const m = this.markers;
    const keep = [];
    for (const ch of 'APMsmBVDopc') keep.push(...(m[ch] || []));
    const spots = [];
    for (let z = 1; z < d - 1; z++) {
      for (let x = 1; x < w - 1; x++) {
        const c = this.cellAt(x, z);
        if (!c || !c.walk || c.h !== 0 || !FLOOR_CHARS.has(c.ch)) continue;
        if (!keep.every((q) => Math.abs(q.x - x) + Math.abs(q.z - z) >= 3)) continue;
        let coast = false;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          if (!this.cellAt(x + dx, z + dz)) coast = true;
        }
        if (coast) spots.push({ x, z });
      }
    }
    for (const spot of rng.shuffle(spots)) {
      const before = this._reachableWalk();
      const after = this._reachableWalk(spot);
      if (after.size < before.size - 1) continue; // would pinch a path — next spot
      const p = this.worldPos(spot.x, spot.z);
      const group = {
        add: ({ key, h, s, dx = 0, dz = 0 }) => {
          const prop = makeProp(PROPS[key], h, 'prop:' + key);
          if (s) prop.scale.setScalar(s);
          prop.position.set(p.x + dx, p.y, p.z + dz);
          prop.rotation.y = rng.float() * Math.PI * 2;
          this.group.add(prop);
        },
      };
      build(group);
      this.cellAt(spot.x, spot.z).walk = false;
      this.addGroundShadow(spot.x, spot.z, { radius: 0.42, opacity: 0.22 });
      return;
    }
  }

  // Gentle "breathing" tilt for the capped hero-prop set. Scaled by GFX.ambientScale;
  // fully still under reduced-motion or low tier (props rest at neutral). Blocking is
  // on the cell, not the mesh, so a swaying prop never drifts off a readable tile.
  _updateSway(dtMs) {
    const props = this.swayProps;
    if (!props || !props.length) return;
    const k = ambientMotionScale(GFX, reducedMotion());
    if (!k) {
      if (this._swaying) { for (const s of props) s.mesh.rotation.z = 0; this._swaying = false; }
      return;
    }
    this._swaying = true;
    this._swayT = (this._swayT || 0) + dtMs / 1000;
    for (const s of props) s.mesh.rotation.z = Math.sin(this._swayT * s.freq + s.phase) * s.amp * k;
  }

  // Drop a soft contact shadow on the floor under cell (x,z) — for static fixtures,
  // NPCs, and build clusters. On at every tier (GFX.contactShadows); shared
  // singletons (blobshadow.js) so dispose() needs no special handling.
  addGroundShadow(x, z, { radius = 0.4, opacity = 0.28, yOffset = 0.02 } = {}) {
    if (!GFX.contactShadows) return null;
    const blob = makeContactShadow({ radius, opacity, yOffset });
    const p = this.worldPos(x, z);
    blob.position.set(p.x, p.y + yOffset, p.z);
    this.group.add(blob);
    return blob;
  }

  // Lamplight, footprints and life at sea arrive when the scene already stands.
  // Low loads the light of the lamps and the plain boats, on the island only, and the lamps for a yard. A failed download
  // leaves a complete island behind.
  _charm() {
    if ((!GFX.toneMap && !this.lawns && !this.yard) || typeof window === 'undefined') return;
    const ready = (attach) => {
      if (this.rising) this.rising.then(() => ready(attach)); // the title builds in steps (hub.js)
      else if (!this.disposed) this._welcome(attach);
    };
    (GFX.toneMap ? import('../charm.js').then(m => ready(m.attachCharm)) : Promise.all([import('../lamps.js'), import('../boats.js')])
      .then(([lamps, sea]) => ready(place => sea.plainSea(place, lamps.attachLamps(place))))).catch(() => {});
  }

  // The newcomers wait outside until the chip can draw them, so that the picture never waits for them.
  _welcome(attach) {
    const here = new Set(this.group.children), charm = attach(this);
    let arriving = new THREE.Group();
    for (const thing of [...this.group.children]) if (!here.has(thing)) arriving.add(thing);
    // Whoever takes the place away lets them in first, to be freed with the rest.
    this.enter = () => {
      if (!arriving) return;
      for (const thing of [...arriving.children]) this.group.add(thing);
      arriving = null;
      if (!this.disposed) this.charm = this.addReactor(charm);
    };
    const wait = this.world.renderer?.compile && programsReady(this.world, arriving);
    if (wait) wait.then(this.enter); else this.enter();
  }

  // Cosmetic micro-prop carpet — see scatter.js. Skipped at low tier so the
  // floor is identical to before; never mutates cell.walk (pathing-safe).
  _scatter(opts = {}) { if (!this.indoors) buildScatter(this, opts); }

  // Dress a build plot/spot into a small inhabited "place" (non-blocking).
  decorateSpot(spot, opts) { decorateSpot(this, spot, opts); }

  addEntity(e) { this.entities.push(e); return e; }

  // Perception-first tap targets. A child taps the THING they see — the altar,
  // a stone's floating number, a friend, a building — not the floor tile the
  // iso-projected ray would reach behind it. Registering an object here makes
  // its 3D body raycastable (nearest hit wins, so it beats the floor behind it)
  // and lets picking resolve the tap to the cell the object stands on.
  // `cell` is {x, z}, or a function returning it for wanderers (Mimi, NPCs).
  // opts.magnet: screen-px radius of the "they meant this" snap for taps that
  // land NEAR the object (0 opts out — e.g. secondary meshes of one target).
  // opts.anchorY: world-units lift for the magnet anchor (≈ the visual middle).
  registerPickable(obj, cell, opts = {}) {
    if (!obj) return obj;
    obj.userData.pickCell = typeof cell === 'function' ? cell : { x: cell.x, z: cell.z };
    obj.userData.pickMagnet = opts.magnet ?? 26;
    obj.userData.pickAnchorY = opts.anchorY ?? 0.35;
    this.world.pickables.push(obj);
    return obj;
  }

  unregisterPickable(obj) {
    if (!obj) return;
    const i = this.world.pickables.indexOf(obj);
    if (i >= 0) this.world.pickables.splice(i, 1);
  }

  // Move a registration from a swapped-out mesh to its replacement (label
  // sprites are rebuilt on language change and count updates).
  transferPickable(from, to) {
    if (!from?.userData?.pickCell || !to) return;
    to.userData.pickCell = from.userData.pickCell;
    to.userData.pickMagnet = from.userData.pickMagnet;
    to.userData.pickAnchorY = from.userData.pickAnchorY;
    this.unregisterPickable(from);
    this.world.pickables.push(to);
  }

  // Visual-event bus. Reactors opt in via react(type, payload); those that also
  // need per-frame work expose update() and get ticked in the entities loop. The bus
  // never touches game state, RNG, scoring, or pathing — purely cosmetic broadcast.
  addReactor(r) { this._reactors.push(r); if (r.update) this.addEntity(r); return r; }

  visualEvent(type, payload = {}) {
    this.water?.react?.(type, payload);
    for (const r of this._reactors) r.react?.(type, payload); // unknown types are no-ops
  }

  update(dtMs) {
    for (const e of this.entities) e.update?.(dtMs);
    if (this.water) this.water.update(dtMs);
    this._updateSway(dtMs);
  }

  dispose() {
    this.disposed = true;
    this.enter?.();
    this.settle?.dispose();
    if (this.world.crowd === this.crowd) this.world.crowd = null;
    this.water?.dispose?.(); // free any in-flight water-life spawns before the sweep
    this.world.scene.remove(this.group);
    const free = (o) => {
      if (o.isInstancedMesh) o.dispose(); // frees instanceMatrix/instanceColor GL buffers
      if (o.geometry && !o.geometry._cached) o.geometry.dispose?.();
      if (o.material?._owned) { if (!o.material.map?._cached) o.material.map?.dispose?.(); o.material.dispose?.(); }
    };
    this.group.traverse(free);
    // Whoever moved on to another parent still has work to do.
    for (const thing of this.gone) if (!thing.parent) thing.traverse(free);
    this.gone.clear();
    this.world.pickables = [];
  }
}
