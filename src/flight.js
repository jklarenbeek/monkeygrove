// The flight over the island behind the title. A parrot flies one closed round past the
// islands of the clock. The child looks through its eyes, and now and then the camera
// floats up to show the bird itself. Only a picture: nothing here is tapped or saved.
import * as THREE from 'three';
import { buildVoxelMesh } from './voxel.js';
import { GFX } from './gfx.js';
import { makeContactShadow } from './blobshadow.js';
import { at } from './atlas/origin.js';

const palette = { R: '#f2483c', D: '#c9302f', Y: '#ffc83a', G: '#35b86b', B: '#2c86e0', N: '#1f5fb8', W: '#fff4e6', E: '#2e2433', K: '#4a3f4c', O: '#ffb02e' };
const body = { palette, layers: [
  ['.....', '.....', '.RRR.', '.RRR.', '.RRR.', '.RRR.', '..R..'],
  ['..D..', '.RRR.', 'RRRRR', 'RRRRR', 'RRRRR', 'RRRRR', '.RRR.'],
  ['..D..', '.DDD.', '.RRR.', '.RRR.', '.RRR.', '.RRR.', '.RRR.'],
] };
const head = { palette, layers: [
  ['.....', '.WWW.', '.WWW.', '.....', '.....'],
  ['.RRR.', 'RWWWR', '.WWW.', '..K..', '..K..'],
  ['.RRR.', 'RRRRR', '.EWE.', '..O..', '..O..'],
  ['.RRR.', '.RRR.', '.RRR.', '.....', '.....'],
  ['..D..', '..R..', '.....', '.....', '.....'],
] };
const tail = { palette, layers: [['..N..', '.BNB.', '.BRB.', '.BRB.', '.RRR.', '.RRR.', '.RDR.', '.RDR.', '..D..']] };
// Wings from the shoulder outwards: red cover, yellow band, blue flight feathers.
const arm = { palette, layers: [['BBBBBB', 'BBBBBB', 'GGGGGG', 'YYYYYY', 'RRRRRR', 'RRRRR.']] };
const hand = { palette, layers: [['N.N.N..', 'NBNBNBN', 'BBBBBB.', 'GGGGG..', 'YYYY...', 'RR.....']] };
const mirror = ({ layers }) => ({ palette, layers: layers.map(l => l.map(r => [...r].reverse().join(''))) });
const SIZE = .085;

function makeParrot() {
  const bird = new THREE.Group();
  const part = (model, key, parent, x, y, z) => {
    const mesh = buildVoxelMesh(model, { cacheKey: 'flight:' + key });
    mesh.scale.setScalar(SIZE);
    mesh.position.set(x * SIZE, y * SIZE, z * SIZE);
    parent.add(mesh);
    return mesh;
  };
  part(body, 'body', bird, 0, -1.5, 0);
  part(head, 'head', bird, 0, -.2, 4.6);
  const rear = new THREE.Group();
  rear.position.set(0, 0, -3 * SIZE);
  part(tail, 'tail', rear, 0, -.4, -4);
  bird.add(rear);
  const wings = [1, -1].map((side) => {
    const shoulder = new THREE.Group(), wrist = new THREE.Group();
    shoulder.position.set(side * 1.8 * SIZE, .8 * SIZE, .6 * SIZE);
    wrist.position.set(side * 6 * SIZE, 0, 0);
    part(side > 0 ? arm : mirror(arm), 'arm' + side, shoulder, side * 3, -.5, 0);
    part(side > 0 ? hand : mirror(hand), 'hand' + side, wrist, side * 3.5, -.5, 0);
    shoulder.add(wrist);
    bird.add(shoulder);
    return { side, shoulder, wrist };
  });
  bird.rotation.order = 'YXZ';
  return { bird, rear, wings };
}

// Where it flies, in cells of the home island, and how high. In from the sea over Music Beach,
// low over the long bridge, past the clock, along the north, round the east, home again,
// round the villages in the west and back to sea over the fields and the vines.
export const ROUTE = [
  [28.5, 55, 5.2], [22.4, 51.5, 5.6], [21, 43, 7], [22, 34, 6], [22, 24, 2.9], [20.5, 13, 5.2], [16, 4, 5.4],
  [11.5, -4, 4.4], [12.4, -10.5, 5.8], [16.5, -14.6, 6.4], [23, -14.6, 6.6], [32, -10, 6.2], [42, -11, 7], [51, -6, 7.4],
  [52, 5, 6.8], [44, 11.5, 5.6], [34, 11, 4.6], [22, 7, 5.6], [8, 6.5, 5.4], [-2, 3.2, 5], [-6.5, -2, 6.2],
  [-10.5, -5.5, 6.7], [-15.5, -5, 6.8], [-18, 0, 6.8], [-16, 6.5, 6.5], [-11.5, 12, 6.2], [-6, 17, 5.8], [3, 22.5, 4], [14, 26, 5.4], [28, 25, 6], [36, 32, 6.4], [37, 42, 6.8], [35, 50.5, 5.8],
].map(([x, z, y]) => { const p = at(x, z); return [p.x, p.z, y]; });
export function flightPath(place) {
  const zero = place.worldPos(0, 0);
  const rough = new THREE.CatmullRomCurve3(ROUTE.map(([x, z, y]) => new THREE.Vector3(zero.x + x, y, zero.z + z)), true);
  rough.arcLengthDivisions = 1200;
  const points = rough.getSpacedPoints(220);
  points.pop(); // the last one is the first again
  // A bird leans into a long bend. Even out the corners of the round.
  for (let k = 0; k < 12; k++) {
    const old = points.map(p => p.clone()), n = old.length;
    points.forEach((p, i) => p.lerpVectors(old[(i + 1) % n], old[(i + n - 1) % n], .5).lerp(old[i], .5));
  }
  const round = new THREE.CatmullRomCurve3(points, true);
  round.arcLengthDivisions = 1200;
  return round;
}

const SPEED = 4.4; // units a second
// How far the camera is out of the bird, over one round: 0 looks through its eyes, 1 floats
// above it. `turn` is where it floats, in radians beside the tail.
const SHOTS = [
  { from: -.105, to: .07, turn: .85, back: 4.8, up: 2.8 },
  { from: .36, to: .47, turn: 1.05, back: 5, up: 3.6 },
  { from: .655, to: .74, turn: -.85, back: 4.8, up: 3.4 },
];
const BLEND = .045;
const soft = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * k * (k * (k * 6 - 15) + 10); };
export function shotAt(u) {
  let best = { ...SHOTS[0], out: 0 };
  for (const s of SHOTS) for (const v of [u, u - 1]) {
    const out = soft((v - s.from) / BLEND + 1) * soft((s.to - v) / BLEND + 1);
    if (out > best.out) best = { ...s, out };
  }
  return best;
}

export class Flight {
  constructor(world, place) {
    this.world = world;
    this.path = flightPath(place);
    this.length = this.path.getLength();
    this.camera = new THREE.PerspectiveCamera(50, 1, .06, 420);
    this.focus = new THREE.Object3D();
    this.sight = new THREE.Vector3(); // the middle of the land that lies in view, with shadows
    this.shade = GFX.shadowMapSize > 1024 ? 34 : 25; // and how far they reach from there
    Object.assign(this, makeParrot());
    place.group.add(this.bird);
    if (!GFX.shadows) {
      this.shadow = makeContactShadow({ radius: .8, opacity: .22 });
      place.group.add(this.shadow);
    }
    this.place = place;
    place.flight = this;
    this.hush();
    this.time = 0;
    this.speed = SPEED;
    this.flap = 0;
    this.beat = 1;
    this.bank = 0;
    this.pace = 0;
    this.v = Array.from({ length: 7 }, () => new THREE.Vector3());
    this.update(0);
    world.fly(this);
  }

  // Names and numbers on signs belong to the game. They would only float in the way here.
  hush() { this.place.group.traverse((o) => { if (o.words) o.visible = false; }); }

  // The way it goes around here, seen over `reach` of the round to both sides.
  along(u, reach, way) {
    const { v: { 6: far } } = this;
    way.set(0, 0, 0);
    for (const k of [.4, .7, 1]) {
      way.add(this.path.getPointAt((u + reach * k) % 1, far));
      way.sub(this.path.getPointAt((u - reach * k + 1) % 1, far));
    }
    way.y = 0;
    return way.normalize();
  }

  update(dt) {
    const [p, f, side, eye, look, next] = this.v;
    // One late picture must not become a jump: the bird loses a moment instead.
    this.pace += (Math.min(dt, 60) - this.pace) * (dt ? .15 : 1);
    const s = this.pace / 1000;
    this.time += s;
    const u = this.u = (this.time * SPEED / this.length) % 1;
    this.path.getPointAt(u, p);
    this.path.getTangentAt(u, f);
    this.path.getTangentAt((u + .012) % 1, next);
    const turn = f.x * next.z - f.z * next.x; // positive: to its left hand
    this.bank += (Math.max(-.55, Math.min(.55, turn * 3.2)) - this.bank) * (s ? 1 - Math.exp(-s * 2.2) : 1);

    // A few strokes, then a long glide. Climbing takes more strokes.
    const wish = f.y > .05 ? 1 : .5 + .5 * Math.sin(this.time * .9) > .45 ? 1 : .08;
    this.beat += (wish - this.beat) * (1 - Math.exp(-s * 2.4));
    this.flap += s * (4.6 + 2.8 * this.beat);
    const stroke = Math.sin(this.flap), late = Math.sin(this.flap - .95);
    p.y += Math.sin(this.time * 1.3) * .06;
    this.bird.position.copy(p).y -= stroke * .05 * this.beat; // the viewer does not shake along with the wings
    const nose = -Math.asin(f.y) * .8;
    this.along(u, .02, f);
    this.bird.rotation.set(nose, Math.atan2(f.x, f.z), this.bank);
    for (const { side: hand, shoulder, wrist } of this.wings) {
      shoulder.rotation.z = hand * (.1 + stroke * .62 * this.beat);
      wrist.rotation.z = hand * (-.06 + late * .5 * this.beat);
      shoulder.rotation.y = -hand * .12;
    }
    this.rear.rotation.x = .08 - stroke * .05 * this.beat;

    // The camera looks along a longer piece of the way than the bird, and beside the bird along a
    // longer piece still. So it swings through a bend instead of jerking at each corner.
    const { out, turn: around, back, up } = shotAt(u), low = !this.world.toneMap;
    this.along(u, .02 + .025 * out, f);
    side.set(f.z, 0, -f.x);
    const tall = Math.max(0, 1 - this.camera.aspect); // a phone held upright looks further down
    const drop = (low ? 6.6 : 4.6) + tall * 2.4;
    eye.copy(p).addScaledVector(f, .2 + (drop - 4.6) * .1); // just over the crest, with the tip of the beak in view
    eye.y += .62;
    look.copy(eye).addScaledVector(f, 10);
    look.y -= drop;
    if (out) {
      const c = Math.cos(around), n = Math.sin(around);
      next.copy(p).addScaledVector(f, -back * c).addScaledVector(side, back * n);
      next.y += up + (low ? 1.6 : 0) + tall;
      eye.lerp(next, out);
      eye.y += Math.sin(Math.PI * out) * .55; // over the head, never through it
      next.copy(p).addScaledVector(f, 1.5 - 1.9 * tall);
      next.y -= .3;
      look.lerp(next, out);
    }
    const { camera } = this;
    camera.position.copy(eye);
    camera.up.set(0, 1, 0).addScaledVector(side, -this.bank * .3 * (1 - out)).normalize();
    camera.lookAt(look);
    this.focus.position.copy(p).addScaledVector(f, 5);
    this.focus.position.y = 0;
    this.sight.copy(p).addScaledVector(f, this.shade * .6);
    if (this.shadow) {
      const { w, d } = this.place.size, x = Math.floor(p.x + w / 2), z = Math.floor(p.z + d / 2), ground = this.place.cellAt(x, z);
      this.shadow.visible = !!ground;
      if (ground) this.shadow.position.copy(this.place.worldPos(x, z, .05)).setX(p.x).setZ(p.z);
    }
  }
}
