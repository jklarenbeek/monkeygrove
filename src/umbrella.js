// When it rains on the islands the explorer holds a banana leaf overhead, and the pet a small one. They
// open with the first drops and fold when it is dry, on board, or with something on the head. On every
// tier: two draws, only in the rain. Nothing is counted, paid or saved.
import { Box3 } from 'three';
import { buildVoxelMesh, shape } from './voxel.js';
import { reducedMotion } from './a11y.js';

const W = 13, D = 17, STALK = 9, HAND = 10; // the stalk stands on the side of the right hand
const far = (x, z) => Math.hypot((x - 6) / 6.6, (z - 8) / 8.6);
const LEAF = shape(W, STALK + 3, D, { L: '#7ad35c', l: '#66c251', D: '#2c8a49', V: '#dcf59a', S: '#8fb24c' }, (x, y, z) => {
  if (y < STALK) return x === HAND && z === 8 ? 'S' : null;
  const r = far(x, z), high = STALK + (r < .45 ? 2 : r < .82 ? 1 : 0);
  // Two cuts in the rim, as in every banana leaf that has met the wind.
  if (r > 1 || y !== high || (r > .7 && ((z === 4 && x < 6) || (z === 12 && x > 6)))) return null;
  return x === 6 ? 'V' : r > .8 ? 'D' : (z + Math.abs(x - 6)) % 4 ? 'L' : 'l';
});
const WIDE = [1.25, .72]; // from the front to the back of the leaf, for the explorer and for the pet

export function umbrellas(place) {
  const held = [null, null], box = new Box3();
  let time = 0;
  const open = (who, i) => {
    const mesh = buildVoxelMesh(LEAF, { cacheKey: 'charm:leaf', castShadow: false }), size = WIDE[i] / D, { mesh: body } = who;
    // Above whatever hat is worn. The body may be in the middle of a hop, so only its height counts.
    box.setFromObject(body);
    const top = Math.min(who.headH ? who.headH + .5 : .9, (box.max.y - box.min.y) / body.scale.y);
    mesh.position.set(0, top + .06 - STALK * size, -.04);
    mesh.rotation.order = 'YXZ';
    mesh.held = true;
    body.add(mesh);
    return { body, mesh, size, k: 0 };
  };
  return {
    held,
    update(dt) {
      const { weather } = place.routine || {}, rain = weather === 'rain' || weather === 'storm', calm = reducedMotion();
      if (!rain && !held[0] && !held[1]) return;
      time += dt;
      (place.heroes?.() || []).forEach((who, i) => {
        if (held[i] && held[i].body !== who?.mesh) held[i] = null; // another dress is another body
        const want = rain && who && !who.carrying && !who.riding && !place.ride ? 1 : 0;
        if (want && !held[i]) held[i] = open(who, i);
        const one = held[i];
        if (!one) return;
        one.k = calm ? want : Math.max(0, Math.min(1, one.k + Math.sign(want - one.k) * dt * 2.6));
        if (!one.k) { one.mesh.removeFromParent(); held[i] = null; return; }
        const wide = one.size * (1 - (1 - one.k) ** 3), sway = calm ? 0 : Math.sin(time * (weather === 'storm' ? 5 : 1.9) + i * 2) * (weather === 'storm' ? .11 : .05);
        one.mesh.scale.set(wide, one.size * (.4 + .6 * one.k), wide);
        one.mesh.rotation.set(-.2, 0, sway); // a little to the back, so the face stays in view
      });
    },
  };
}
