// The hens of the farm. They stroll and peck beside the fields. One that is touched flutters up and
// leaves an egg, and out of an egg that is touched comes a chick, which walks behind its mother for as
// long as the visit lasts. After dark they sit down. On every tier. Nothing is counted, paid or saved.
import { Group, Vector3 } from 'three';
import { audio } from '../audio.js';
import { dampRotateToward, squashPulse } from '../anim.js';
import { reducedMotion } from '../a11y.js';
import { touches } from '../tricks.js';
import { folk } from '../voxel.js';

export const BROOD = 3; // eggs and chicks of one hen together
const SONG = [67, 69, 71, 74, 76, 79, 81, 83, 86]; // every chick sings a little higher
const SIZE = 1.25, HEN = .62, CHICK = .35, GAP = .42, PACE = .62;
const FLIGHT = 620, HATCH = 900;
const NEST = [[.5, .16], [.16, .5], [.46, .46]]; // beside her, on the side of the viewer
const SHELL = [0xfff6e4, 0xf3e2c4, 0xffd84a];
const spot = new Vector3();
const facing = (dx, dz) => Math.atan2(-dz, dx); // they look along x

function hen(b, tint) {
  b.box(tint, 0, .2, 0, .3, .24, .22);
  b.box(tint, .16, .36, 0, .14, .18, .14);
  b.box(tint, -.18, .3, 0, .1, .18, .12);
  b.box(0xe8432e, .16, .47, 0, .1, .06, .04);
  b.box(0xe8432e, .24, .29, 0, .04, .07, .05);
  b.box(0xffb02e, .26, .35, 0, .08, .05, .06);
  for (const k of [-.075, .075]) b.box(0x2a2420, .19, .39, k, .035, .045, .01);
  for (const k of [-.05, .05]) b.box(0xffb02e, 0, .05, k, .03, .1, .03);
}
function chick(b) {
  b.box(0xffd84a, 0, .1, 0, .16, .13, .14);
  b.box(0xffe27a, .06, .2, 0, .12, .11, .12);
  b.box(0xff9d2e, .135, .19, 0, .05, .03, .04);
  for (const k of [-.064, .064]) b.box(0x2a2420, .085, .215, k, .03, .035, .01);
  for (const k of [-.035, .035]) b.box(0xff9d2e, 0, .02, k, .02, .05, .02);
}
function egg(b, shell) {
  for (const [w, y, h] of [[.1, .02, .04], [.16, .07, .06], [.18, .13, .06], [.15, .19, .06], [.1, .235, .03]]) {
    b.box(shell, 0, y, 0, w, h, w * .8);
    b.box(shell, 0, y, 0, w * .8, h, w);
  }
}

// `homes` is a list of [x, z, colour, colour of the eggs] in tiles, `free(x, z)` tells where they may walk.
export class Hens {
  constructor(place, art, homes, { free, random = Math.random } = {}) {
    Object.assign(this, { place, art, free, random, models: {}, hatched: 0 });
    this.flock = homes.map(([x, z, tint, shell], i) => {
      const mesh = this._shape(hen, tint);
      mesh.position.copy(place.worldPos(x, z));
      mesh.rotation.y = i * 1.9;
      return { mesh, shell, home: { x, z }, cell: { x, z }, goal: null, eggs: [], chicks: [], wait: 900 + i * 1300, clock: i * 2, air: 0, sits: 0 };
    });
  }

  _shape(draw, tint) {
    const group = new Group(), b = this.art.batch(group);
    draw(b, tint);
    b.finish();
    this.place.group.add(folk(group));
    return group;
  }

  // The first egg and the first chick are drawn when they are needed. The hidden model stays in the
  // place, so that its shape is freed with the rest.
  _another(draw, at, tint = 'chick') {
    const model = this.models[tint] ||= this._shape(draw, tint), one = model.clone();
    model.visible = false;
    one.visible = true;
    one.position.copy(at);
    this.place.group.add(folk(one));
    return one;
  }

  _burst(at, up, n, colors, speed = 1.4) {
    this.place.fx?.emit(at.clone().setY(at.y + up), n, { colors, speed: .8, up: speed, life: 700, spread: .15 });
  }

  // To a tile next to this one, not far from home.
  _stroll(one, far = 2) {
    const { x, z } = one.cell, all = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dz]) => ({ x: x + dx, z: z + dz }))
      .filter(c => this.free(c.x, c.z) && Math.abs(c.x - one.home.x) <= far && !this.flock.some(o => o.cell.x === c.x && o.cell.z === c.z));
    const to = all[Math.floor(this.random() * all.length)];
    if (!to) return;
    one.cell = to;
    one.goal = this.place.worldPos(to.x, to.z);
  }

  _flutter(one) {
    if (one.air) return;
    const { mesh, eggs, chicks } = one;
    audio.sfx('boop', { pitch: 240, gain: .6 });
    this._burst(mesh.position, .4, 8, [0xffffff, 0xf6ead8, 0xe6d3b8]);
    if (eggs.length + chicks.length < BROOD) {
      const free = NEST.findIndex((_, i) => !eggs.some(e => e.nest === i)), [x, z] = NEST[free];
      const laid = this._another(egg, mesh.position, one.shell);
      laid.position.set(mesh.position.x + x, this._floor(one), mesh.position.z + z);
      eggs.push({ mesh: laid, nest: free, age: 0, hatch: 0 });
    }
    one.air = 1;
    one.sits = 0;
    if (!reducedMotion()) this._stroll(one, 3);
  }

  _floor({ cell }) { return this.place.worldPos(cell.x, cell.z).y; }

  _hatch(shell) {
    if (shell.hatch) return;
    shell.hatch = 1;
    audio.sfx('egg', { gain: .5 });
  }

  _born(one, shell) {
    const { mesh } = shell, small = this._another(chick, mesh.position);
    one.eggs.splice(one.eggs.indexOf(shell), 1);
    mesh.removeFromParent();
    small.scale.setScalar(SIZE);
    small.rotation.y = 0; // towards whoever is watching
    this._burst(mesh.position, .15, 12, SHELL, 1.8);
    audio.note(SONG[this.hatched % SONG.length]);
    one.chicks.push({ mesh: small, note: SONG[this.hatched++ % SONG.length], hop: 1, step: 0 });
  }

  _walk(one, dt, rests) {
    const { mesh, goal } = one, at = mesh.position;
    if (!goal) {
      if (one.air || rests || (one.wait -= dt) > 0) return;
      one.wait = 1500;
      return this._stroll(one);
    }
    const dx = goal.x - at.x, dz = goal.z - at.z, far = Math.hypot(dx, dz), step = Math.min(far, dt / 1000 * (one.air ? 2.6 : PACE));
    if (far < .02) {
      one.goal = null;
      one.wait = 1200 + this.random() * 3200;
      return;
    }
    at.x += dx / far * step;
    at.z += dz / far * step;
    mesh.rotation.y = dampRotateToward(mesh.rotation.y, facing(dx, dz), dt / 120);
  }

  _hen(one, dt, calm, night, base) {
    const { mesh } = one;
    one.clock += dt / 1000;
    one.air = Math.max(0, one.air - dt / FLIGHT);
    this._walk(one, dt, calm || night);
    one.sits = Math.max(0, Math.min(1, one.sits + (night && !one.goal && !one.air ? dt : -dt) / 500));
    const up = Math.sin((1 - one.air) * Math.PI), flies = one.air ? up : 0;
    mesh.position.y = base + flies * (calm ? .12 : .62) - one.sits * .09;
    const { sy, sxz } = squashPulse(one.air, calm ? .1 : .22);
    mesh.scale.set(SIZE * sxz, SIZE * sy, SIZE * sxz * (calm ? 1 : 1 + Math.abs(Math.sin(one.air * 22)) * .5 * flies)); // the wings beat
    // Now and then it pecks, a few times quickly.
    const pecks = !calm && !one.goal && !one.air && !night && Math.sin(one.clock * .9) > .1;
    mesh.rotation.z = pecks ? -Math.max(0, Math.sin(one.clock * 6)) * .55 : one.goal && !calm ? Math.sin(one.clock * 14) * .05 : 0;
  }

  _eggs(one, dt, calm) {
    for (const shell of [...one.eggs]) {
      shell.age += dt;
      shell.mesh.scale.setScalar(SIZE * (.4 + .6 * Math.min(1, shell.age / 220)));
      if (!shell.hatch) continue;
      shell.hatch += dt;
      if (!calm) shell.mesh.rotation.z = Math.sin(shell.hatch / 45) * .3 * Math.min(1, shell.hatch / HATCH + .3);
      if (shell.hatch >= HATCH) this._born(one, shell);
    }
  }

  // Each chick follows the one in front of it.
  _chicks(one, dt, calm, base) {
    let lead = one.mesh.position;
    for (const small of one.chicks) {
      const { mesh } = small, at = mesh.position, dx = lead.x - at.x, dz = lead.z - at.z, far = Math.hypot(dx, dz), goes = far > GAP + .01;
      small.hop = Math.max(0, small.hop - dt / 520);
      if (goes) {
        const step = Math.min(far - GAP, dt / 1000 * Math.min(2.4, PACE + (far - GAP) * 1.8));
        at.x += dx / far * step;
        at.z += dz / far * step;
        small.step += dt / 1000;
        mesh.rotation.y = dampRotateToward(mesh.rotation.y, facing(dx, dz), dt / 110);
      }
      at.y = base + (calm ? 0 : Math.sin(small.hop * Math.PI) * .3 + (goes ? Math.abs(Math.sin(small.step * 13)) * .05 : 0));
      lead = at;
    }
  }

  update(dt) {
    const calm = reducedMotion(), night = (this.place.lamp || 0) > .6;
    for (const one of this.flock) {
      const base = this._floor(one);
      this._hen(one, dt, calm, night, base);
      this._eggs(one, dt, calm);
      this._chicks(one, dt, calm, base);
    }
  }

  // The nearest thing under the finger: a chick jumps, an egg hatches, a hen flutters.
  touch({ world }, x, y) {
    if (!world.camera) return false;
    let found = null, near = Infinity;
    const under = (mesh, tall, reach, act) => {
      if (!touches(world, mesh, tall, x, y, reach)) return;
      const at = world.screenPos(this.place.group.localToWorld(spot.copy(mesh.position).setY(mesh.position.y + tall / 2))), far = Math.hypot(at.x - x, at.y - y);
      if (far < near) { near = far; found = act; }
    };
    for (const one of this.flock) {
      under(one.mesh, HEN, 20, () => this._flutter(one));
      for (const shell of one.eggs) under(shell.mesh, .25, 20, () => this._hatch(shell));
      for (const small of one.chicks) under(small.mesh, CHICK, 16, () => { small.hop = 1; audio.note(small.note); });
    }
    found?.();
    return !!found;
  }
}
