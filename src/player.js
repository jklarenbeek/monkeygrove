// Grid-hop player controller + pet follower. Hops between cells with
// squash & stretch; supports BFS tap-to-walk; can carry a stone mesh.
import { STEP_H, HOP_MS, HOP_ARC } from './config.js';
import { tween, ease, squash, squashPulse, wobble } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { GFX } from './gfx.js';
import { makeContactShadow } from './blobshadow.js';
import { joystickRepeatMs } from './input.js';

const FEET = 0.32; // half as wide as the shadow of the explorer
const NO_SQUASH = { sy: 1, sxz: 1 };

export function moveIntentHopTuning(strength = 0) {
  const s = Math.max(0, Math.min(1, strength || 0));
  return {
    ms: Math.max(145, Math.round(HOP_MS - s * 34)),
    arc: HOP_ARC * (1 + s * 0.12),
  };
}

// A ground-pinned contact shadow that tracks a hopping character on the X/Z plane
// but never inherits its hop arc or squash (it stays flat on the floor). Lives as a
// sibling in the place group, not a child of the bouncing mesh. Shared singleton
// geometry/material → nothing per-character to dispose (see blobshadow.js).
function ensureShadow(self, place, radius) {
  if (!GFX.contactShadows) return;
  if (!self.shadow) self.shadow = makeContactShadow({ radius: self.ringed ? .52 : radius, moves: true, ring: self.ringed });
  place.group.add(self.shadow); // reparents from any previous place
}

function trackShadow(self) {
  const s = self.shadow;
  if (!s || !self.place) return;
  const floorY = (self.place.cellAt(self.x, self.z)?.h ?? 0) * STEP_H;
  s.position.set(self.mesh.position.x, floorY + 0.02, self.mesh.position.z);
}

export class Player {
  constructor(mesh) {
    this.mesh = mesh;               // THREE.Group/Mesh, origin at feet
    this.x = 0; this.z = 0;
    this.place = null;
    this.hopping = false;
    this.queue = [];                // pending steps [{dx,dz}] or path cells [{x,z}]
    this.carrying = null;           // carried mesh (attached above head)
    this.carryData = null;          // game payload (e.g. stone choice)
    this.facing = 0;
    this.idleT = Math.random() * 10;
    this.locked = false;            // input lock (cutscenes/verbs)
    this.onArrive = null;           // (x, z) => void
    this.onBump = null;             // (x, z) => void — stepped into a blocked cell
    this.sfx = true;                // attract-mode demo walks silently
    this.headH = 1.0;               // world height of head top (set by main)
    this.baseScale = mesh.scale.x || 1;
    this.moveIntent = null;         // held joystick/grid direction
    this.ringed = false;            // see ring()
  }

  setPlace(place, x, z) {
    this.trick?.(); // ends one that was still going on
    this.place = place;
    this.x = x; this.z = z;
    this.queue.length = 0;
    this.hopping = false;
    this.landing = null;
    const p = place.worldPos(x, z);
    this.mesh.position.copy(p);
    place.group.add(this.mesh);
    ensureShadow(this, place, FEET);
    trackShadow(this);
  }

  // A golden ring on the ground, or only the shadow. One room can hold both kinds of sum.
  ring(on) {
    if (on === this.ringed) return;
    this.ringed = on;
    this.shadow?.removeFromParent();
    this.shadow = null;
    if (!this.place) return;
    ensureShadow(this, this.place, FEET);
    trackShadow(this);
  }

  get cell() { return this.place?.cellAt(this.x, this.z); }

  face(dx, dz) {
    if (dx === 0 && dz === 0) return;
    this.facing = Math.atan2(dx, dz);
  }

  tryStep(dx, dz) {
    if (this.locked) return false;
    if (this.hopping) {
      if (this.queue.length < 2) this.queue.push({ dx, dz });
      return true;
    }
    return this._step(dx, dz);
  }

  setMoveIntent(dx, dz, strength = 1) {
    if (this.locked || (!dx && !dz) || strength <= 0) {
      this.clearMoveIntent();
      return false;
    }
    const key = `${dx},${dz}`;
    const changed = this.moveIntent?.key !== key;
    if (changed) this.queue.length = 0;
    this.moveIntent = {
      key, dx, dz,
      strength: Math.max(0, Math.min(1, strength)),
      waitMs: changed ? 0 : (this.moveIntent?.waitMs ?? 0),
    };
    if (changed || this.moveIntent.waitMs <= 0) this._heldStep();
    return true;
  }

  clearMoveIntent() {
    this.moveIntent = null;
  }

  updateMoveIntent(dtMs) {
    const intent = this.moveIntent;
    if (!intent || this.locked) return;
    intent.waitMs -= dtMs;
    if (intent.waitMs <= 0) this._heldStep();
  }

  _heldStep() {
    const intent = this.moveIntent;
    // A thumb is a live direction. Wait for this landing before sampling
    // it again, so a change or release cannot leave a future hop queued.
    if (!intent || this.hopping) return;
    this.tryStep(intent.dx, intent.dz);
    intent.waitMs = joystickRepeatMs(intent.strength);
  }

  _step(dx, dz) {
    const nx = this.x + dx, nz = this.z + dz;
    const from = this.place.cellAt(this.x, this.z);
    const to = this.place.cellAt(nx, nz);
    this.face(dx, dz);
    if (!to || !to.walk || !this.place.canWalk(from, to)) {
      // bump animation
      this.hopping = true;
      const m = this.mesh;
      const sx = m.position.x, sz = m.position.z;
      if (this.sfx) audio.sfx('boop', { gain: 0.32 });
      tween({
        ms: 140, ease: ease.outQuad,
        onUpdate: (v, k) => {
          const off = Math.sin(k * Math.PI) * 0.22;
          m.position.x = sx + dx * off; m.position.z = sz + dz * off;
        },
        onDone: () => { this.hopping = false; this._next(); },
      });
      this.onBump?.(nx, nz);
      return false;
    }
    this.hopping = true;
    const m = this.mesh;
    const start = m.position.clone();
    const end = this.place.worldPos(nx, nz);
    this.landing = { x: nx, z: nz };
    const hop = moveIntentHopTuning(this.moveIntent?.strength || 0);
    if (this.sfx) {
      const sand = to.alt || ['tide', 'stump'].includes(this.place.theme);
      const snow = this.place.season === 'winter' && (this.place.lawns || this.place.yard || to.wild); // a lesson is swept
      audio.variation(to.ch === 'V' ? 'timber' : sand ? 'sand' : snow ? 'snow' : 'turf');
    }
    tween({
      ms: hop.ms, ease: ease.linear,
      onUpdate: (v, k) => {
        m.position.x = start.x + (end.x - start.x) * k;
        m.position.z = start.z + (end.z - start.z) * k;
        m.position.y = start.y + (end.y - start.y) * k + Math.sin(k * Math.PI) * hop.arc;
        const s = reducedMotion() ? NO_SQUASH : squash(k);
        m.scale.set(this.baseScale * s.sxz, this.baseScale * s.sy, this.baseScale * s.sxz);
        m.rotation.y += (this.facing - m.rotation.y) * 0.35;
      },
      onDone: () => {
        m.position.copy(end);
        m.scale.setScalar(this.baseScale);
        this.x = nx; this.z = nz;
        this.landing = null;
        this.hopping = false;
        this.onArrive?.(nx, nz);
        this._next();
      },
    });
    return true;
  }

  _next() {
    if (this.locked) { this.queue.length = 0; return; }
    const n = this.queue.shift();
    if (!n) return;
    if (n.dx !== undefined) this._step(n.dx, n.dz);
    else {
      const dx = Math.sign(n.x - this.x), dz = Math.sign(n.z - this.z);
      if (dx || dz) this._step(dx, dz);
    }
  }

  _findPathTo(tx, tz) {
    if (this.locked || !this.place) return false;
    const { w, d } = this.place.size;
    const inb = (x, z) => x >= 0 && z >= 0 && x < w && z < d;
    const idx = (x, z) => z * w + x;
    const prev = new Int32Array(w * d).fill(-2);
    // In the air the way starts where the monkey comes down. From the tile it just left, quick
    // taps on a slow tablet could turn it back and forth for ever.
    const start = this.landing || this;
    const q = [[start.x, start.z]];
    prev[idx(start.x, start.z)] = -1;
    let found = false;
    while (q.length && !found) {
      const [cx, cz] = q.shift();
      const fromCell = this.place.cellAt(cx, cz);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cx + dx, nz = cz + dz;
        if (!inb(nx, nz) || prev[idx(nx, nz)] !== -2) continue;
        const c = this.place.cellAt(nx, nz);
        if (!c || !c.walk || !this.place.canWalk(fromCell, c)) { prev[idx(nx, nz)] = -3; continue; }
        prev[idx(nx, nz)] = idx(cx, cz);
        if (nx === tx && nz === tz) { found = true; break; }
        q.push([nx, nz]);
      }
    }
    if (!found) return false;
    const path = [];
    let cur = idx(tx, tz);
    while (cur !== -1 && prev[cur] !== -1) {
      path.unshift({ x: cur % w, z: Math.floor(cur / w) });
      cur = prev[cur];
    }
    return path;
  }

  previewPathTo(tx, tz) {
    return this._findPathTo(tx, tz);
  }

  reachableCells(maxSteps = 4) {
    if (!this.place || this.locked) return [];
    const { w, d } = this.place.size;
    const inb = (x, z) => x >= 0 && z >= 0 && x < w && z < d;
    const seen = new Set([`${this.x},${this.z}`]);
    const q = [{ x: this.x, z: this.z, dist: 0 }];
    const out = [];
    while (q.length) {
      const cur = q.shift();
      if (cur.dist >= maxSteps) continue;
      const from = this.place.cellAt(cur.x, cur.z);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx, nz = cur.z + dz;
        const key = `${nx},${nz}`;
        if (!inb(nx, nz) || seen.has(key)) continue;
        seen.add(key);
        const c = this.place.cellAt(nx, nz);
        if (!c || !c.walk || !this.place.canWalk(from, c)) continue;
        const next = { x: nx, z: nz, dist: cur.dist + 1 };
        out.push({ x: nx, z: nz });
        q.push(next);
      }
    }
    return out;
  }

  // BFS path to target cell; walks as far as reachable.
  pathTo(tx, tz) {
    if (!this.locked && this.landing?.x === tx && this.landing.z === tz) { this.queue = []; return true; }
    const path = this._findPathTo(tx, tz);
    if (!path) return false;
    this.queue = path.map((p) => ({ x: p.x, z: p.z }));
    if (!this.hopping) this._next();
    return true;
  }

  stop() { this.queue.length = 0; this.clearMoveIntent(); }

  carry(mesh, data) {
    this.carrying = mesh;
    this.carryData = data;
    this.mesh.add(mesh);
    mesh.position.set(0, this.headH + 0.18, 0);
    mesh.rotation.set(0, 0, 0);
    // bob handled in update
  }

  dropCarry() {
    const m = this.carrying;
    if (m) this.mesh.remove(m);
    this.carrying = null;
    const d = this.carryData;
    this.carryData = null;
    return { mesh: m, data: d };
  }

  update(dtMs) {
    this.idleT += dtMs / 1000;
    const m = this.mesh;
    if (!this.hopping) {
      // gentle idle breathing
      const b = 1 + Math.sin(this.idleT * 3.1) * 0.015;
      m.scale.set(this.baseScale, this.baseScale * b, this.baseScale);
      m.rotation.y += (this.facing - m.rotation.y) * Math.min(1, dtMs / 90);
    }
    trackShadow(this); // flat on the ground, never riding the hop arc
    if (this.carrying) {
      this.carrying.position.y = this.headH + 0.18 + Math.sin(this.idleT * 4) * 0.035;
      this.carrying.rotation.y += dtMs * 0.001;
    }
  }
}

// A pet hops along the player's breadcrumb trail, two steps behind. Each pet carries
// a cosmetic `anim` profile so idle pacing and the celebration read as that
// creature's personality — no two pets move identically.
const DEFAULT_ANIM = { bounce: 1.0, idleSpeed: 1.0, celebrate: 'happy-spin', scaleSquash: 0.05 };

export class PetFollower {
  constructor(mesh, anim = null) {
    this.mesh = mesh;
    this.anim = anim || DEFAULT_ANIM;
    this.trail = [];
    this.x = 0; this.z = 0;
    this.hopping = false;
    this.place = null;
    this.idleT = Math.random() * 10;
    this.baseScale = mesh.scale.x || 1;
    this.celebrating = false;
  }

  setPlace(place, x, z) {
    this.place = place;
    this.x = x; this.z = z;
    this.trail.length = 0;
    this.mesh.position.copy(place.worldPos(x, z));
    place.group.add(this.mesh);
    ensureShadow(this, place, 0.22);
    trackShadow(this);
  }

  notePlayerAt(x, z) {
    const last = this.trail[this.trail.length - 1];
    if (last && last.x === x && last.z === z) return;
    this.trail.push({ x, z });
    if (this.trail.length > 6) this.trail.shift();
  }

  // Per-pet celebration dispatched on the creature's profile. Transform-only
  // (scale + yaw + tilt) so it never desyncs the floor position; calmer under reduced
  // motion; dragon's sparkle-puff requests a tiny cosmetic burst via place.fx.
  celebrate() {
    if (this.celebrating) return;
    this.celebrating = true;
    const m = this.mesh;
    const base = this.baseScale;
    const type = this.anim.celebrate;
    if (reducedMotion()) {
      tween({
        ms: 360,
        onUpdate: (v, k) => { const p = squashPulse(k, 0.08); m.scale.set(base * p.sxz, base * p.sy, base * p.sxz); },
        onDone: () => { m.scale.setScalar(base); this.celebrating = false; },
      });
      return;
    }
    const ry0 = m.rotation.y;
    tween({
      ms: 720, ease: ease.outQuad,
      onUpdate: (v, k) => {
        let sy = 1, sxz = 1, rz = 0, ry = ry0;
        if (type === 'double-hop' || type === 'cheer-hop') { const p = squashPulse((k * 2) % 1, 0.24); sy = p.sy; sxz = p.sxz; }
        else if (type === 'happy-spin' || type === 'head-swivel') { ry = ry0 + k * Math.PI * 2; }
        else if (type === 'stretch' || type === 'shell-bob') { const p = squashPulse(k, 0.28); sy = p.sy; sxz = p.sxz; }
        else { rz = wobble(k, 0.35, 5); } // wing-flap / wiggle / tail-wiggle / sparkle-puff
        m.scale.set(base * sxz, base * sy, base * sxz);
        m.rotation.set(0, ry, rz);
      },
      onDone: () => { m.rotation.set(0, ry0, 0); m.scale.setScalar(base); this.celebrating = false; },
    });
    if (type === 'sparkle-puff' && this.place?.fx) {
      const c = m.position.clone(); c.y += 0.4;
      this.place.fx.emit(c, 10, { colors: [0xfff3b8, 0x6ce1ca], speed: 1.2, up: 1.6, life: 700, spread: 0.3 });
    }
  }

  update(dtMs) {
    this.idleT += dtMs / 1000;
    const m = this.mesh;
    if (this.celebrating) return; // the celebrate tween owns the transform briefly
    if (!this.hopping && this.trail.length > 2 && this.place) {
      const next = this.trail.shift();
      const dx = next.x - this.x, dz = next.z - this.z;
      if (dx || dz) {
        this.hopping = true;
        const start = m.position.clone();
        const end = this.place.worldPos(next.x, next.z);
        const face = Math.atan2(dx, dz);
        tween({
          ms: HOP_MS * 1.05, ease: ease.linear,
          onUpdate: (v, k) => {
            m.position.lerpVectors(start, end, k);
            m.position.y = start.y + (end.y - start.y) * k + Math.sin(k * Math.PI) * HOP_ARC * 0.7;
            m.rotation.y += (face - m.rotation.y) * 0.3;
            const s = reducedMotion() ? NO_SQUASH : squash(k);
            m.scale.set(this.baseScale * s.sxz, this.baseScale * s.sy, this.baseScale * s.sxz);
          },
          onDone: () => {
            m.position.copy(end);
            m.scale.setScalar(this.baseScale);
            this.x = next.x; this.z = next.z;
            this.hopping = false;
          },
        });
      }
    } else if (!this.hopping) {
      const a = this.anim;
      m.scale.set(this.baseScale, this.baseScale * (1 + Math.sin(this.idleT * 4.2 * a.idleSpeed) * a.scaleSquash), this.baseScale);
    }
    trackShadow(this); // flat on the ground, never riding the hop arc
  }
}
