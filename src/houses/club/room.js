// The Crab Club from the inside. Its floor has eight steps of a bar and a row for each of four players.
// It shows what the band really plays, in time with the sound, or what a child laid on it.
import * as T from 'three';
import { Room } from '../rooms.js';
import { makeCharacter, makeTextSprite } from '../../entities.js';
import { getCreature } from '../../models.js';
import { reducedMotion } from '../../a11y.js';
import { audio } from '../../audio.js';
import { has } from '../../music/beach/floor.js';

// The corner of the floor, in cells.
export const floor = { x: 4, z: 3, wide: 8, deep: 4 };
const tints = [0xff5c8a, 0xffc23d, 0x2fd0bd, 0x5c9dff].map(c => new T.Color(c));
// The notes of the scale, from low to high.
const rainbow = [0xf25c54, 0xff8a3c, 0xffc93c, 0x9ad04a, 0x2fbf71, 0x2fd0bd, 0x5c9dff, 0xb98cff, 0xff8fd0, 0xf25c54, 0xff8a3c, 0xffc93c, 0x9ad04a].map(c => new T.Color(c));
const dark = [0x2b3768, 0x35437c].map(c => new T.Color(c)),
  white = new T.Color(0xffffff),
  orange = new T.Color(0xff8a1f),
  beam = new T.Color(0x9fb8ff),
  mystery = new T.Color(0x8f6be0);
// Who dances to which row, from the drum to the guitar.
export const crew = ['duckling', 'redpanda', 'piglet', 'bunny'];

export class ClubRoom extends Room {
  constructor(world, house, plays) {
    super(world, house, plays);
    this.spawn = { x: this.mid.x, z: 7 };
    this.lights();
    // What the floor shows: `beat` instead of the band, `look` a tile to point at, `secret` a row that
    // must not be given away, `notes` the chord floor: { lit, look, half }.
    this.show = {};
    this.guests = new Map();
    this.stage.position.set(0, 0, 0.3);
  }

  _floorColors(cell, x, z) {
    return x >= floor.x && x < floor.x + floor.wide && z >= floor.z && z < floor.z + floor.deep ? 0x222c55 : super._floorColors(cell, x, z);
  }

  lights() {
    const count = floor.wide * floor.deep;
    const plates = (this.plates = new T.InstancedMesh(new T.BoxGeometry(0.9, 0.04, 0.86), new T.MeshBasicMaterial({ toneMapped: false }), count));
    plates.material._owned = true;
    plates.frustumCulled = false;
    this.glow = new Float32Array(count);
    const at = new T.Matrix4();
    this.spots = Array.from({ length: count }, (_, i) => this.worldPos(floor.x + (i % floor.wide), floor.z + Math.floor(i / floor.wide), 0.03));
    this.spots.forEach((p, i) => {
      plates.setMatrixAt(i, at.makeTranslation(p.x, p.y, p.z));
      plates.setColorAt(i, dark[0]);
    });
    this.group.add(plates);
    // The four beats, written along the far side.
    for (let n = 0; n < 4; n++) {
      const s = makeTextSprite(String(n + 1), { scale: 1.05, bg: '#fff7de', fontSize: 64, front: true });
      s.position.copy(this.worldPos(floor.x + n * 2, floor.z - 1, 0.36));
      this.group.add(s);
    }
    // Four friends stand at the start of their row and hop when it sounds.
    this.crew = crew.map((id, i) => {
      const mesh = makeCharacter(getCreature(id).full, 0.64, null, 'creature:' + id + ':f');
      mesh.position.copy(this.worldPos(floor.x - 1, floor.z + i));
      this.group.add(mesh);
      this.block(floor.x - 1, floor.z + i);
      return { mesh, hop: 0 };
    });
    const colour = new T.Color(),
      calm = reducedMotion();
    let before = -1;
    this.addEntity({
      update: dt => {
        const clock = this.clock(),
          step = Math.floor(clock.x),
          fresh = step !== before;
        before = step;
        const { beat: own, look, secret, notes } = this.show,
          beat = own || clock.bar?.shows || [0, 0, 0, 0];
        for (let i = 0; i < count; i++) {
          const x = i % floor.wide,
            row = Math.floor(i / floor.wide);
          if (notes) {
            const tile = notes.half ? x + (row > 1 ? 8 : 0) : x,
              off = notes.half && tile > 12;
            const level = notes.lit.includes(tile) ? 1 : 0;
            this.glow[i] += (level - this.glow[i]) * Math.min(1, dt / 90);
            colour.copy(off ? dark[0] : rainbow[tile]).multiplyScalar(off ? 1 : 0.42 + 0.58 * this.glow[i]);
            if (notes.look === tile) colour.lerp(orange, 0.75);
          } else {
            const on = has(beat, row, x),
              hidden = secret === row;
            if (fresh && on && x === step && !hidden) this.glow[i] = 1;
            this.glow[i] = Math.max(0, this.glow[i] - dt / 260);
            if (hidden) colour.copy(mystery);
            else if (on) colour.copy(tints[row]).multiplyScalar(0.78).lerp(white, this.glow[i] * 0.6);
            else colour.copy(dark[(x >> 1) % 2]);
            // The light that runs along with the music.
            if (x === step && !on) colour.lerp(beam, 0.5);
            if (look && look[0] === row && look[1] === x) colour.lerp(orange, 0.75);
          }
          this.plates.setColorAt(i, colour);
          const p = this.spots[i];
          this.plates.setMatrixAt(i, at.makeTranslation(p.x, p.y + (calm ? 0 : this.glow[i] * 0.07), p.z));
        }
        this.plates.instanceColor.needsUpdate = true;
        this.plates.instanceMatrix.needsUpdate = true;
        this.crew.forEach((c, row) => {
          if (fresh && !notes && has(beat, row, step)) c.hop = 1;
          c.hop = Math.max(0, c.hop - dt / 240);
          c.mesh.rotation.y = this.facing;
          c.mesh.position.y = calm ? 0 : Math.sin(Math.PI * c.hop) * 0.26;
        });
        this.move(dt, clock, calm);
      },
    });
  }

  // Where the band is. Without sound the light still runs.
  clock() {
    return audio.desk?.clock() || { bar: null, x: (performance.now() / 250) % 8 };
  }

  // Everyone looks at the one who plays, also when the camera turns.
  get facing() {
    return Math.PI / 4 - this.world.orbit;
  }

  // Guests walk in, take their place and dance. `list` is [{ id, x, z }] in cells, others leave.
  cast(list) {
    for (const [id, g] of this.guests) if (!list.some(x => x.id === id)) {
      this.group.remove(g.mesh);
      this.guests.delete(id);
    }
    for (const { id, x, z } of list) {
      let g = this.guests.get(id);
      if (!g) {
        g = { mesh: makeCharacter(getCreature(id).full, 0.86, null, 'creature:' + id + ':f'), joy: 0, at: this.worldPos(this.door.x, this.door.z - 1) };
        this.group.add(g.mesh);
        this.guests.set(id, g);
      }
      g.to = this.worldPos(x, z, 0.07);
    }
  }
  thrill(id) {
    for (const [name, g] of this.guests) if (!id || id === name) g.joy = 1;
  }

  move(dt, { x }, calm) {
    let i = 0;
    for (const g of this.guests.values()) {
      const far = g.at.distanceTo(g.to);
      g.at.lerp(g.to, calm ? 1 : Math.min(1, dt / Math.max(120, far * 90)));
      g.joy = Math.max(0, g.joy - dt / 1400);
      const k = (Math.PI * (x + i++ * 0.5)) / 2;
      g.mesh.position.copy(g.at);
      g.mesh.rotation.set(0, this.facing, 0);
      if (calm) continue;
      g.mesh.position.y += Math.abs(Math.sin(k)) * (far > 0.1 ? 0.2 : 0.1 + g.joy * 0.5);
      g.mesh.rotation.set(0, this.facing + g.joy * Math.PI * 4, Math.sin(k) * 0.1);
    }
  }

  // Which step and row a cell of the floor stands for.
  tile(x, z) {
    const step = x - floor.x,
      row = z - floor.z;
    return step >= 0 && step < floor.wide && row >= 0 && row < floor.deep ? { row, x: step } : null;
  }
}
