// Voxel model builder: turns ASCII-layer model definitions into a single merged
// BufferGeometry with vertex colors and baked ambient occlusion. One material for
// every voxel mesh in the game keeps draw state tiny.
//
// Model format (see models.js):
// {
//   palette: { 'b': '#8a5a2b', ... },     // char -> css hex color
//   layers: [                             // bottom-up (y), each layer z-rows of x-chars
//     ['bbb',
//      'b.b'],
//   ...]
// }
// '.' and ' ' are empty.

import * as THREE from 'three';

const FACES = [
  { // +X
    dir: [1, 0, 0],
    corners: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]],
  },
  { // -X
    dir: [-1, 0, 0],
    corners: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]],
  },
  { // +Y (top)
    dir: [0, 1, 0],
    corners: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]],
  },
  { // -Y (bottom)
    dir: [0, -1, 0],
    corners: [[0, 0, 0], [1, 0, 0], [0, 0, 1], [1, 0, 1]],
  },
  { // +Z
    dir: [0, 0, 1],
    corners: [[0, 1, 1], [0, 0, 1], [1, 1, 1], [1, 0, 1]],
  },
  { // -Z
    dir: [0, 0, -1],
    corners: [[1, 1, 0], [1, 0, 0], [0, 1, 0], [0, 0, 0]],
  },
];

const AO_LEVELS = [1.0, 0.8, 0.64, 0.5];

// A model as a grid of numbers: 0 is empty, any other number a colour. The grid is one block
// larger on every side, so nobody has to ask whether a neighbour still lies inside it.
export function parseModel({ palette, layers }) {
  const deep = Math.max(0, ...layers.map(rows => rows.length)), wide = Math.max(0, ...layers.flatMap(rows => rows.map(row => row.length)));
  const dx = 1, dz = wide + 2, dy = dz * (deep + 2);
  const grid = new Uint8Array(dy * (layers.length + 2)), colors = [null], known = new Map();
  let sizeX = 1, sizeZ = 1, count = 0;
  layers.forEach((rows, y) => rows.forEach((row, z) => {
    for (let x = 0; x < row.length; x++) {
      const c = row[x];
      if (c === '.' || c === ' ' || !palette[c]) continue;
      if (!known.has(c)) known.set(c, colors.push(new THREE.Color(palette[c])) - 1);
      grid[(y + 1) * dy + (z + 1) * dz + x + 1] = known.get(c);
      count++;
      if (x >= sizeX) sizeX = x + 1;
      if (z >= sizeZ) sizeZ = z + 1;
    }
  }));
  return { grid, colors, count, dx, dy, dz, sizeX, sizeY: layers.length, sizeZ };
}

export function buildVoxelGeometry(model, opts = {}) {
  const { voxelSize = 1, centerXZ = true, ao = true } = opts;
  const { grid, colors, dx, dy, dz, sizeX, sizeY, sizeZ } = parseModel(model);
  const ox = centerXZ ? -sizeX / 2 : 0, oz = centerXZ ? -sizeZ / 2 : 0;
  const step = [dx, dy, dz];
  // For each side: the way to its neighbour, and for its corners the ways to the two blocks
  // beside them. A corner between blocks is darker (standard voxel AO).
  const sides = FACES.map(({ dir, corners }) => {
    const [a, b] = [0, 1, 2].filter(i => dir[i] === 0);
    return { dir, corners, next: dir[0] * dx + dir[1] * dy + dir[2] * dz,
      beside: corners.map(c => [c[a] ? step[a] : -step[a], c[b] ? step[b] : -step[b]]) };
  });
  const blocks = [];
  let faces = 0;
  for (let y = 0; y < sizeY; y++) for (let z = 0; z < sizeZ; z++) for (let x = 0; x < sizeX; x++) {
    const at = (y + 1) * dy + (z + 1) * dz + x + 1;
    if (!grid[at]) continue;
    blocks.push(x, y, z, at);
    for (const { next } of sides) if (!grid[at + next]) faces++;
  }
  const position = new Float32Array(faces * 12), normal = new Float32Array(faces * 12), color = new Float32Array(faces * 12);
  const index = new (faces * 4 > 65535 ? Uint32Array : Uint16Array)(faces * 6), dark = [0, 0, 0, 0];
  let v = 0, n = 0;
  for (let i = 0; i < blocks.length; i += 4) {
    const x = blocks[i], y = blocks[i + 1], z = blocks[i + 2], at = blocks[i + 3], { r, g, b } = colors[grid[at]];
    for (const { dir, corners, next, beside } of sides) {
      const out = at + next;
      if (grid[out]) continue; // a side between two blocks
      for (let k = 0; k < 4; k++) {
        const c = corners[k], p = (v + k) * 3;
        position[p] = (x + c[0] + ox) * voxelSize;
        position[p + 1] = (y + c[1]) * voxelSize;
        position[p + 2] = (z + c[2] + oz) * voxelSize;
        normal[p] = dir[0]; normal[p + 1] = dir[1]; normal[p + 2] = dir[2];
        let shade = 0;
        if (ao) {
          const [one, two] = beside[k], left = grid[out + one] > 0, right = grid[out + two] > 0;
          shade = left && right ? 3 : left + right + (grid[out + one + two] > 0);
        }
        dark[k] = shade;
        const m = AO_LEVELS[shade];
        color[p] = r * m; color[p + 1] = g * m; color[p + 2] = b * m;
      }
      // Flip triangulation when needed so AO interpolates without artifacts.
      const turn = dark[0] + dark[3] > dark[1] + dark[2] ? FLIPPED : STRAIGHT;
      for (let k = 0; k < 6; k++) index[n++] = v + turn[k];
      v += 4;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
  geo.setIndex(new THREE.BufferAttribute(index, 1));
  geo.computeBoundingSphere();
  return geo;
}
const STRAIGHT = [0, 1, 2, 1, 3, 2], FLIPPED = [1, 3, 0, 3, 2, 0];

let sharedMaterial = null;
export function voxelMaterial() {
  if (!sharedMaterial) {
    sharedMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide }); // no hole in the shadow of a crown above its trunk
  }
  return sharedMaterial;
}

// Whoever breathes wears the same paint, apart from everything else: in blue light a brown monkey would turn
// black. world.js makes it warmer while it draws its own picture, and plain again for everybody else.
const folkMaterial = new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide });
export const folkLight = folkMaterial.color;
export function folk(body) {
  body.traverse((o) => { if (o.material === sharedMaterial) o.material = folkMaterial; });
  return body;
}

// Blue light takes the red out of a brown monkey. After sunset everybody keeps some of their own colour.
export function warmth({ sun, hemi }, lamp, out) {
  const { r, g, b } = hemi.color.clone().add(hemi.groundColor).multiplyScalar(hemi.intensity * .5).add(sun.color.clone().multiplyScalar(sun.intensity * .5));
  const own = (light) => 1 + (Math.min(2.4, (Math.max(light, b) / light) ** .8) - 1) * lamp;
  return out.setRGB(own(r), own(g), 1).multiplyScalar(1 + .2 * lamp);
}

// GPU field wind. A variant of the voxel material whose vertex shader nudges
// each vertex horizontally by an amount scaled by its LOCAL height — so blade tops sway
// while bases stay planted — driven by a single shared `uTime` uniform (one write per
// frame for the whole instanced field, no per-instance CPU state). Per-instance phase
// comes from the instance translation so neighbouring blades don't sway in lockstep.
// Amplitude `uWindAmp` is set to 0 under reduced-motion / low tier → a perfectly still
// field. Isolated here so the base material everything else uses stays untouched, and
// so the onBeforeCompile injection is easy to audit across three.js upgrades.
// `uCheer`: where a wave of joy began, and when. See cheer().
const windUniforms = { uTime: { value: 0 }, uWindAmp: { value: 0 }, uCheer: { value: new THREE.Vector3(0, 0, -99) } };
let windMat = null;
export function windMaterial() {
  if (windMat) return windMat;
  windMat = new THREE.MeshLambertMaterial({ vertexColors: true, shadowSide: THREE.DoubleSide });
  windMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windUniforms.uTime;
    shader.uniforms.uWindAmp = windUniforms.uWindAmp;
    shader.uniforms.uCheer = windUniforms.uCheer;
    shader.vertexShader = 'uniform float uTime;\nuniform float uWindAmp;\nuniform vec3 uCheer;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      [
        '#include <begin_vertex>',
        '#ifdef USE_INSTANCING',
        '  float wphase = instanceMatrix[3][0] * 0.7 + instanceMatrix[3][2] * 0.9;',
        '  float wjoy = (uTime - uCheer.z) * 8. - distance(instanceMatrix[3].xz, uCheer.xy);',
        '  if (wjoy > 0. && wjoy < 9.) {',
        '    float whop = sin(wjoy * 1.5) * exp(-wjoy * .4);',
        '    transformed.y = transformed.y * (1. + whop * .3) + max(whop, 0.) * .5 / length(instanceMatrix[1].xyz);',
        '  }',
        '#else',
        '  float wphase = 0.0;',
        '#endif',
        '  float wsway = max(transformed.y, 0.0) * uWindAmp;',
        '  transformed.x += sin(uTime * 1.6 + wphase) * wsway;',
        '  transformed.z += cos(uTime * 1.2 + wphase) * wsway * 0.6;',
      ].join('\n'),
    );
  };
  windMat._cached = true; // shared singleton — never disposed with a place
  return windMat;
}

// One write per frame drives the whole field. amp 0 → fully static (reduced-motion/low).
export function setWind(timeSec, amp) {
  windUniforms.uTime.value = timeSec;
  windUniforms.uWindAmp.value = amp;
}

// A wave runs out from here through every blade, flower and tree: each hops once as it
// passes. Where the field stands still (Low, or less motion) nothing happens.
export function cheer(x, z) {
  if (windUniforms.uWindAmp.value) windUniforms.uCheer.value.set(x, z, windUniforms.uTime.value);
}

const geoCache = new Map();

// cacheKey: pass a stable string to reuse geometry across instances (e.g. 'crab').
// Models with palette overrides (skins) should include the override in the key.
const GLASS = {
  'prop:lantern': [0xffdf8a, 0xf0b94f], 'prop:hatstall': [0xffdf8a], 'prop:bakeryBuilding': [0xbfe3f0], 'prop:pizzeriaBuilding': [0xbfe3f0],
};

export function buildVoxelMesh(model, opts = {}) {
  let geo;
  if (opts.cacheKey && geoCache.has(opts.cacheKey)) {
    geo = geoCache.get(opts.cacheKey);
  } else {
    geo = buildVoxelGeometry(model, opts);
    if (opts.cacheKey) {
      geo._cached = true; // shared across places — never dispose with a scene
      geoCache.set(opts.cacheKey, geo);
    }
  }
  const mesh = new THREE.Mesh(geo, voxelMaterial());
  if (/^prop:(palm|palmSmall|gemtree|bush|tree)$/.test(opts.cacheKey)) mesh.foliage = geo;
  mesh.evergreen = /^prop:palm/.test(opts.cacheKey); // a palm neither blossoms nor turns orange
  if (opts.cacheKey === 'prop:lantern') mesh.lamp = true; // charm.js lights the ground below
  mesh.glass = GLASS[opts.cacheKey];                      // and these colours, after dark
  mesh.snow = /^prop:(bakeryBuilding|pizzeriaBuilding|hatstall|stump|rockA)$/.test(opts.cacheKey); // climate.js, in winter
  mesh.castShadow = opts.castShadow !== false;
  mesh.receiveShadow = opts.receiveShadow === true;
  return mesh;
}

// A model from a rule: which colour stands at x, y, z? Nothing where the rule says nothing.
export const shape = (w, h, d, palette, rule) => ({ palette, layers: Array.from({ length: h }, (_, y) =>
  Array.from({ length: d }, (_, z) => Array.from({ length: w }, (_, x) => rule(x, y, z) || '.').join(''))) });

// Apply a palette override (e.g. monkey fur skins) producing a new model object.
export function withPalette(model, overrides) {
  return { palette: { ...model.palette, ...overrides }, layers: model.layers };
}
