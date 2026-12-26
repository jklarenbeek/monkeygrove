// What a child leaves behind while hopping, with a trail from the shop: petals and leaves that
// flutter down and lie there for a moment, bubbles that rise and pop, stars and sparks that
// twinkle. One draw for all of it. Nothing here is saved, tapped or counted.
import * as THREE from 'three';
import { TRAILS } from './models/cosmetics.js';
import { reducedMotion } from './a11y.js';
import { tagBloom } from './glow.js';

const MAX = 40, WIDE = .27, HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), spin = new THREE.Quaternion();
const p = new THREE.Vector3(), scale = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);

// A little picture of pixels, as thin as paper and visible from both sides.
function cutout(art) {
  const at = [], ids = [], high = art.length, wide = art[0].length, PIXEL = WIDE / wide;
  art.forEach((row, y) => [...row].forEach((c, x) => {
    if (c === '.') return;
    const n = at.length / 3, left = (x - wide / 2) * PIXEL, top = (high / 2 - y) * PIXEL;
    at.push(left, top, 0, left + PIXEL, top, 0, left + PIXEL, top - PIXEL, 0, left, top - PIXEL, 0);
    ids.push(n, n + 2, n + 1, n, n + 3, n + 2);
  }));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setIndex(ids);
  return geo;
}

export class Trail {
  constructor(place, id) {
    const def = TRAILS.find(it => it.id === id) || TRAILS[0];
    Object.assign(this, { place, id, way: def.way, colors: def.colors.map(hex => new THREE.Color(hex)), wait: 0, next: 0, alive: 0, bits: [] });
    const mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    mat._owned = true;
    this.mesh = new THREE.InstancedMesh(cutout(def.art), mat, MAX);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    for (let i = 0; i < MAX; i++) { this.mesh.setMatrixAt(i, HIDDEN); this.mesh.setColorAt(i, this.colors[0]); }
    if (this.way === 'twinkle') tagBloom(this.mesh);
    place.group.add(this.mesh);
  }

  remove() {
    this.mesh.removeFromParent();
    if (this.place.disposed) return;
    this.mesh.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }

  follow(dt, at, ground, brief) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = this.way === 'twinkle' ? 60 : 85;
    this.drop(at, ground, brief);
  }

  drop(at, ground, brief) {
    const i = this.next = (this.next + 1) % MAX, any = () => Math.random() - .5, calm = reducedMotion();
    const life = brief || calm ? 650 : this.way === 'flutter' ? 2600 : this.way === 'rise' ? 1500 : 1300;
    if (!this.bits[i]) this.alive++;
    this.bits[i] = { x: at.x + any() * .3, y: at.y + .28 + any() * .2, z: at.z + any() * .3, ground: ground + .03 + i * .0006,
      vx: any() * .5, vz: any() * .5, up: this.way === 'flutter' ? .7 : .35, turn: Math.random() * 6.3, size: (this.way === 'flutter' ? .6 : .8) + Math.random() * .4, life, left: life, calm };
    this.mesh.setColorAt(i, this.colors[i % this.colors.length]);
    this.mesh.instanceColor.needsUpdate = true;
  }

  // `eye` is how the camera looks, so a star always shows its face.
  update(dt, eye) {
    if (!this.alive) return;
    const s = dt / 1000;
    this.bits.forEach((b, i) => {
      if (!b) return;
      b.left -= dt;
      if (b.left <= 0) { this.bits[i] = null; this.alive--; this.mesh.setMatrixAt(i, HIDDEN); return; }
      const age = b.life - b.left, end = Math.min(1, b.left / 260);
      let size = b.size * Math.min(1, age / 90), lies = false;
      if (!b.calm) {
        if (this.way === 'flutter') {
          b.up = Math.max(-.55, b.up - 2.4 * s);
          lies = b.y <= b.ground;
        } else if (this.way === 'rise') b.up = .5;
        else b.up *= 1 - 2 * s;
        if (!lies) {
          const sway = Math.sin(age / 170 + b.turn) * (this.way === 'twinkle' ? 0 : .3);
          b.x += (b.vx + sway) * s;
          b.z += (b.vz - sway) * s;
          b.y = Math.max(b.y + b.up * s, b.ground);
        }
      }
      if (this.way === 'twinkle') size *= end * (1.05 + .35 * Math.sin(age / 90 + b.turn));
      else if (this.way === 'rise') size *= b.left < 90 ? 1.45 : 1; // pop
      else size *= end;
      spin.setFromAxisAngle(z, this.way === 'rise' ? 0 : this.way === 'twinkle' ? Math.sin(b.turn) * .5 : b.turn + (lies ? 0 : age / 420));
      q.copy(lies ? flat : eye).multiply(spin);
      this.mesh.setMatrixAt(i, m.compose(p.set(b.x, b.y, b.z), q, scale.setScalar(size)));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.visible = this.alive > 0;
  }
}
