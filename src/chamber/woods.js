// The trees and the wheat of the wild land (land.js says where). Trees are part of the
// map, so they stand on every quality tier. One batch per kind and island: whatever is
// out of sight costs nothing.
import * as THREE from 'three';
import { PROPS } from '../models.js';
import { buildVoxelMesh, windMaterial } from '../voxel.js';
import { landAt, noise } from './land.js';

const round = (size, radii, pick) => radii.map((r, y) => Array.from({ length: size }, (_, z) => Array.from({ length: size }, (_, x) => {
  const m = (size - 1) / 2, far = Math.hypot(x - m, z - m);
  return r < 0 ? (far < .5 ? 'T' : '.') : far <= r ? pick(x, y, z) : '.';
}).join('')));
const leafy = (x, y, z) => ((x * 3 + y * 5 + z * 7) % 4 ? 'L' : 'l');
const fruity = (x, y, z) => ((x * 5 + y * 3 + z * 11) % 7 ? leafy(x, y, z) : 'Y');
const KINDS = {
  oak: { h: 1.55, model: { palette: { T: '#8a5a38', L: '#4aa84c', l: '#62bd58' }, layers: round(5, [-1, -1, 1.5, 2.3, 2.3, 1.5], leafy) } },
  birch: { h: 1.75, model: { palette: { T: '#efe9dc', L: '#7cc455', l: '#96d468' }, layers: round(5, [-1, -1, -1, 1.5, 1.5, 1.5, 1], leafy) } },
  fruit: { h: 1.25, model: { palette: { T: '#8a5a38', L: '#55b04a', l: '#6fc45c', Y: '#ffd451' }, layers: round(5, [-1, -1, 2.3, 2.3, 1.5], fruity) } },
  blossom: { h: 1.45, model: { palette: { T: '#7d5143', L: '#ff9fc0', l: '#ffc3d8' }, layers: round(5, [-1, -1, 1.5, 2.3, 2.3, 1], leafy) } },
  pine: { h: 1.95, evergreen: true, model: { palette: { T: '#7d5138', L: '#2f8f5a', l: '#3fa268' }, layers: round(5, [-1, 2.3, 2.3, 1.5, 1.5, 1, 1, 0], leafy) } },
  palm: { h: 1.6, evergreen: true, key: 'prop:palm', model: PROPS.palm },
  wheat: { h: .42, flat: true, model: { palette: { T: '#d9a83f', L: '#f4c95d' }, layers: [0, 1, 2].map(y => Array.from({ length: 7 }, (_, z) =>
    Array.from({ length: 7 }, (_, x) => ((x + z * 3) % 2 ? '.' : (x * 5 + z * 3) % 7 < 4 - y ? (y ? 'L' : 'T') : '.')).join(''))) } },
};
const THEMES = { tide: ['palm'], garden: ['fruit'], stump: ['oak', 'birch'], vines: ['oak', 'birch'] };

// `eye` is where the explorer stands on the screen. Leaves in front of them step aside.
const eye = { value: new THREE.Vector4(0, 0, 0, 0) };
let bark = null;
function woodMaterial() {
  if (bark) return bark;
  bark = windMaterial().clone();
  const sway = windMaterial().onBeforeCompile;
  bark.onBeforeCompile = (shader) => {
    sway(shader);
    shader.uniforms.uEye = eye;
    // The instance colour does not tint. Red says how alive the tree is, green how light.
    shader.vertexShader = 'varying vec2 vLife;\n' + shader.vertexShader
      .replace('#include <color_vertex>', 'vColor = vec3(1.);\nvColor *= color;\nvLife = instanceColor.rg;');
    shader.fragmentShader = 'varying vec2 vLife;\nuniform vec4 uEye;\n' + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
if (uEye.w > 0. && gl_FragCoord.z < uEye.z) {
  float away = distance(gl_FragCoord.xy, uEye.xy) / uEye.w;
  float grain = fract(52.98 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584))));
  if (grain < .82 * (1. - smoothstep(.55, 1., away))) discard;
}
float grey = dot(diffuseColor.rgb, vec3(.3, .59, .11));
diffuseColor.rgb = mix(vec3(grey) * .7 + diffuseColor.rgb * .3 + .07, diffuseColor.rgb, vLife.x) * vLife.y;`);
  };
  bark.customProgramCacheKey = () => 'woods';
  bark._cached = true;
  return bark;
}

export function plantWoods(place, { board } = {}) {
  const batches = new Map(), wild = place.theme === 'hub' && !board;
  place.cells.forEach((row, z) => row.forEach((cell, x) => {
    if (!cell?.wild?.tree && !cell?.wild?.crop) return;
    const land = wild ? landAt(x, z) : { id: place.theme, trees: THEMES[place.theme] || THEMES.stump };
    const kind = cell.wild.crop ? 'wheat' : land.trees[noise(x, z, 6, 8) > .5 ? land.trees.length - 1 : 0];
    const key = land.id + ':' + kind;
    if (!batches.has(key)) batches.set(key, { kind, spots: [] });
    batches.get(key).spots.push({ x, z, cell });
  }));
  if (!batches.size) return null;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), size = new THREE.Vector3(), colour = new THREE.Color();
  const all = [];
  for (const { kind, spots } of batches.values()) {
    const { model, h, key, evergreen, flat } = KINDS[kind];
    const geo = buildVoxelMesh(model, { cacheKey: key || 'wood:' + kind }).geometry;
    const mesh = new THREE.InstancedMesh(geo, woodMaterial(), spots.length);
    mesh.castShadow = !flat;
    mesh.receiveShadow = false;
    mesh.foliage = geo;
    mesh.evergreen = evergreen || flat;
    mesh.straw = flat;
    place.group.add(mesh);
    all.push({ kind, mesh, spots, unit: h / model.layers.length, layers: model.layers.length, flat, wide: flat ? 1 / 7 : 0 });
  }
  // A young wood is small and pale. It grows up while the island comes back to life.
  function wake() {
    for (const { mesh, spots, unit, flat, wide } of all) {
      spots.forEach(({ x, z, cell }, i) => {
        const life = cell.life ?? 1, a = noise(x, z, 1.3, 9), b = noise(x, z, 1.7, 10);
        const s = unit * (flat ? 1 : (.62 + .38 * life) * (.84 + .4 * a));
        q.setFromAxisAngle(up, flat ? 0 : Math.floor(b * 4) * Math.PI / 2 + (a - .5) * .5);
        const p = place.worldPos(x, z);
        if (!flat) { p.x += (a - .5) * .3; p.z += (b - .5) * .3; }
        mesh.setMatrixAt(i, m.compose(p, q, size.set(wide || s, s * (flat ? .8 + .4 * a : .9 + .25 * b), wide || s)));
        mesh.setColorAt(i, colour.setRGB(life, .9 + .2 * b, 0, THREE.LinearSRGBColorSpace));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
  wake();
  const at = new THREE.Vector3(), box = new THREE.Vector2();
  let known = false;
  place.addEntity({ update() {
    const me = wild && !place.flight && place.playerAt?.(), { camera, renderer } = place.world;
    eye.value.w = 0;
    if (!me || !camera || !renderer) { known = false; return; }
    const to = place.worldPos(me.x, me.z, .45);
    if (known) at.lerp(to, .2); else at.copy(to);
    known = true;
    const p = to.copy(at).project(camera);
    renderer.getDrawingBufferSize(box);
    const tall = 1.25 * camera.projectionMatrix.elements[5] * box.y / 2;
    eye.value.set((p.x + 1) / 2 * box.x, (p.y + 1) / 2 * box.y, (p.z + 1) / 2 - .004, tall);
  } });
  // Everything that a finger can shake (rustle.js).
  return { wake, trees: all.filter(wood => !wood.flat) };
}
