import * as T from 'three';
import { sculptor, boat, duck, cargo, basket } from './art.js';
import { leaves, horizon } from './coast.js';

// The nearer two rolls sit at the front of the plate. A child can compare
// the same positions across all three friends, with no division symbol.
export function cargoPosition(x, k, count, picnic) {
  const perRow = picnic && count <= 4 ? 2 : 3;
  const row = Math.floor(k / perRow), col = k % perRow;
  const width = Math.min(perRow, count - row * perRow);
  const px = x + (col - (width - 1) / 2) * (picnic ? .879 : .699);
  if (!picnic) return new T.Vector3(px, 2.476 + row * .562, 1.94 - row * .32);
  const depth = count <= perRow ? 3.38 : row === 0 ? 4.65 : 2.01;
  return new T.Vector3(px, .883 + Math.max(0, row - 1) * .463, depth);
}

export class Shore {
  constructor(task) {
    const picnic = this.picnic = task.scene === 'picnic';
    const art = this.art = sculptor();
    const scene = this.scene = new T.Scene();
    this.camera = new T.OrthographicCamera(-5, 5, 5, -5, .1, 165);
    const sunlight = new T.DirectionalLight(0xfff2d8, 1.96);
    sunlight.position.set(-5, 9, 6);
    scene.add(sunlight, new T.HemisphereLight(0xeaf6ff, 0xffe6ce, 1.81));
    this.back = horizon(art, scene, picnic);
    this.edges = [leaves(art, scene, 1), leaves(art, scene, -1)];
    this.deck = art.group(scene);
    if (!picnic) boat(art, this.deck);
    this.friends = Array.from({ length: task.groups }, (_, i) => {
      const x = (i - (task.groups - 1) / 2) * (picnic ? 3.19 : 4.344);
      basket(art, this.deck, x, picnic);
      return duck(art, this.deck, x, i, picnic);
    });
    this.items = Array.from({ length: task.total }, () => {
      const item = cargo(art, this.deck, picnic);
      item.visible = false;
      return item;
    });
    this.time = 0;
    this.win = 0;
    this.positions = this.friends.map(() => new T.Vector3());
  }

  resize(w, h, top, bottom, inset = 0, compact = false) {
    this.w = w;
    this.h = h;
    const available = Math.max(compact ? 100 : 175, h - top - bottom);
    const px = this.scale = Math.min((w - 2 * inset) / 10.36, available / 6.4, h / 8.9, 118);
    const mid = top + available * .5 + px * (this.picnic ? 1.25 : 2.022);
    const cam = this.camera;
    Object.assign(cam, { left: -w / (2 * px), right: w / (2 * px), top: mid / px, bottom: (mid - h) / px });
    cam.position.set(0, 18, 76);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    // A replay can receive a touch before the next WebGL frame.
    this.projectTargets();
    // In landscape, move the islands out from behind the instructions.
    const wide = w / h > 1.1;
    for (const mesh of [this.back.islands, this.back.shine]) {
      mesh.scale.x = wide ? 1.346 : 1;
      mesh.position.z = wide ? 4 : 0;
    }
    this.edges.forEach((m, i) => {
      // Keep foreground leaves in front of the water even on a tall screen.
      const z = 42;
      m.position.set((i - .5) * w / px, (mid - h) / px * 1.027 + z * 18 / 76, z);
    });
  }

  sync(q, move, calm) {
    const b = q.board;
    this.tilt = this.picnic ? 0 : Math.max(-.149, Math.min(.149, (b.counts[0] - b.counts[1]) * .059));
    this.back.rainbow.visible = q.state === 'won';
    this.back.shine.visible = this.lit || (this.back.rainbow.visible && !this.picnic);
    this.back.rainbow.visible &&= !this.picnic;
    this.back.glints.visible = q.state === 'won';
    let n = 0;
    for (const [i, count] of b.counts.entries()) {
      const f = this.friends[i];
      for (let k = 0; k < count; k++) {
        const item = this.items[n++];
        item.visible = true;
        const dest = cargoPosition(f.x, k, count, this.picnic);
        item.position.copy(dest);
        item.flight = null;
        item.rotation.z = 0;
        if (move?.to === i && k === count - 1 && !calm) {
          item.flight = { dest, age: 0, x: move.from < 0 ? 0 : this.friends[move.from].x, y: move.from < 0 ? 5.38 : 2.5 };
        }
      }
      if (move?.to === i) f.hop = .31;
    }
    for (; n < this.items.length; n++) this.items[n].visible = false;
  }

  draw(renderer, dt, calm, won) {
    if (!this.scale) return;
    if (calm) dt = 0;
    this.time += dt;
    if (won) this.win += dt;
    const t = this.time;
    const deck = this.deck;
    deck.rotation.z += (this.tilt - deck.rotation.z) * (calm ? 1 : 1 - Math.exp(-dt * 13));
    deck.position.y = this.picnic || calm ? 0 : .055 * Math.sin(t * 2.6);
    const sail = won && !calm && !this.picnic ? Math.min(1, this.win / 1.7) : 0;
    deck.position.x = .33 * Math.sin(sail * Math.PI);
    this.back.glints.position.y = won && !calm ? .34 * Math.sin(4 * this.win) : 0;
    if (!this.picnic) this.back.waves.position.x = .089 * Math.sin(t * 1.91);
    for (const item of this.items) {
      const a = item.flight;
      if (!a || !item.visible) continue;
      const k = Math.min(1, (a.age += dt) / .32);
      item.position.set(a.x, a.y, 1.8).lerp(a.dest, k);
      item.position.y += 3.76 * k * (1 - k);
      item.rotation.z = -(1 - k) * 1.79;
      if (k >= 1) item.flight = null;
    }
    this.friends.forEach((f, i) => {
      f.hop = Math.max(0, (f.hop || 0) - dt);
      const jump = won && this.win < 1.28 ? Math.max(0, Math.sin(this.win * 11 - i)) : Math.sin(f.hop * 10);
      f.actor.position.y = f.y + (calm ? 0 : jump * (won ? .44 : .142));
      f.head.rotation.z = -deck.rotation.z * .72 + .055 * Math.sin(t * 2 + i);
      f.head.rotation.y = Math.sin(t * 1.55 + i) * .087 - f.x * .068;
      f.eyes.visible = !won;
      f.smile.visible = won;
      // The arms pivot at the shoulders. In calm mode hold the raised pose.
      for (let side = 0; side < 2; side++) {
        const sign = side ? 1 : -1;
        const wave = calm ? 0 : .28 * Math.sin(this.win * 9 + i + side);
        f.wings[side].rotation.z = sign * (won ? 1.68 + wave : (calm ? 0 : jump * .36));
      }
      f.eyes.scale.y = !calm && (t + 1.23 + i * .757) % 4.14 < .119 ? .14 : 1;
    });
    if (!this.picnic) this.projectTargets();
    renderer.render(this.scene, this.camera);
  }

  projectTargets() {
    this.deck.updateMatrix();
    this.friends.forEach((f, i) => {
      const v = this.positions[i].set(f.x, this.picnic ? -.63 : .55, 2.2);
      v.applyMatrix4(this.deck.matrix).project(this.camera);
      v.x = (1 + v.x) * .5 * this.w;
      v.y = (1 - v.y) * .5 * this.h;
    });
  }

  dispose() { this.art.dispose(); }
}
