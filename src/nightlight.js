// After dark and in the fog the explorer carries a small lantern: a warm pool of light on the ground and
// a soft glow, so a child always finds the explorer. On every tier: three small draws, only when it burns.
import { Box3, MeshBasicMaterial } from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { makeGlowPlane, makeGlowSprite } from './glow.js';
import { reducedMotion } from './a11y.js';

const LAMP = shape(5, 9, 5, { k: '#5b3b2a', w: '#a87a45', Y: '#ffe9a6', y: '#ffc65c' }, (x, y, z) => {
  const dx = Math.abs(x - 2), dz = Math.abs(z - 2), wide = Math.max(dx, dz);
  if (y === 0 || y === 5) return wide < 2 || dx + dz < 4 ? 'k' : null;
  if (y > 5) return y === 6 ? (wide < 2 ? 'w' : null) : dz ? null : (y === 8 ? dx < 2 : dx === 1) ? 'k' : null; // the handle
  return dx === 2 && dz === 2 ? null : wide === 2 ? (dx && dz ? 'y' : 'Y') : 'Y';
});
const SIZE = .24 / 5;

export function nightlight(place) {
  const box = new Box3(), part = new Box3();
  let lamp = null, pool = null, halo = null, body = null, k = 0, time = 0;
  const light = (who) => {
    body = who.mesh;
    if (!lamp) {
      lamp = buildVoxelMesh(LAMP, { cacheKey: 'charm:nightlight', castShadow: false });
      lamp.material = new MeshBasicMaterial({ vertexColors: true, fog: false }); // glass that burns needs no light
      lamp.material._owned = true;
      lamp.held = true;
      pool = makeGlowPlane(0xff9d45, 3.9, .5);
      pool.rotation.x = -Math.PI / 2;
      pool.renderOrder = 1;
      halo = makeGlowSprite(0xffb45e, .8, .3);
      place.group.add(pool, halo);
    }
    // In the left hand, beside whatever creature this is; the leaf of a rainy night is in the other.
    const { y } = body.rotation;
    body.rotation.y = 0;
    body.updateMatrixWorld(true);
    box.makeEmpty();
    for (const child of body.children) if (!child.held) box.union(part.setFromObject(child));
    body.rotation.y = y;
    const half = box.isEmpty() ? .3 : (box.max.x - box.min.x) / 2 / body.scale.x;
    lamp.position.set(-Math.min(.62, half + .1), .14, .16);
    body.add(lamp);
  };
  const out = () => {
    for (const mesh of [lamp, pool, halo]) { mesh.removeFromParent(); mesh.material.dispose(); }
    pool.geometry.dispose();
    lamp = pool = halo = body = null;
  };
  return {
    get level() { return k; },
    get mesh() { return lamp; },
    update(dt) {
      const who = place.heroes?.()[0], dark = Math.max(place.lamp || 0, place.routine?.weather === 'fog' ? .5 : 0);
      const want = dark > .2 && who?.mesh && !who.carrying && !who.riding && !place.ride ? dark : 0;
      if (!want && !lamp) return;
      const calm = reducedMotion();
      if (!lamp || (who?.mesh && who.mesh !== body)) light(who); // another dress is another body
      k += Math.max(-dt * 2, Math.min(dt * 1.4, want - k));
      if (k <= 0 && !want) { k = 0; return out(); }
      if (!calm) time += dt;
      const flame = calm ? 1 : .95 + .05 * Math.sin(time * 5.3) * Math.sin(time * 2.1), { x, y, z } = body.position;
      lamp.scale.setScalar(SIZE * Math.min(1, k * 3));
      lamp.rotation.x = calm ? 0 : Math.sin(time * 1.8) * .07;
      const ground = who?.x === undefined || !place.worldPos ? y : Math.min(y, place.worldPos(who.x, who.z).y);
      pool.position.set(x, ground + .045, z);
      halo.position.set(x + .5, y + .75, z + .5); // between the explorer and the camera
      pool.material.opacity = pool.userData.baseOpacity * k * flame;
      halo.material.opacity = halo.userData.baseOpacity * k * flame;
    },
  };
}
