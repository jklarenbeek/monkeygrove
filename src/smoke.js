// Smoke above the chimneys of the island and embers above the campfire, on Medium and High
// (charm.js). One draw call: every puff knows its own path, and the graphics chip moves it.
// Whoever builds a chimney or a fire leaves its mouth on the mesh, in `puffs` or in `embers`.
import * as THREE from 'three';
import { reducedMotion } from './a11y.js';

const PUFFS = 6, EMBERS = 9;

export function mouths(root) {
  const found = [];
  root.updateMatrixWorld(true);
  const back = root.matrixWorld.clone().invert();
  root.traverse((o) => {
    for (const [list, fire] of [[o.puffs, 0], [o.embers, 1]]) {
      for (const [x, y, z] of list || []) found.push({ at: new THREE.Vector3(x, y, z).applyMatrix4(o.matrixWorld).applyMatrix4(back), fire });
    }
  });
  return found;
}

export function smoke(place) {
  const from = mouths(place.group);
  if (!from.length) return null;
  const at = [], way = [];
  from.forEach(({ at: p, fire }, i) => {
    const n = fire ? EMBERS : PUFFS;
    for (let k = 0; k < n; k++) {
      at.push(p.x, p.y, p.z);
      way.push((k + i * .37) / n, i * 1.7 + k * 2.4, fire);
    }
  });
  const box = new THREE.BoxGeometry(1, 1, 1), geo = new THREE.InstancedBufferGeometry();
  geo.setIndex(box.index);
  geo.setAttribute('position', box.attributes.position);
  geo.setAttribute('normal', box.attributes.normal);
  geo.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(at), 3));
  geo.setAttribute('way', new THREE.InstancedBufferAttribute(new Float32Array(way), 3)); // where in its life, its own turn, fire
  geo.instanceCount = at.length / 3;
  const mat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 }, dark: { value: 0 } },
    vertexShader: `attribute vec3 at; attribute vec3 way; uniform float time; uniform float dark; varying vec4 tint;
    void main() {
      float fire = way.z, t = fract(time * mix(.16, .55, fire) + way.x), s = sin(way.y + t * 5.);
      vec3 path = mix(vec3(.75 * t * t + s * .07, t * 1.7, -.3 * t * t), vec3(s * .24 * t, t * 1.3, cos(way.y * 3. + t * 4.) * .24 * t), fire);
      float size = mix(.12 + t * .24, .07 * (1. - t * .5), fire) * smoothstep(0., .12, t);
      float light = .8 + .2 * normal.y - .08 * normal.x;
      tint = mix(vec4(mix(vec3(.95, .95, .98), vec3(.36, .41, .56), dark) * light, .55 * (1. - t) * smoothstep(0., .15, t)), vec4(1., .62 - t * .3, .2 - t * .12, 1. - t * t), fire);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(at + path + position * size, 1.); }`,
    fragmentShader: `varying vec4 tint; void main() { gl_FragColor = tint;
      #include <colorspace_fragment>
    }`,
    transparent: true, depthWrite: false,
  });
  mat._owned = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  place.group.add(mesh);
  return {
    mesh,
    update(time, night) {
      mesh.visible = !reducedMotion();
      mat.uniforms.time.value = time;
      mat.uniforms.dark.value = night;
    },
  };
}
