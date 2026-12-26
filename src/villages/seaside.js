// What lives in the air and the water around the villages and the shops: gulls, a sailing boat
// near by and one far away, a fish that jumps now and then. Only on pages to look at and choose
// from. Where there is a sum to do, the sea stays quiet.
import * as T from 'three';

const quiet = -5.47; // the same layer as the clouds and the sun behind the islands
const flock = [
  { size: .5, x: -2.7, y: 5.1, wide: 2.1, pace: .23, late: 0 },
  { size: .38, x: 1.1, y: 5.95, wide: 2.9, pace: .18, late: 2.2 },
  { size: .3, x: 2.3, y: 4.75, wide: 2.3, pace: .2, late: 4.4 },
];

function boat(art, parent, sail, stripe) {
  const b = art.batch(parent, true);
  b.box(0x9b4f2f, 0, .1, 0, 1.36, .2, .3);
  b.box(0xb9643a, 0, .25, 0, 1.62, .13, .34);
  b.box(0xffe9c4, 0, .34, 0, 1.62, .06, .36);
  b.box(0x7a4a2e, -.06, 1.05, 0, .07, 1.44, .07);
  for (let i = 0; i < 6; i++) {
    b.box(i % 3 === 1 ? stripe : sail, .06 + (.86 - i * .135) / 2, .56 + i * .2, .02, .86 - i * .135, .2, .06);
    if (i < 5) b.box(i % 3 === 1 ? sail : stripe, -.16 - (.48 - i * .09) / 2, .56 + i * .2, .02, .48 - i * .09, .2, .06);
  }
  b.box(stripe, .1, 1.82, 0, .3, .12, .05);
  b.box(0xd9fbf4, 0, -.01, .02, 1.9, .06, .36);
  b.box(0xd9fbf4, -1.12, -.05, .02, .36, .05, .3);
  return art.air(b.finish(), .6);
}

function gulls(art, scene) {
  const wing = new T.BoxGeometry(1, .13, .2).translate(.5, 0, 0);
  const mesh = new T.InstancedMesh(wing, new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), flock.length * 3);
  mesh.frustumCulled = false;
  const spot = new T.Object3D(), part = new T.Object3D();
  spot.add(part);
  scene.add(art.air(mesh, 1, true));
  return {
    move(t) {
      flock.forEach((g, i) => {
        const a = t * g.pace + g.late, beat = t * 6.4 + g.late * 3;
        // A few strokes, then a glide.
        const lift = .34 + .5 * Math.sin(beat) * T.MathUtils.smoothstep(Math.sin(t * .7 + g.late), -.35, .35);
        spot.position.set(g.x + g.wide * Math.sin(a), quiet + g.y + .34 * Math.sin(a * 2.3), -19);
        spot.rotation.z = -.16 * Math.cos(a);
        spot.scale.setScalar(g.size);
        for (let k = 0; k < 3; k++) {
          part.position.set(k ? 0 : -.17, 0, 0);
          part.scale.set(k ? .92 : .34, k ? 1 : 1.5, 1);
          part.rotation.z = k === 1 ? lift : k === 2 ? Math.PI - lift : 0;
          spot.updateMatrixWorld(true);
          mesh.setMatrixAt(i * 3 + k, part.matrixWorld);
        }
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
    dispose() { mesh.dispose(); wing.dispose(); },
  };
}

function fish(art, scene) {
  const b = art.batch(scene, true);
  b.box(0xff8b3d, 0, 0, 0, .5, .26, .12);
  b.box(0xffb35c, 0, -.09, .01, .42, .1, .12);
  b.box(0xffd27a, -.34, .02, 0, .16, .34, .1);
  b.box(0xff8b3d, .02, .17, 0, .2, .1, .1);
  b.box(0x2b2140, .16, .05, .05, .06, .07, .06);
  const body = art.air(b.finish(), .6), s = art.batch(scene, true);
  for (const [x, y] of [[-.34, .08], [-.17, .27], [0, .13], [.18, .3], [.35, .09]]) s.box(0xe6fffa, x, y, 0, .09, .11, .06);
  s.box(0xb8f2ea, 0, 0, 0, .86, .05, .06);
  const drops = s.finish();
  const every = 6.6, long = 1.15;
  return (t) => {
    const n = Math.floor((t + 4.2) / every), k = ((t + 4.2) % every) / long;
    // Another place each time, on the left and on the right in turn.
    const x = (n % 2 ? 1 : -1) * (1.2 + (n * 1.7) % 1.9), y = -3.55 - (n * .61) % .7, way = n % 2 ? -1 : 1;
    body.visible = k < 1;
    drops.visible = k < .3 || (k > .9 && k < 1.25);
    if (body.visible) {
      body.position.set(x + way * (k - .5) * 1.5, quiet + y + 4 * k * (1 - k) * 1.05, -17);
      body.rotation.z = way * (1 - 2 * k) * .95;
      body.scale.set(way, 1, 1).multiplyScalar(Math.min(1, Math.sin(Math.PI * k) * 3.4));
    }
    if (drops.visible) {
      const grow = k < .3 ? k / .3 : (k - .9) / .35;
      drops.position.set(x + way * (k < .3 ? -.75 : .75), quiet + y, -16.9);
      drops.scale.set(.5 + grow * .8, Math.max(.05, Math.sin(Math.PI * grow) * 1.5), 1);
    }
  };
}

export function seaside(art, scene, map) {
  const birds = gulls(art, scene);
  const near = !map && boat(art, scene, 0xfff6df, 0xff6b5e), far = !map && boat(art, scene, 0xffffff, 0x4aa8d8);
  const jump = !map && fish(art, scene);
  if (far) far.scale.setScalar(.42);
  return {
    // Both boats are in sight from the first moment.
    move(t) {
      birds.move(t);
      if (map) return;
      near.position.set((t * .17 + 11.6) % 26 - 13, quiet - 5.15 + .05 * Math.sin(t * 1.3), -17.2);
      near.rotation.z = .035 * Math.sin(t * .95);
      far.position.set(13 - (t * .09 + 6.4) % 26, quiet - .02, -19.5);
      jump(t);
    },
    dispose: birds.dispose,
  };
}
