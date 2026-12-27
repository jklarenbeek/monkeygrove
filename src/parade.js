// A parade. An animal of the island that a child touches hops along behind the explorer, the next one
// behind it, and so on. When the explorer stands still for a while, they go their own way again. On
// every tier. Nothing is counted, paid or saved, and with calm motion nobody joins.
import { FLOOR_CHARS } from './config.js';

const FIRST = 3; // the explorer, a free tile and their own pet go in front
const LONG = 14, FAR = 9, STANDS = 14000;

export class Parade {
  constructor(place) {
    this.place = place;
    this.line = [];
    this.trail = []; // the last tiles of the explorer, the newest first, each only once
    this.still = 0;
  }

  join(one) {
    if (!this.line.includes(one)) this.line.push(one);
    this.still = 0;
  }

  leave(one) {
    const i = this.line.indexOf(one);
    if (i >= 0) this.line.splice(i, 1);
  }

  react(type, { x, z } = {}) {
    if (type !== 'player-hop') return;
    const { trail } = this, [last] = trail;
    this.still = 0;
    // Down the slide they follow with one leap, but not across the sea.
    if (last && Math.hypot(last.x - x, last.z - z) > FAR) this.line.length = trail.length = 0;
    const known = trail.findIndex(c => c.x === x && c.z === z);
    if (known >= 0) trail.splice(known, 1);
    trail.unshift({ x, z });
    if (trail.length > LONG) trail.length = LONG;
  }

  // The tile where this one hops to now: { x, z, late }, or null when it is in its place.
  next(one) {
    const { trail } = this, want = FIRST + this.line.indexOf(one);
    if (want < FIRST || want >= trail.length) return null;
    const { x, z } = one.cell, here = trail.findIndex(c => c.x === x && c.z === z);
    if (here < 0) {
      if (Math.hypot(trail[want].x - x, trail[want].z - z) > FAR) { this.leave(one); return null; }
      return { ...trail[want], late: 0 };
    }
    return here === want ? null : { ...trail[here + Math.sign(want - here)], late: here - want };
  }

  update(dt) {
    this.still += dt;
    if (this.still < STANDS || !this.line.length) return;
    // Only where they can walk about: on a bridge or a hill they wait for the explorer.
    this.line = this.line.filter(({ cell }) => { const c = this.place.cellAt(cell.x, cell.z); return !c?.walk || !FLOOR_CHARS.has(c.ch); });
  }
}
