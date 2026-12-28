// Painted ground for Medium and High. Low has plain tiles with sides of earth (`plainGround`).
//
// One small noise texture is calculated once and shared by the ground and the
// sea. A texture read costs a phone far less than noise in the shader. The
// same slow cloud shadow crosses land and water, so they read as one place.
//
// The floor stays ONE instanced draw. Two instance attributes describe a tile:
//   aEdge  +x, -x, +z, -z: how much higher that neighbour is (a soft shadow in
//          the corner), or -1 for open water (a sunlit rim)
//   aKind  0 turf with a lip over earth, 1 sand, 2 stone, 3 tilled soil or a room
// Colours still come from Place._floorColors, so tints, seasons and the paths
// the game lights up keep working.
import * as THREE from 'three';

const SIZE = 128;
let noise = null;

// Tileable value noise. Red holds large shapes, green fine grain.
export function noiseTexture() {
  if (noise) return noise;
  const lattice = (n, seed) => Array.from({ length: n * n }, (_, i) => {
    const s = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453;
    return s - Math.floor(s);
  });
  const layer = (n, seed) => {
    const grid = lattice(n, seed);
    return (x, y) => {
      const u = x / SIZE * n, v = y / SIZE * n;
      const i = Math.floor(u), j = Math.floor(v);
      const f = (u - i) ** 2 * (3 - 2 * (u - i)), g = (v - j) ** 2 * (3 - 2 * (v - j));
      const at = (a, b) => grid[(b % n) * n + a % n];
      return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
    };
  };
  const [a, b, c, d] = [layer(4, 1), layer(8, 2), layer(16, 3), layer(32, 4)];
  const data = new Uint8Array(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const i = (y * SIZE + x) * 4;
      data[i] = 255 * (a(x, y) * .5 + b(x, y) * .32 + c(x, y) * .18);
      data[i + 1] = 255 * (c(x, y) * .55 + d(x, y) * .45);
      data[i + 3] = 255;
    }
  }
  noise = new THREE.DataTexture(data, SIZE, SIZE);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = THREE.LinearFilter;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  noise._cached = true;
  return noise;
}

// Shared by the ground and the sea: x drifts the clouds, y is their strength.
export const clouds = { value: new THREE.Vector2(0, 0) };
export const CLOUD_GLSL = `
uniform sampler2D uNoise;
uniform vec2 uCloud;
float cloudShade(vec2 p) {
  return 1. - uCloud.y * smoothstep(.5, .64, texture2D(uNoise, p * .013 + vec2(uCloud.x, uCloud.x * .6)).r);
}`;

export function driftClouds(seconds, strength) {
  clouds.value.set(seconds * .0024 % 1000, strength);
}

const KINDS = { o: 3 };
export function groundAttributes(list, place, geo, { sand = false, dunes = false } = {}) {
  const edges = new Float32Array(list.length * 4);
  list.forEach(({ x, z, c }, i) => {
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz], k) => {
      const n = place.cellAt(x + dx, z + dz);
      edges[i * 4 + k] = n ? Math.min(1, Math.max(0, (n.h - c.h) * .75)) : place.indoors ? 0 : -1;
    });
  });
  geo.setAttribute('aEdge', new THREE.InstancedBufferAttribute(edges, 4));
  kindsOf(list, place, geo, { sand, dunes });
}
export function kindsOf(list, place, geo, { sand = false, dunes = false } = {}) {
  geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(Float32Array.from(list, ({ c }) => place.indoors ? 3
    : KINDS[c.ch] ?? (c.wild?.crop ? 3 : c.wild || c.scenery ? (dunes || c.alt ? 1 : 0) : c.h > 0 ? (place.lawns ? 0 : 2) : c.alt || sand ? 1 : 0)), 1));
}

// Low: the top of a tile stays as it is. Below the grass or the snow its sides turn to earth. That is
// worked out for the corners of a tile, so it costs a slow device nothing for each point of the picture.
export function plainGround() {
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute float aKind;\n' + shader.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
if (normal.y < .5 && aKind < 2.5) {
  float high = position.y + .5;
  vColor.rgb = aKind < .5 ? mix(vec3(.36, .175, .065), mix(vec3(.52, .28, .115), vColor.rgb, .2), high) : vColor.rgb * mix(.62, .9, high);
}`);
  };
  mat.customProgramCacheKey = () => 'plain-ground';
  return mat;
}

const VARY = `
varying vec3 vPlace;
varying vec3 vFace;
varying vec3 vTile;
varying vec4 vEdge;
varying float vKind;`;

const PAINT = `
vec4 nBig = texture2D(uNoise, vPlace.xz * .037);
vec4 nFine = texture2D(uNoise, vPlace.xz * .21);
vec3 paint = diffuseColor.rgb;
float turf = 1. - step(.5, vKind), room = step(2.5, vKind);
if (vFace.y > .5) {
  paint *= 1. + (1. - room) * ((nBig.r - .5) * .3 + (nFine.g - .5) * mix(.16, .34, turf));
  paint = mix(paint, paint * vec3(1.1, 1.06, .78), turf * smoothstep(.5, .72, nBig.r) * .55);
  vec4 off = vec4(.5 - vTile.x, .5 + vTile.x, .5 - vTile.z, .5 + vTile.z);
  vec4 near = smoothstep(.46, .0, off);
  float corner = dot(near * near, max(vEdge, 0.));
  paint *= 1. - .42 * min(corner, 1.);
  float rim = min(1., dot(smoothstep(.13, .05, off), max(-vEdge, 0.)));
  paint = mix(paint, paint * 1.16 + .035, rim * .75);
  float seam = min(min(off.x, off.y), min(off.z, off.w));
  paint *= 1. - .055 * smoothstep(.045, .012, seam) * (1. - rim);
} else {
  float along = vPlace.x + vPlace.z;
  float ragged = texture2D(uNoise, vec2(along * .33, .37)).g;
  float down = vTile.y;
  vec3 earth = mix(paint * .84, vec3(.40, .235, .125), turf);
  earth *= .88 + .3 * texture2D(uNoise, vec2(along * .12, vPlace.y * .7)).g;
  earth *= 1. - .16 * smoothstep(.44, .5, fract(down * 5.2 + ragged * .5)) * (1. - room);
  paint = mix(paint * .93, earth, (1. - room) * step(.075 + .15 * ragged * (.35 + turf), down));
  paint *= mix(1., .62, smoothstep(.0, -.2, vPlace.y) * (1. - room));
}
diffuseColor.rgb = paint * cloudShade(vPlace.xz);
`;

export function groundMaterial() {
  const mat = new THREE.MeshLambertMaterial();
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uNoise = { value: noiseTexture() };
    shader.uniforms.uCloud = clouds;
    shader.vertexShader = 'attribute vec4 aEdge;\nattribute float aKind;' + VARY + '\n' + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vPlace = (modelMatrix * instanceMatrix * vec4(position, 1.)).xyz;
vFace = normal;
vTile = vec3(position.x, (.5 - position.y) * instanceMatrix[1][1], position.z);
vEdge = aEdge;
vKind = aKind;`);
    shader.fragmentShader = VARY + CLOUD_GLSL + '\n' + shader.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + PAINT);
  };
  mat.customProgramCacheKey = () => 'ground';
  return mat;
}
