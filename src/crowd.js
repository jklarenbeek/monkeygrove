// The island has eight hundred things and a phone shows a tenth of them. The renderer still
// walks past every one, twice for each picture, to work out where it is and that it cannot
// be seen. Here whoever is far outside the view, or rests in a joined shape (settle.js), is
// left out of the list. Only while drawing: for everybody else the list is always whole.
import { Frustum, Matrix4, Vector3 } from 'three';
import { RESTING } from './settle.js';

const MARGIN = 5;       // this far outside the view still counts as near
const STEP = 2;         // a camera that went further looks at everybody again at once
const TURNS = 12;       // otherwise a twelfth of the things for every picture
const FRESH = 40;       // measured again after so many looks: a thing may have grown inside

const p = new Vector3(), q = new Vector3(), view = new Matrix4();
const most = ({ x, y, z }) => Math.max(Math.abs(x), Math.abs(y), Math.abs(z));

// How far a thing reaches from its own place, at its full size. Infinity: never leave it out.
export function reach(o) {
  let far = 0;
  const size = most(o.scale);
  if (size < .01) return Infinity;
  o.updateWorldMatrix(true, true);
  p.setFromMatrixPosition(o.matrixWorld);
  o.traverse((x) => {
    if (x.isLight || x.isInstancedMesh || !x.frustumCulled || !x.matrixAutoUpdate) far = Infinity;
    q.setFromMatrixScale(x.matrixWorld);
    const scale = most(q);
    q.setFromMatrixPosition(x.matrixWorld);
    if (x.isSprite) far = Math.max(far, q.distanceTo(p) + scale);
    else if (x.geometry) {
      if (!x.geometry.boundingSphere) x.geometry.computeBoundingSphere();
      const { center, radius } = x.geometry.boundingSphere;
      far = Math.max(far, q.copy(center).applyMatrix4(x.matrixWorld).distanceTo(p) + radius * scale);
    } else far = Math.max(far, q.distanceTo(p));
  });
  return Number.isFinite(far) ? far / size : Infinity;
}

export class Crowd {
  constructor(root) {
    this.root = root;
    this.sizes = new WeakMap();
    this.away = new WeakSet();
    this.near = [];
    this.turn = 0;
    this.frustum = new Frustum();
    this.eye = new Vector3(Infinity, 0, 0);
    this.wide = [0, 0];
  }

  // Outside one of the four sides of the view, by more than its own size and the margin.
  outside(o) {
    let known = this.sizes.get(o);
    if (!known || !known.fresh-- || known.children !== o.children.length || known.geometry !== o.geometry) {
      // A joined shape stands still and has its place in its corners.
      const joined = o.isMesh && !o.isInstancedMesh && !o.matrixAutoUpdate && o.frustumCulled;
      if (joined && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      known = { at: joined ? o.geometry.boundingSphere.center : o.position, reach: joined ? o.geometry.boundingSphere.radius : reach(o),
        children: o.children.length, geometry: o.geometry, fresh: FRESH };
      if (most(o.scale) >= .01) this.sizes.set(o, known);
    }
    const r = known.reach * most(o.scale) + MARGIN;
    for (let i = 0; i < 4; i++) if (this.frustum.planes[i].distanceToPoint(known.at) < -r) return true;
    return false;
  }

  look(camera) {
    camera.updateMatrixWorld();
    const { children } = this.root, { elements: e } = camera.projectionMatrix;
    this.frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const jump = this.eye.distanceTo(camera.position) > STEP || Math.abs(e[0] / this.wide[0] - 1) > .04 || Math.abs(e[5] / this.wide[1] - 1) > .04
      || Math.abs(this.facing?.dot(camera.quaternion) ?? 0) < .9999;
    if (jump) {
      this.eye.copy(camera.position);
      this.wide = [e[0], e[5]];
      this.facing = camera.quaternion.clone();
    }
    for (let n = jump ? children.length : Math.ceil(children.length / TURNS); n > 0; n--) {
      const o = children[this.turn = (this.turn + 1) % children.length];
      if (!o.visible || o.layers.mask === 1 << RESTING) continue;
      if (!this.outside(o)) this.away.delete(o);
      else {
        this.away.add(o);
        o.updateMatrixWorld(); // now and then, for whoever asks where it is
      }
    }
  }

  draw(camera, picture) {
    const { root, near, away } = this, all = root.children;
    this.look(camera);
    near.length = 0;
    for (const o of all) {
      // Set free from its joined shape, a thing is drawn at once, wherever it was before.
      if (o.layers.mask === 1 << RESTING) away.delete(o);
      if (!away.has(o) && (o.layers.mask !== 1 << RESTING || o.children.length)) near.push(o);
    }
    root.children = near;
    try { picture(); } finally { root.children = all; }
  }
}
