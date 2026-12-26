// A star falls now and then on a clear night: in the drawn sky of the villages (grove/sculptor.js)
// and mirrored in the open sea of the island (charm.js), on Medium and High. It keeps its own time,
// so nobody has to call it. With calm motion the sky stays still.
import * as THREE from 'three';
import { reducedMotion } from './a11y.js';

const FALL = 1.3; // seconds
const dice = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// Where the star of this moment is: `k` runs from 0 to 1 and is -1 when none falls. Each one has
// its own place between -1 and 1.
export function starAt(seconds, every, late = 0) {
  const turn = Math.floor((seconds + late) / every), k = ((seconds + late) - turn * every - every / 2) / FALL;
  return { k: k >= 0 && k < 1 ? k : -1, x: dice(turn) * 2 - 1, y: dice(turn + .5) * 2 - 1 };
}

// Falls along the x of the mesh, somewhere in a field of `wide` by `high`.
export function fallingStar(parent, { wide, high, path, long, thick = .12, every = 23, late = 0 }) {
  const geo = new THREE.PlaneGeometry(1, 1).translate(-.5, 0, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { k: { value: -1 }, at: { value: new THREE.Vector2() }, size: { value: new THREE.Vector3(long, thick, path) } },
    vertexShader: `uniform float k; uniform vec2 at; uniform vec3 size; varying vec2 part; void main() {
      part = vec2(position.x + 1., position.y * 2.);
      vec2 p = at + vec2(position.x * size.x * min(1., k * 3.) + (k - .5) * size.z, position.y * size.y);
      gl_Position = k < 0. ? vec4(2., 2., 2., 1.) : projectionMatrix * modelViewMatrix * vec4(p, 0., 1.); }`,
    fragmentShader: `uniform float k; varying vec2 part; void main() {
      float edge = 1. - abs(part.y), head = smoothstep(.93, 1., part.x);
      float light = (part.x * part.x * .7 + head * .5) * edge * sin(k * 3.1416);
      gl_FragColor = vec4(mix(vec3(.45, .7, 1.), vec3(1., .98, .84), part.x) * light, 1.); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  mat._owned = true;
  const mesh = new THREE.Mesh(geo, mat), { k, at } = mat.uniforms;
  mesh.frustumCulled = false;
  mesh.onBeforeRender = () => {
    const star = starAt(performance.now() / 1000, every, late);
    k.value = reducedMotion() ? -1 : star.k;
    at.value.set(star.x * wide / 2, star.y * high / 2);
  };
  parent.add(mesh);
  return mesh;
}
