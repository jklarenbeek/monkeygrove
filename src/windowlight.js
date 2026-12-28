// Light that falls through the windows of a shop or a house on the floor: sun by day, low and golden at the
// ends of the day, pale moonlight at night, when candles burn on the tables. All of it is one mesh that adds
// its colour to what lies under it, on every tier.
import { AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial } from 'three';

// How far the light reaches into the room for each unit of height, and its colour on the floor and in the air.
const skies = {
  dawn: { reach: 1.25, floor: 0x5c3a1c, air: 0x2a1a0c },
  day: { reach: .85, floor: 0x403a2c, air: 0x1b1813 },
  dusk: { reach: 1.25, floor: 0x66331a, air: 0x30180c },
  night: { reach: .8, floor: 0x1a3058, air: 0x0c1830 },
};
const UP = .032; // above a rug

// A window: `at(along, into)` gives a point of the floor as [x, z], measured from the middle of the window,
// `low` and `high` are the height of its glass, `lean` is the side to which the light slants.
// A candle: where its foot stands, as { x, y, z }. `floor(x, z)` tells where the room has a floor: next to it no light falls.
export function windowlight(windows, candles, phase, floor = () => true) {
  const { reach, floor: ground, air } = skies[phase], position = [], colour = [], c = new Color();
  const corner = ([x, y, z], hex, k) => {
    c.set(hex).multiplyScalar(k);
    position.push(x, y, z);
    colour.push(c.r, c.g, c.b);
  };
  const sheet = (points, hex, strength) => {
    if (points.some(([x, y, z]) => y === UP && !floor(x, z))) return;
    for (const i of [0, 1, 2, 0, 2, 3]) corner(points[i], hex, strength[i]);
  };
  for (const { at, wide, low, high, lean } of windows) {
    const lands = (along, h, y = UP) => { const [x, z] = at(along + lean * (h - y) * reach, (h - y) * reach); return [x, y, z]; };
    const bar = .045, half = wide / 2, middle = (low + high) / 2;
    // Four panes with the cross of the window dark between them, weaker further into the room.
    for (const [a, b] of [[-half, -bar], [bar, half]]) for (const [from, to, k] of [[low, middle - bar, 1], [middle + bar, high, .8]]) {
      sheet([lands(a, from), lands(b, from), lands(b, to), lands(a, to)], ground, [k, k, k * .8, k * .8]);
    }
    const glass = along => { const [x, z] = at(along, 0); return [x, middle, z]; };
    sheet([glass(-half), glass(half), lands(half, middle), lands(-half, middle)], air, [1, 1, .15, .15]);
  }
  if (phase === 'dusk' || phase === 'night') for (const { x, y, z } of candles) {
    // Towards the edge of the floor the pool is smaller, so it always fades out on the floor.
    const reaches = (size, high, i) => {
      const dx = Math.cos(i * Math.PI / 12), dz = Math.sin(i * Math.PI / 12);
      let r = size;
      while (high === UP && r > .3 && !floor(x + dx * r, z + dz * r)) r -= .1;
      return [dx * r, dz * r];
    };
    // A small pool on the table and a wide one on the floor around it.
    for (const [size, high, k] of [[.5, y + .015, .6], [1.9, UP, .55]]) {
      // Three rings, each a good deal weaker, so the light has no edge.
      const spokes = Array.from({ length: 25 }, (_, i) => reaches(size, high, i % 24));
      const rings = [0, .3, .62, 1].map(part => spokes.map(([dx, dz]) => [x + dx * part, high, z + dz * part])), strength = [1, .52, .16, 0];
      for (let r = 0; r < 3; r++) for (let i = 0; i < 24; i++) {
        sheet([rings[r][i], rings[r][i + 1], rings[r + 1][i + 1], rings[r + 1][i]], 0x7a4a20, [strength[r] * k, strength[r] * k, strength[r + 1] * k, strength[r + 1] * k]);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colour, 3));
  const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide, forceSinglePass: true, toneMapped: false, fog: false });
  geometry._owned = material._owned = true;
  const mesh = new Mesh(geometry, material);
  mesh.renderOrder = -1; // before every label, so no light lies over letters
  mesh.userData.alive = true; // settle.js leaves it as it is
  mesh.raycast = () => {};
  return mesh;
}
