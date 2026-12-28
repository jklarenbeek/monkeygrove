// Water surface. This file stays in the first-load chunk.
//
// Two quality paths:
//   'flat'     — ONE picture of the sea, painted when the place is built, with
//                a gentle bob (low tier). No light, no blending, no spawns.
//   'animated' — ONE stylized shader plane: a shore-distance field baked from
//                the island's real footprint drives a shallow→deep gradient and
//                an animated foam band hugging the coast; low-frequency vertex
//                waves and drifting procedural highlights live entirely in the
//                shader. Playful sprite moments (ripples, fish shadows,
//                bubbles) stay in the lazy-loaded waterfx.js chunk.
//
// The shader's clock is GLOBAL (module epoch), not per-scene: rebuilding a
// place resumes the exact same phase, so the water never visibly "resets"
// between hub, chambers, and shops.
import * as THREE from 'three';
import { CLOUD_GLSL, clouds, noiseTexture } from './ground.js';
import { DRAIN_GLSL, drain } from './drain.js';

// One clock for every water surface of the session (see header).
const EPOCH = (typeof performance !== 'undefined' && performance.now)
  ? performance.now() : 0;
function waterTime() {
  return (((typeof performance !== 'undefined' && performance.now)
    ? performance.now() : 0) - EPOCH) / 1000;
}

// Per-world water personality.
export const WATER_TINT = {
  hub: { shallow: 0x5fd6d2, deep: 0x1c80bd, foam: 1.0 },
  tide: { shallow: 0x66dcdc, deep: 0x1a7cc0, foam: 1.15 },
  garden: { shallow: 0x64d8c2, deep: 0x1d86b0, foam: 0.9 },
  stump: { shallow: 0x74d8c6, deep: 0x2288ac, foam: 1.0 },
  vines: { shallow: 0x7ccdec, deep: 0x4a83cc, foam: 0.9 },
};

// Bake the island's shore-distance field into a small one-channel texture:
// 0 under/at land, rising to 1 in open water (normalized by MAX_SHORE_DIST
// world units). The fragment shader reads it for the depth gradient and the
// foam band, so the foam hugs the REAL coastline, coves and all.
//
// The field covers the board plus a margin. Everything outside reads "deep".
// Two passes of a distance transform fill it, so the cost follows the texture
// and not the number of tiles. The big island gets about five samples a tile.
const MAX_SHORE_DIST = 5;
const SHORE_MARGIN = 6;
// The island is built again after every lesson, nearly always with the same coast. So the last
// fields are kept, each with the shape of its land. The small land of a lesson is quickly measured,
// and would push the island out.
const coasts = [], LARGE = 2000;
export function shoreField(place, detail = 5, most = 320) {
  const { w, d } = place.size, land = new Uint8Array(w * d);
  if (land.length < LARGE) return measureShore(place, detail, most);
  for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) land[z * w + x] = place.cellAt(x, z) ? 1 : 0;
  const known = coasts.find(c => c.w === w && c.detail === detail && c.most === most && c.land.length === land.length && c.land.every((v, i) => v === land[i]));
  if (known) return known.field;
  const field = measureShore(place, detail, most);
  coasts.unshift({ w, detail, most, land, field });
  coasts.length = Math.min(coasts.length, 2);
  return field;
}
function measureShore(place, detail, most) {
  const { w, d } = place.size;
  const span = Math.max(w, d) + SHORE_MARGIN * 2;
  const n = Math.min(most, Math.max(96, Math.round(span * detail)));
  const step = span / n, FAR = 1e6;
  const field = new Float32Array(n * n);
  // Several points lie in one tile, so every tile is asked for once.
  for (let iz = 0, last; iz < n; iz++) {
    const z = Math.floor((iz + .5) * step - span / 2 + d / 2);
    if (z === last) { field.copyWithin(iz * n, iz * n - n, iz * n); continue; }
    last = z;
    const row = field.subarray(iz * n, iz * n + n);
    for (let ix = 0, tile, land; ix < n; ix++) {
      const x = Math.floor((ix + .5) * step - span / 2 + w / 2);
      if (x !== tile) { tile = x; land = place.cellAt(x, z) ? 0 : FAR; }
      row[ix] = land;
    }
  }
  // Exact squared distance, one axis at a time (Felzenszwalb and Huttenlocher).
  const line = new Float64Array(n), v = new Int32Array(n), edge = new Float64Array(n + 1);
  const sweep = (start, stride) => {
    for (let i = 0; i < n; i++) line[i] = field[start + i * stride];
    let k = 0;
    v[0] = 0; edge[0] = -Infinity; edge[1] = Infinity;
    for (let q = 1; q < n; q++) {
      let s;
      do {
        const p = v[k];
        s = ((line[q] + q * q) - (line[p] + p * p)) / (2 * q - 2 * p);
      } while (s <= edge[k] && --k > -1);
      v[++k] = q; edge[k] = s; edge[k + 1] = Infinity;
    }
    k = 0;
    for (let q = 0; q < n; q++) {
      while (edge[k + 1] < q) k++;
      field[start + q * stride] = (q - v[k]) ** 2 + line[v[k]];
    }
  };
  for (let x = 0; x < n; x++) sweep(x, n);
  for (let y = 0; y < n; y++) sweep(y * n, 1);
  const data = new Uint8Array(n * n);
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.min(255, Math.round(Math.max(0, Math.sqrt(field[i]) - .5) * step / MAX_SHORE_DIST * 255));
  }
  return { data, n, span };
}

function smooth(data, n, format) {
  const tex = new THREE.DataTexture(data, n, n, format, THREE.UnsignedByteType);
  tex.unpackAlignment = 1;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function bakeShoreField(place) {
  const { data, n, span } = shoreField(place);
  return { tex: smooth(data, n, THREE.RedFormat), span };
}

// The sea of a slow device: painted once, with a bright shore and a line of foam, then drawn as
// a single picture without any light on it. Lighter than the two sheets of water it replaced.
function paintedSurface(place, span, theme) {
  const field = shoreField(place, 4, 256), { n, span: wide } = field;
  const map = smooth((field.painted ??= {})[theme] ??= painted(field, theme), n, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map });
  mat._owned = true;
  // Beyond the picture its last pixels go on: open sea.
  const geo = new THREE.PlaneGeometry(span, span), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - .5) * span / wide + .5, .5 - (uv.getY(i) - .5) * span / wide);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -.22;
  return mesh;
}
function painted({ data, n }, theme) {
  const tint = WATER_TINT[theme] || WATER_TINT.hub;
  const pixels = new Uint32Array(n * n), c = new THREE.Color(), colors = new Uint32Array(256);
  const [shallow, deep, foam] = [tint.shallow, tint.deep, 0xf2fdff].map(hex => new THREE.Color(hex));
  const step = THREE.MathUtils.smoothstep;
  for (let d = 0; d < 256; d++) { // every distance from the shore has one colour
    const far = d / 255, wash = 1 - step(far, .018, .055), ring = step(far, .1, .125) * (1 - step(far, .125, .15));
    c.copy(shallow).lerp(deep, step(far, 0, .8)).lerp(foam, Math.min(1, wash * .75 + ring * .2) * tint.foam * .85).convertLinearToSRGB();
    colors[d] = (255 << 24 | Math.round(c.b * 255) << 16 | Math.round(c.g * 255) << 8 | Math.round(c.r * 255)) >>> 0;
  }
  for (let i = 0; i < data.length; i++) pixels[i] = colors[data[i]];
  return new Uint8Array(pixels.buffer);
}

const WATER_VERT = /* glsl */`
#include <fog_pars_vertex>
uniform float uTime;
uniform float uWave;
uniform float uLean;
varying vec2 vXZ;
varying vec3 vPath;
void main() {
  // PlaneGeometry local (x, y) maps to world (x, -z) after the -90° X tilt.
  vXZ = vec2(position.x, -position.y);
  vec3 p = position;
  float w1 = sin(vXZ.x * 0.9 + uTime * 1.05) * cos(vXZ.y * 0.7 + uTime * 0.8);
  float w2 = sin((vXZ.x - vXZ.y) * 0.45 + uTime * 0.55);
  p.z += (w1 * 0.6 + w2 * 0.4) * uWave;
  vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  // How far to the right of the viewer, and how far ahead. Who looks straight down has no
  // ahead, and sees no path.
  vec2 ahead = -vec2(viewMatrix[0][2], viewMatrix[2][2]);
  float level = length(ahead);
  ahead /= max(level, .001);
  vec2 from = (modelMatrix * vec4(position, 1.)).xz - cameraPosition.xz;
  vPath.y = dot(from, ahead);
  vPath.x = dot(from, vec2(-ahead.y, ahead.x)) - uLean * vPath.y;
  vPath.z = smoothstep(.2, .5, level);
  #include <fog_vertex>
}
`;

// All movement comes from sliding one shared noise texture (ground.js). The sea
// reads it six times, which even a modest phone can afford over a full screen.
const WATER_FRAG = CLOUD_GLSL + DRAIN_GLSL + /* glsl */`
#include <fog_pars_fragment>
uniform float uTime;
uniform float uSpan;
uniform float uMotion;
uniform float uFoam;
uniform float uNight;
uniform float uAurora;
uniform vec3 uShallow;
uniform vec3 uDeep;
uniform vec3 uFoamColor;
uniform vec3 uMood;
uniform vec3 uFoamMood;
uniform vec3 uGlint;
uniform sampler2D uShore;
varying vec2 vXZ;
varying vec3 vPath;

void main() {
  float t = uTime * uMotion;
  float d = texture2D(uShore, vXZ / uSpan + .5).r;
  vec2 swell = texture2D(uNoise, vXZ * .031 + vec2(t * .005, t * .0035)).rg;
  vec2 chop = texture2D(uNoise, vXZ * .083 - vec2(t * .008, -t * .006)).rg;

  float depth = smoothstep(.0, .78, d + (swell.r - .5) * .22 * smoothstep(.0, .2, d));
  vec3 col = mix(uShallow, uDeep, depth);
  col *= .93 + .28 * (swell.r * .55 + chop.r * .45 - .22);

  vec2 bent = vXZ * .115 + (chop - .5) * .11;
  float a = texture2D(uNoise, bent + vec2(t * .009, t * .006)).r;
  float b = texture2D(uNoise, bent * 1.37 - vec2(t * .007, -t * .010) + .43).r;
  float web = 1. - smoothstep(.0, .075, abs(a - b));
  col += web * web * mix(.17, .035, depth) * (1. - .6 * uNight) * vec3(.8, 1., .92);

  float wobble = (chop.g - .5) * .035;
  float shore = 1. - smoothstep(.012, .042 + wobble, d);
  float roll = fract(d * 4.6 + t * .085 + swell.g * .5);
  float line = smoothstep(.0, .09, roll) * smoothstep(.24, .09, roll);
  float wave = line * smoothstep(.36, .58, chop.g + swell.r * .22) * (1. - smoothstep(.06, .5, d));

  float spark = texture2D(uNoise, vXZ * vec2(.36, .5) + vec2(t * .021, -t * .016)).g;
  col += smoothstep(.76, .82, spark) * smoothstep(.54, .66, chop.g) * .42 * depth * (1. - uNight);

  if (uNight > .01) {
    vec2 cell = floor(vXZ * .8), at = fract(vXZ * .8) - .5;
    vec2 h = fract(sin(vec2(dot(cell, vec2(127.1, 311.7)), dot(cell, vec2(269.5, 183.3)))) * 43758.5453);
    float star = (1. - smoothstep(.0, .075, length(at - (h - .5) * .7))) * step(.8, h.x);
    col += star * uNight * depth * (.45 + .45 * sin(t * (1. + h.y) + h.x * 40.)) * vec3(1., .95, .74);
  }

  col *= uMood;
  // Northern lights above a winter night, mirrored in the open sea: slow curtains across the
  // picture, green at the hem and violet above, broken by the small waves.
  if (uAurora > .01) {
    vec2 q = vec2(vXZ.x - vXZ.y, vXZ.x + vXZ.y) * .7071;
    float bend = texture2D(uNoise, vec2(q.x * .011 + t * .0021, t * .0014)).r;
    float high = -q.y * .062 + (bend - .5) * 3.4 + (chop.r - .5) * .1 + t * .004, k = fract(high);
    float rays = texture2D(uNoise, vec2(q.x * .13 + bend * .8 - t * .006, floor(high) * .37 + t * .004)).g;
    float veil = smoothstep(.0, .07, k) * pow(1. - k, 2.) * smoothstep(.2, .72, rays + .12);
    col *= 1. - .45 * uAurora * depth;
    col += mix(vec3(.1, 1.05, .5), vec3(.6, .22, 1.), smoothstep(.12, .6, k)) * veil * uAurora * depth * 1.25;
  }
  col = mix(col, uFoamColor * uFoamMood, clamp(shore * .85 + wave * .6, 0., 1.) * min(uFoam, 1.15) * .82);
  // A low sun or the moon lays a glittering path on the water. As on a real sea it always
  // runs towards the one who looks, and travels along.
  if (uGlint.r + uGlint.b > .01) {
    float wide = vPath.x / (1.2 + .07 * max(vPath.y, 0.));
    float path = exp(-wide * wide) * vPath.z * smoothstep(.04, .4, d);
    if (path > .02) {
      float dash = texture2D(uNoise, vPath.xy * vec2(.055, .21) + vec2(t * .006, t * .013)).g;
      col += uGlint * path * (.07 + .95 * smoothstep(.62 - .14 * path, .74 - .12 * path, dash * .72 + chop.r * .28));
    }
  }

  gl_FragColor = vec4(drained(col * (1. - (1. - cloudShade(vXZ)) * .7), vXZ), 1.);
  #include <fog_fragment>
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

function shaderSurface(place, span, theme, reduced) {
  const tint = WATER_TINT[theme] || WATER_TINT.hub;
  const field = bakeShoreField(place);
  const mat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERT,
    fragmentShader: WATER_FRAG,
    uniforms: {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: { value: waterTime() },
      uSpan: { value: field.span },
      uNoise: { value: noiseTexture() },
      uCloud: clouds,
      uDrain: drain,
      uNight: { value: 0 },
      uAurora: { value: 0 },
      uMotion: { value: reduced ? 0 : 1 },
      uWave: { value: reduced ? 0 : 0.035 },
      uFoam: { value: tint.foam },
      uShallow: { value: new THREE.Color(tint.shallow) },
      uDeep: { value: new THREE.Color(tint.deep) },
      uFoamColor: { value: new THREE.Color(0xf2fdff) },
      uMood: { value: new THREE.Vector3(1, 1, 1) },
      uFoamMood: { value: new THREE.Vector3(1, 1, 1) },
      uGlint: { value: new THREE.Vector3() },
      uLean: { value: 0 },
      uShore: { value: field.tex },
    },
    fog: true,
  });
  mat._owned = true;
  // The mesh reaches well past the shore field so its straight edge sits out in
  // the fog/horizon instead of cutting across the visible sea. Beyond the field
  // the clamped texture reads "deep" everywhere, which is exactly right.
  const geo = new THREE.PlaneGeometry(span * 1.8, span * 1.8, 56, 56);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = -0.22;
  return mesh;
}

export function createWaterSurface(place, { size, quality, theme = 'hub' } = {}) {
  const group = new THREE.Group();
  const span = Math.max(size.w, size.d, 26) * 3; // a small island lies in the same wide sea
  const lifeAnchors = [];
  let t = 0;
  let fx = null;
  let disposed = false;
  let surface;

  if (quality === 'still') {
    // Reduced motion: the same painted sea, holding its breath.
    surface = shaderSurface(place, span, theme, true);
    group.add(surface);
  } else if (quality === 'animated') {
    surface = shaderSurface(place, span, theme, false);
    group.add(surface);
    import('./waterfx.js').then((mod) => {
      if (disposed) return;
      fx = mod.attachWaterEffects(place, { group, surface, theme, lifeAnchors });
    }).catch(() => {});
  } else {
    surface = paintedSurface(place, span, theme);
    group.add(surface);
  }

  return {
    group,
    surface,
    lifeAnchors,
    update(dtMs) {
      t += dtMs / 1000;
      if (surface.material.isShaderMaterial) {
        surface.material.uniforms.uTime.value = waterTime();
      } else {
        surface.position.y = -0.22 + Math.sin(t * 1.11) * 0.02;
      }
      fx?.update?.(dtMs);
    },
    // per-chamber mood: a subtle multiplier over the theme tint (see world.js DAYLIGHT)
    // White foam may have a softer colour of its own.
    setMood(rgb, foam = rgb) {
      if (surface.material.map && rgb) surface.material.color.setRGB(rgb.r ?? 1, rgb.g ?? 1, rgb.b ?? 1);
      if (surface.material.isShaderMaterial && rgb) {
        surface.material.uniforms.uMood.value.set(rgb.r ?? 1, rgb.g ?? 1, rgb.b ?? 1);
        surface.material.uniforms.uFoamMood.value.set(foam.r ?? 1, foam.g ?? 1, foam.b ?? 1);
      }
    },
    // How far the night has fallen (0..1): the stars come out in the sea. In winter the
    // northern lights come with them.
    setNight(level, aurora = 0) {
      if (!surface.material.isShaderMaterial) return;
      surface.material.uniforms.uNight.value = level;
      surface.material.uniforms.uAurora.value = aurora;
    },
    // The path of light on the water: its colour (black is none) and how far it leans.
    setGlint(color, lean) {
      if (!surface.material.isShaderMaterial) return;
      surface.material.uniforms.uGlint.value.set(color.r, color.g, color.b);
      surface.material.uniforms.uLean.value = lean;
    },
    react(type, payload) { fx?.react?.(type, payload); },
    dispose() {
      disposed = true;
      fx?.dispose?.();
      if (surface.material.isShaderMaterial) surface.material.uniforms.uShore.value?.dispose?.();
    },
    spawnShoreRipple(anchor, opts) { fx?.spawnShoreRipple?.(anchor, opts); },
    spawnFishShadow(anchor, opts) { fx?.spawnFishShadow?.(anchor, opts); },
    spawnBubble(anchor, opts) { fx?.spawnBubble?.(anchor, opts); },
    spawnSparkle(anchor, opts) { fx?.spawnSparkle?.(anchor, opts); },
  };
}
