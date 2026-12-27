// On a windy day the explorer flies a kite. It rises from the hand, trails behind whoever walks away
// from it and now and then makes a loop. On every tier: two draws, only in the wind. Nothing is
// counted, paid or saved.
import * as THREE from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { reducedMotion } from './a11y.js';

const W = 9, H = 13, MID = 8; // the widest row lies above the middle
const KITE = shape(W, H, 1, { R: '#ef4f4a', Y: '#ffd24d', B: '#3f8fe0', G: '#54c26a', w: '#fff6df' }, (x, y) => {
  const dx = Math.abs(x - 4), wide = y > MID ? (H - 1 - y) : Math.ceil(y / 2);
  if (dx > wide) return null;
  if (!dx || y === MID) return 'w'; // the two sticks
  return x < 4 ? (y > MID ? 'R' : 'B') : (y > MID ? 'Y' : 'G');
});
const SIZE = 1.6 / H, LINE = 9, BOWS = 8, DROP = (MID + .5) * SIZE; // from the knot down to the tail
const AWAY = new THREE.Vector3(1.15, 3.1, -1.15); // to the right and high on the screen, as the wind blows
const TAIL = [0xef4f4a, 0xffd24d, 0x3f8fe0];

export function kite(place) {
  const hand = new THREE.Vector3(), at = new THREE.Vector3(), aim = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), knot = new THREE.Vector3();
  const one = new THREE.Object3D();
  let sail = null, line = null, k = 0, time = 0, loop = 0;
  const make = () => {
    sail = buildVoxelMesh(KITE, { cacheKey: 'charm:kite', castShadow: false });
    sail.rotation.order = 'YXZ';
    const mat = new THREE.MeshLambertMaterial();
    mat._owned = true;
    line = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, LINE + BOWS);
    line.frustumCulled = false;
    const ink = new THREE.Color();
    for (let i = 0; i < LINE + BOWS; i++) line.setColorAt(i, ink.setHex(i < LINE ? 0xfff6df : TAIL[(i - LINE) % 3]));
    place.group.add(sail, line);
  };
  const drop = () => {
    if (!sail) return;
    sail.removeFromParent();
    line.removeFromParent();
    line.geometry.dispose();
    line.material.dispose();
    line.dispose();
    sail = line = null;
    k = 0;
  };
  const between = (i, a, b, thick) => {
    one.position.copy(a).add(b).multiplyScalar(.5);
    one.scale.set(thick, thick, Math.max(.001, a.distanceTo(b)));
    one.lookAt(b);
    one.updateMatrix();
    line.setMatrixAt(i, one.matrix);
  };
  return {
    get flying() { return k; },
    get mesh() { return sail; },
    get loop() { return loop; },
    update(dt) {
      const who = place.heroes?.()[0], windy = place.routine?.weather === 'wind';
      const want = windy && who?.mesh && !who.carrying && !who.riding && !place.ride ? 1 : 0;
      if (!want && !sail) return;
      const calm = reducedMotion();
      if (who?.mesh) hand.copy(who.mesh.position).y += .5;
      if (!sail) { make(); at.copy(hand); }
      if (at.distanceToSquared(hand) > 60) at.copy(hand); // brought to another shore
      k = calm ? want : Math.max(0, Math.min(1, k + Math.sign(want - k) * dt * (want ? .8 : 2)));
      if (!k) return drop();
      if (!calm) time += dt;
      const up = k * k * (3 - 2 * k), turn = calm ? 0 : Math.max(0, Math.min(1, (time % 13 - 9) / 1.5));
      loop = turn * turn * (3 - 2 * turn) * Math.PI * 2;
      aim.copy(AWAY).multiplyScalar(up).add(hand);
      // Left and right on the screen is x against z.
      const side = calm ? 0 : (Math.sin(time * .9) * .42 + Math.sin(time * 2.3) * .1) * up + Math.sin(loop) * .55;
      aim.x += side * .7;
      aim.z -= side * .7;
      aim.y += calm ? 0 : Math.sin(time * 1.7) * .13 * up + (Math.cos(loop) - 1) * .5;
      at.lerp(aim, calm ? 1 : 1 - Math.exp(-dt * (want ? 4.5 : 9)));
      const lean = -.32 - (calm ? 0 : Math.cos(time * .9) * .24) - loop;
      sail.position.copy(at);
      sail.scale.setScalar(SIZE * (.35 + .65 * up));
      sail.rotation.set(-.3, Math.PI / 4, lean);
      // The model stands on its lowest point; it turns around the crossing of the sticks.
      sail.updateMatrix();
      knot.set(0, MID + .5, 0).applyEuler(sail.rotation).multiplyScalar(sail.scale.x);
      sail.position.sub(knot);
      // The line hangs a little.
      const slack = .5 * up;
      from.copy(hand);
      for (let i = 1; i <= LINE; i++) {
        const t = i / LINE;
        to.lerpVectors(hand, at, t).y -= Math.sin(t * Math.PI) * slack;
        between(i - 1, from, to, .026);
        from.copy(to);
      }
      // The tail waves below the kite, against its lean.
      from.copy(sail.position);
      for (let i = 0; i < BOWS; i++) {
        const wave = calm ? .25 : Math.sin(time * 4.2 - i * .8) * .5 + .2, step = DROP * (i ? .19 : .08) * (.4 + .6 * up);
        to.set(from.x + wave * step * .7, from.y - step, from.z - wave * step * .7);
        one.position.copy(to);
        one.rotation.set(0, Math.PI / 4, wave * .8);
        const big = (i % 2 ? .06 : .2) * (.4 + .6 * up);
        one.scale.set(big, i % 2 ? .13 : .09, .05);
        one.updateMatrix();
        line.setMatrixAt(LINE + i, one.matrix);
        from.copy(to);
      }
      line.instanceMatrix.needsUpdate = true;
    },
  };
}
