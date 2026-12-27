// Three hundred things on the island stand still and are made of the same material, yet
// each of them is looked at, sorted and drawn on its own. Whatever has not moved for a
// while is joined here with its neighbours into one shape. The picture is the same.
//
// The things themselves stay where they were, for taps and for the code that owns them.
// They are only skipped while drawing (the RESTING layer). Every one is watched: when
// one moves, hides, leaves or gets another shape, its whole neighbourhood is drawn apart
// again within a blink, and joined later without it. Whoever breathes or walks is never
// joined.
import { BufferAttribute, BufferGeometry, Matrix3, Mesh, Object3D, Vector3 } from 'three';

export const RESTING = 12;
const SCAN = 1200;      // ms between two looks at who stands still
const PAUSE = 60;       // ms between two joins, so no picture waits for them
const AREA = 12;        // a neighbourhood is this wide: small enough to skip out of view
const NOTICED = [0, 1, 2, 4, 5, 6, 8, 9, 10, 12, 13, 14];

const place = e => NOTICED.map(i => e[i]);
const samePlace = (a, e) => { for (let i = 0; i < 12; i++) if (a[i] !== e[NOTICED[i]]) return false; return true; };
const plain = o => o.isMesh && !o.children.length && !o.isInstancedMesh && !o.isSkinnedMesh && !o.isBatchedMesh && o.layers.mask === 1 && !o.renderOrder
  && o.onBeforeRender === Object3D.prototype.onBeforeRender && !Array.isArray(o.material) && o.frustumCulled
  && (o.userData.contactShadow || (o.material.vertexColors && !o.material.transparent && !o.material.map
  && o.geometry.attributes.color?.itemSize === 3 && o.geometry.attributes.normal));

// While a thing rests nobody asks where it is: its own place and that of its parent are
// compared instead, in turns.
const rest = () => {};
const own = ({ position: p, quaternion: q, scale: s }) => [p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z];
const sameOwn = (a, { position: p, quaternion: q, scale: s }) => a[0] === p.x && a[1] === p.y && a[2] === p.z
  && a[3] === q.x && a[4] === q.y && a[5] === q.z && a[6] === q.w && a[7] === s.x && a[8] === s.y && a[9] === s.z;

export function join(things) {
  if (things[0].userData.contactShadow) return joinShadows(things);
  const vertices = things.reduce((n, o) => n + o.geometry.attributes.position.count, 0);
  const indices = things.reduce((n, o) => n + (o.geometry.index ?? o.geometry.attributes.position).count, 0);
  const position = new Float32Array(vertices * 3), normal = new Float32Array(vertices * 3), color = new Float32Array(vertices * 3);
  const index = new (vertices > 65535 ? Uint32Array : Uint16Array)(indices);
  const v = new Vector3(), turn = new Matrix3();
  let at = 0, k = 0;
  for (const { geometry: { attributes, index: own }, matrixWorld } of things) {
    const { count } = attributes.position;
    turn.getNormalMatrix(matrixWorld);
    for (let i = 0; i < count; i++) {
      v.fromBufferAttribute(attributes.position, i).applyMatrix4(matrixWorld).toArray(position, (at + i) * 3);
      v.fromBufferAttribute(attributes.normal, i).applyMatrix3(turn).normalize().toArray(normal, (at + i) * 3);
      v.fromBufferAttribute(attributes.color, i).toArray(color, (at + i) * 3);
    }
    const n = own ? own.count : count;
    for (let i = 0; i < n; i++) index[k++] = at + (own ? own.getX(i) : i);
    at += count;
  }
  const geo = new BufferGeometry();
  for (const [name, data] of Object.entries({ position, normal, color })) geo.setAttribute(name, new BufferAttribute(data, 3));
  geo.setIndex(new BufferAttribute(index, 1));
  geo.computeBoundingSphere();
  return geo;
}

// The soft shadows on the ground (blobshadow.js): two triangles each, with one picture for all.
function joinShadows(things) {
  const position = new Float32Array(things.length * 12), uv = new Float32Array(things.length * 8), index = [], v = new Vector3();
  things.forEach(({ geometry: { attributes, index: own }, matrixWorld }, n) => {
    for (let i = 0; i < 4; i++) v.fromBufferAttribute(attributes.position, i).applyMatrix4(matrixWorld).toArray(position, n * 12 + i * 3);
    uv.set(attributes.uv.array, n * 8);
    for (const i of own.array) index.push(n * 4 + i);
  });
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(position, 3));
  geo.setAttribute('uv', new BufferAttribute(uv, 2));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  return geo;
}

export class Settle {
  constructor(root) {
    this.root = root;
    this.seen = new WeakMap();      // thing -> where it was at the last look
    this.restless = new WeakSet();
    this.queue = [];
    this.joined = [];
    this.scan = SCAN;
    this.pause = 0;
  }

  update(dt) {
    // Some neighbourhoods for every picture, all of them several times a second. Looking at
    // everybody every time would cost a slow phone as much as the joining saves.
    for (let n = Math.ceil(this.joined.length / 8); n > 0; n--) {
      const group = this.joined.shift();
      if (group.things.every(t => this.still(t))) this.joined.push(group);
      else this.part(group);
    }
    this.scan -= dt;
    this.pause -= dt;
    if (this.queue.length) {
      if (this.pause > 0) return;
      this.pause = PAUSE;
      const things = this.queue.shift().filter((t) => {
        t.o.updateWorldMatrix(true, false); // crowd.js may have left it out for a while
        return this.still(t) && plain(t.o);
      });
      if (things.length > 1) this.unite(things);
    } else if (this.scan <= 0) {
      this.scan = SCAN;
      this.look();
    }
  }

  still({ o, geometry, material, dye, was, resting }) {
    const moved = resting ? !sameOwn(resting.own, o) || o.parent !== resting.parent || !samePlace(resting.under, resting.parent.matrixWorld.elements)
      : !samePlace(was, o.matrixWorld.elements);
    if (moved) { this.restless.add(o); return false; }
    if (o.geometry !== geometry || o.material !== material || geometry.attributes.color?.version !== dye) return false;
    if (resting && o.layers.mask !== 1 << RESTING) return false;
    for (let q = o; q !== this.root; q = q.parent) if (!q?.visible) return false;
    return true;
  }

  look() {
    const { elements } = this.root.matrixWorld;
    if (!samePlace([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], elements)) return;
    const areas = new Map();
    const visit = (o) => {
      if (!o.visible || o.userData.alive) return;
      if (plain(o) && !this.restless.has(o)) {
        const e = o.matrixWorld.elements, was = this.seen.get(o);
        if (!was || !samePlace(was, e)) this.seen.set(o, place(e));
        else if (o.matrixWorld.determinant() > 0) {
          // The shadows of the whole island weigh less than one tree.
          const key = [...(o.userData.contactShadow ? ['shadows'] : [Math.floor(e[12] / AREA), Math.floor(e[14] / AREA)]), o.castShadow, o.receiveShadow, o.material.uuid].join();
          if (!areas.has(key)) areas.set(key, []);
          areas.get(key).push({ o, was, geometry: o.geometry, material: o.material, dye: o.geometry.attributes.color?.version });
        }
      }
      for (const child of o.children) visit(child);
    };
    for (const child of this.root.children) visit(child);
    this.queue = [...areas.values()].filter(things => things.length > 1);
  }

  unite(things) {
    const { castShadow, receiveShadow, material } = things[0].o;
    const mesh = new Mesh(join(things.map(t => t.o)), material);
    Object.assign(mesh, { castShadow, receiveShadow, matrixAutoUpdate: false });
    mesh.userData.alive = true; // never joined again itself
    if (things[0].o.userData.contactShadow) mesh.renderOrder = -1; // on the ground, below all other glass and glow
    for (const t of things) {
      const { o } = t, { parent } = o;
      o.layers.set(RESTING);
      t.resting = { own: own(o), parent, under: place(parent.matrixWorld.elements) };
      o.updateMatrixWorld = rest;
    }
    this.root.add(mesh);
    this.joined.push({ mesh, things });
  }

  part(group) {
    group.mesh.removeFromParent();
    group.mesh.geometry.dispose();
    for (const { o } of group.things) {
      o.layers.disable(RESTING);
      o.layers.enable(0);
      delete o.updateMatrixWorld;
    }
  }

  dispose() {
    this.joined.forEach(group => this.part(group));
    this.joined = [];
    this.queue = [];
  }
}
