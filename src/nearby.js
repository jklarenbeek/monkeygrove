// A field of tiny plants covers every island, and a phone sees a small part of it. The
// field keeps all its plants in a list and hands the renderer only those in the picture,
// with a border around it so nothing appears at the edge while the camera travels.
import { Matrix4, Vector3 } from 'three';

const BORDER = 1.25;   // how far outside the picture a plant is still ready
const MOVED = .09;     // of half a picture: gather again after this much travel

export class Nearby {
  constructor(world) {
    this.world = world;
    this.fields = [];
    this.mown = [];
    this.view = new Matrix4();
    this.probes = Array.from({ length: 2 }, () => ({ spot: new Vector3(), was: new Vector3() }));
    this.point = new Vector3();
  }

  // `mesh` has all its plants in place. Call again after they were moved or resized.
  add(mesh) {
    const all = this.rest(mesh.instanceMatrix.array.slice()), old = this.fields.find(f => f.mesh === mesh);
    if (old) old.all = all;
    else { mesh.frustumCulled = false; this.fields.push({ mesh, all }); }
    this.known = false;
  }

  // Nothing grows here any more: a trampoline or a balloon stands on this lawn.
  mow({ x, z }, r) {
    this.mown.push({ x, z, r });
    for (const field of this.fields) field.all = this.rest(field.all, this.mown.slice(-1));
    this.known = false;
  }

  rest(all, mown = this.mown) {
    if (!mown.length) return all;
    let n = 0;
    for (let i = 0; i < all.length; i += 16) {
      let gone = false;
      for (let k = 0; k < mown.length && !gone; k++) {
        const a = all[i + 12] - mown[k].x, b = all[i + 14] - mown[k].z;
        gone = a * a + b * b < mown[k].r ** 2;
      }
      if (gone) continue;
      if (n < i) all.copyWithin(n, i, i + 16);
      n += 16;
    }
    return n < all.length ? all.slice(0, n) : all;
  }

  update() {
    const camera = this.world?.camera, target = this.world?.target;
    if (!camera || !target || !this.fields.length) return;
    camera.updateMatrixWorld();
    this.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    if (this.known && this.probes.every(({ spot, was }) => {
      const p = this.point.copy(spot).applyMatrix4(this.view);
      return Math.abs(p.x - was.x) < MOVED && Math.abs(p.y - was.y) < MOVED;
    })) return;
    this.known = true;
    // Two spots on the ground, side by side: together they notice travel, zoom and turning.
    this.probes.forEach(({ spot, was }, i) => {
      spot.copy(target);
      spot.x += i * 4;
      spot.z -= i * 2;
      was.copy(spot).applyMatrix4(this.view);
    });
    for (const field of this.fields) this.gather(field);
  }

  gather({ mesh, all }) {
    const e = this.view.elements, out = mesh.instanceMatrix.array;
    let n = 0;
    for (let i = 0; i < all.length; i += 16) {
      const x = all[i + 12], y = all[i + 13], z = all[i + 14];
      const w = (e[3] * x + e[7] * y + e[11] * z + e[15]) * BORDER;
      if (w <= 0 || Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) > w || Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) > w) continue;
      for (let k = 0; k < 16; k++) out[n + k] = all[i + k];
      n += 16;
    }
    mesh.count = n / 16;
    mesh.instanceMatrix.clearUpdateRanges();
    mesh.instanceMatrix.addUpdateRange(0, n);
    mesh.instanceMatrix.needsUpdate = n > 0;
  }
}
