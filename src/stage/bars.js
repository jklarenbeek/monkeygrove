// The instrument Kiki plays: four bars in the colours of the keys on the screen. A struck
// bar lights up, dips and throws sparks, and the mallet comes down on it.
import * as THREE from 'three';
import { ECHO_PADS } from './data.js';

const box = (w, h, d, color) => {
  const material = new THREE.MeshLambertMaterial({ color });
  material._owned = true;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
};

// `base` is a spot on the floor of the stage.
export function buildBars(place, base) {
  const group = new THREE.Group();
  group.position.copy(base);
  place.group.add(group);
  for (const [dz, w] of [[-.2, 1.42], [.2, 1.3]]) {
    const rail = box(w, .09, .09, 0x8a5230);
    rail.position.set(0, .34, dz);
    group.add(rail);
  }
  for (const side of [-.66, .66]) {
    const leg = box(.09, .34, .5, 0x74432a);
    leg.position.set(side, .17, 0);
    group.add(leg);
  }
  const bars = ECHO_PADS.map(({ color }, i) => {
    const bar = box(.29, .08, .92 - i * .13, new THREE.Color(color).lerp(new THREE.Color(color).multiply(new THREE.Color(color)), .6));
    bar.position.set(-.51 + i * .34, .42, 0);
    group.add(bar);
    return { bar, colour: new THREE.Color(color), glow: 0 };
  });
  const mallet = new THREE.Group(), stick = box(.05, .05, .5, 0xe7c08c), head = box(.15, .13, .15, 0xfff4dc);
  stick.position.z = .25;
  head.position.z = .5;
  mallet.add(stick, head);
  mallet.position.set(0, .66, -.62);
  mallet.rotation.x = -.45;
  group.add(mallet);
  let last = 1.5, blow = 0;
  return {
    strike(i, still) {
      const b = bars[i];
      if (!b) return;
      b.glow = 1;
      last = i;
      blow = still ? 0 : 1;
      place.fx?.emit(base.clone().add(b.bar.position), still ? 2 : 7,
        { colors: [b.colour.getHex(), 0xffffff], speed: .6, up: 1.5, life: 620, spread: .2 });
    },
    // Where Kiki has to stand for the bar that sounded last.
    get lean() { return (last - 1.5) * .2; },
    update(dt) {
      for (const b of bars) {
        if (!b.glow) continue;
        b.glow = Math.max(0, b.glow - dt * 2.6);
        b.bar.material.emissive.copy(b.colour).multiplyScalar(b.glow * .75);
        b.bar.position.y = .42 - .05 * b.glow * (blow > 0 ? 1 : 0);
      }
      blow = Math.max(0, blow - dt * 3.2);
      mallet.position.x += (-.51 + last * .34 - mallet.position.x) * Math.min(1, dt * 26);
      mallet.rotation.x = -.45 + .72 * blow * blow;
    },
  };
}
