// The small wonders of the island: lamplight after dark, footprints, a sea that
// answers a finger and a whale that comes to look. Loaded after the scene, on
// Medium and High only. Nothing here is a task, a reward or a tap target of the
// lesson: it never touches a cell, a score, a save or the random numbers of a game.
import * as THREE from 'three';
import { GFX } from './gfx.js';
import { reducedMotion } from './a11y.js';
import { islandDay } from './seasons.js';
import { audio } from './audio.js';
import { buildVoxelMesh } from './voxel.js';
import { noiseTexture } from './ground.js';
import { tagBloom } from './glow.js';
import { snowmen } from './snowmen.js';
import { playthings } from './playthings.js';
import { festiveTree } from './festivetree.js';

const SEA = -.2;
const up = new THREE.Vector3(0, 1, 0);

// ---------- lamplight ----------

// Every lantern and every small warm light already stands somewhere in the scene.
// Collect them once and lay one pool of light under each, all in a single draw.
function findLamps(root, doorways = []) {
  const found = [], p = new THREE.Vector3();
  const add = (x, y, z) => {
    if (found.length < 72 && !found.some(q => Math.hypot(q.x - x, q.z - z) < .95)) found.push(new THREE.Vector3(x, y, z));
  };
  root.updateMatrixWorld(true);
  for (const { x, y, z } of doorways) add(x, y, z);
  root.traverse((o) => {
    if (o.lamp) { o.getWorldPosition(p); add(p.x, p.y, p.z); }
    for (const at of o.lights || []) { p.copy(at).applyMatrix4(o.matrixWorld); add(p.x, p.y, p.z); }
  });
  return found;
}

// Windows and lanterns that light up: the sides of a house that have the colour of its
// glass, a hair in front of the real ones. Also returns where light falls out on the street.
export function findGlass(root) {
  const position = [], doorways = [], hit = new THREE.Color();
  const p = new THREE.Vector3(), n = new THREE.Vector3(), turn = new THREE.Matrix3();
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!o.glass || !o.geometry?.index) return;
    const { index, attributes: { position: at, normal, color } } = o.geometry;
    const kinds = o.glass.map(hex => new THREE.Color(hex));
    // The corners of a wall are painted darker, so only the hue counts.
    const glass = i => {
      hit.fromBufferAttribute(color, i);
      return kinds.some(k => { const s = hit.r / k.r; return s > .3 && Math.abs(hit.g - k.g * s) < .012 && Math.abs(hit.b - k.b * s) < .012; });
    };
    const middle = new THREE.Vector3(), before = position.length;
    turn.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < index.count; i += 3) {
      const face = [0, 1, 2].map(k => index.getX(i + k));
      if (Math.abs(normal.getY(face[0])) > .5 || !face.every(glass)) continue;
      n.fromBufferAttribute(normal, face[0]).applyMatrix3(turn).normalize();
      for (const v of face) {
        p.fromBufferAttribute(at, v).applyMatrix4(o.matrixWorld).addScaledVector(n, .006);
        position.push(p.x, p.y, p.z);
        middle.add(p).addScaledVector(n, .45);
      }
    }
    const corners = (position.length - before) / 3;
    if (corners && !o.lamp) doorways.push(middle.divideScalar(corners));
  });
  return { position, doorways };
}

function windows(place, position) {
  if (!position.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  const mat = new THREE.MeshBasicMaterial({ color: 0xffc65c, transparent: true, opacity: 0, depthWrite: false, fog: false });
  mat._owned = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  tagBloom(mesh);
  place.group.add(mesh);
  return {
    update(level) {
      mat.opacity += (level * .92 - mat.opacity) * .04;
      mesh.visible = mat.opacity > .01;
    },
  };
}

// The lighthouse looks around after dark: two soft beams that turn once in twenty seconds.
function beacon(place) {
  let lamp = null;
  place.group.traverse(o => { if (o.beacon) lamp = o; });
  if (!lamp) return null;
  const LONG = 10, WIDE = 3, at = [], ray = [];
  for (const s of [-1, 1]) for (const side of [-1, 1]) {
    at.push(0, 0, 0, s * LONG, 0, 0, s * LONG, 0, side * WIDE);
    ray.push(0, 0, 1, 0, 1, 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(ray, 2));
  // Bright at the lamp, gone at the far end and along both edges.
  const mat = new THREE.ShaderMaterial({
    uniforms: { level: { value: 0 } },
    vertexShader: 'varying vec2 ray; void main() { ray = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float level; varying vec2 ray; void main() {
      float side = 1. - ray.y / max(ray.x, .001), far = 1. - ray.x;
      gl_FragColor = vec4(vec3(1., .8, .46) * level * far * far * side * side * (3. - 2. * side), 1.); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  mat._owned = true;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  lamp.getWorldPosition(mesh.position).y += lamp.beacon;
  place.group.add(mesh);
  return {
    update(time, level) {
      const glow = mat.uniforms.level;
      glow.value += (level * .8 - glow.value) * .04;
      mesh.visible = glow.value > .01;
      mesh.rotation.y = reducedMotion() ? .6 : time * Math.PI / 10;
    },
  };
}

function lamplight(place, doorways) {
  const lamps = findLamps(place.group, doorways);
  if (!lamps.length) return null;
  const mat = new THREE.ShaderMaterial({
    uniforms: { level: { value: 0 }, time: { value: 0 } },
    vertexShader: `varying vec2 at; varying float phase; void main() {
      at = uv * 2. - 1.; phase = instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2];
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float level; uniform float time; varying vec2 at; varying float phase; void main() {
      float r = 1. - min(1., length(at));
      float flame = .93 + .07 * sin(time * 2.1 + phase);
      gl_FragColor = vec4(vec3(1., .62, .26) * r * r * level * flame, 1.); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  mat._owned = true;
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const pools = new THREE.InstancedMesh(geo, mat, lamps.length);
  const m = new THREE.Matrix4();
  lamps.forEach((p, i) => {
    const cell = place.cellAt(Math.round(p.x + place.size.w / 2 - .5), Math.round(p.z + place.size.d / 2 - .5));
    const ground = cell ? cell.h * .45 : SEA;
    m.makeScale(3.9, 1, 3.9).setPosition(p.x, ground + .035, p.z);
    pools.setMatrixAt(i, m);
  });
  pools.frustumCulled = false;
  pools.renderOrder = 1;
  pools.visible = false;
  place.group.add(pools);
  return {
    update(time, night) {
      mat.uniforms.level.value += (night * .8 - mat.uniforms.level.value) * .04;
      mat.uniforms.time.value = reducedMotion() ? 0 : time;
      pools.visible = mat.uniforms.level.value > .01;
    },
  };
}

// ---------- footprints ----------

// Little prints in sand and snow. They fade like the real ones.
function footprints(place) {
  const MAX = 26, LIFE = 9;
  const geo = new THREE.PlaneGeometry(.13, .19).rotateX(-Math.PI / 2);
  geo.setAttribute('born', new THREE.InstancedBufferAttribute(new Float32Array(MAX * 2).fill(-100), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { now: { value: 0 }, ink: { value: new THREE.Color(0x7d5a3a) } },
    vertexShader: `attribute float born; uniform float now; varying vec2 at; varying float age; void main() {
      at = uv * 2. - 1.; age = (now - born) / ${LIFE.toFixed(1)};
      gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform vec3 ink; varying vec2 at; varying float age; void main() {
      if (age > 1. || age < 0.) discard;
      gl_FragColor = vec4(ink, (1. - smoothstep(.55, 1., length(at))) * .46 * (1. - age)); }`,
    transparent: true, depthWrite: false,
  });
  mat._owned = true;
  const prints = new THREE.InstancedMesh(geo, mat, MAX * 2);
  prints.frustumCulled = false;
  prints.count = MAX * 2;
  place.group.add(prints);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1), p = new THREE.Vector3();
  let n = 0, last = null;
  return {
    step(cell, x, z, now) {
      // Beaches and the sandy terraces hold a print, turf only under snow, planks and rooms never.
      const planks = cell && (cell.ch === 'V' || cell.ch === 'X');
      const sandy = cell && (cell.alt || (cell.h > 0 && !cell.wild) || cell.ch === 'o' || place.theme === 'tide' || place.theme === 'stump');
      const snow = place.season === 'winter' && !sandy && (place.lawns || cell?.wild); // the board of a lesson is swept
      const from = last;
      last = { x, z };
      if (!cell || planks || place.indoors || !(snow || sandy) || !from) return;
      const dx = x - from.x, dz = z - from.z;
      if (!dx && !dz) return;
      mat.uniforms.ink.value.setHex(place.season === 'winter' ? 0x6f86a3 : 0x7d5a3a);
      const turn = Math.atan2(dx, dz), at = place.worldPos(x, z);
      q.setFromAxisAngle(up, turn);
      for (const side of [-1, 1]) {
        p.set(at.x + Math.cos(turn) * .13 * side - Math.sin(turn) * .08 * side, at.y + .012, at.z - Math.sin(turn) * .13 * side - Math.cos(turn) * .08 * side);
        prints.setMatrixAt(n, m.compose(p, q, one));
        geo.attributes.born.setX(n, now);
        n = (n + 1) % (MAX * 2);
      }
      prints.instanceMatrix.needsUpdate = true;
      geo.attributes.born.needsUpdate = true;
    },
    update(now) { mat.uniforms.now.value = now; },
  };
}

// ---------- rings on the water ----------

function rings(place) {
  const MAX = 10, live = [];
  const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  geo.setAttribute('age', new THREE.InstancedBufferAttribute(new Float32Array(MAX).fill(2), 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: `attribute float age; varying vec2 at; varying float k; void main() {
      at = uv * 2. - 1.; k = age; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 at; varying float k; void main() {
      float r = length(at), a = 0.;
      for (int i = 0; i < 3; i++) { float at2 = k * 1.05 - float(i) * .2; a += step(0., at2) * (1. - smoothstep(.0, .05, abs(r - at2))); }
      gl_FragColor = vec4(vec3(.93, 1., 1.), a * (1. - k) * .8 * step(r, 1.)); }`,
    transparent: true, depthWrite: false,
  });
  mat._owned = true;
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  place.group.add(mesh);
  const m = new THREE.Matrix4();
  let n = 0;
  return {
    add(x, z, size = 1.5, life = 1.7) {
      mesh.setMatrixAt(n, m.makeScale(size, 1, size).setPosition(x, SEA + .045, z));
      mesh.instanceMatrix.needsUpdate = true;
      live[n] = { t: 0, life };
      n = (n + 1) % MAX;
    },
    update(dt) {
      let busy = false;
      live.forEach((r, i) => {
        if (!r || r.t > r.life) return;
        r.t += dt; busy = true;
        geo.attributes.age.setX(i, r.t / r.life);
      });
      mesh.visible = busy;
      if (busy) geo.attributes.age.needsUpdate = true;
    },
  };
}

// ---------- the whale ----------

const WHALE = {
  palette: { b: '#3fb4d6', d: '#2790bf', l: '#7bd3e6', w: '#e8f1f4', e: '#1d2433', p: '#f2a7b5' },
  layers: [
    ['...wwwwww......', '..wwwwwwwww....', '..wwwwwwwwww...', '..wwwwwwwww....', '...wwwwww......'],
    ['..dwwwwwwd.....', '.dwwwwwwwwdd...', '.wwwwwwwwwwddd.', '.dwwwwwwwwdd...', '..dwwwwwwd.....'],
    ['..bebbbbbb.....', '.bpbbbbbbbbb...', '.bbbbbbbbbbbbdd', '.bpbbbbbbbbb...', '..bebbbbbb.....'],
    ['...bbbbbb......', '..bbbbbbbbb..dd', '..bbbbbbbbbbbd.', '..bbbbbbbbb..dd', '...bbbbbb......'],
    ['...............', '...lbbbbb...ddd', '...lldlbbb..d..', '...lbbbbb...ddd', '...............'],
  ],
};

function fountain(place, body) {
  const N = 90;
  const drops = new THREE.InstancedMesh(new THREE.BoxGeometry(.085, .085, .085), new THREE.MeshBasicMaterial({ toneMapped: false }), N);
  drops.material._owned = true;
  drops.frustumCulled = false;
  drops.visible = false;
  const white = new THREE.Color(0xf2fdff);
  for (let i = 0; i < N; i++) drops.setColorAt(i, white);
  place.group.add(drops);
  const parts = [];
  const m = new THREE.Matrix4(), colour = new THREE.Color();
  return {
    blow(big) {
      const n = big ? 70 : 34;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, out = Math.random() * (big ? 1.1 : .65);
        parts.push({ x: body.position.x, y: body.position.y + .75, z: body.position.z, vx: Math.cos(a) * out, vz: Math.sin(a) * out,
          vy: (big ? 4.4 : 3.1) + Math.random() * 1.5, wait: Math.random() * .7, hue: big ? i / n : -1 });
      }
      parts.splice(0, Math.max(0, parts.length - N));
      audio.sfx('splash');
    },
    update(dt) {
      let n = 0;
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        if (p.wait > 0) { p.wait -= dt; continue; }
        p.vy -= 7 * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < SEA) { parts.splice(i, 1); continue; }
        drops.setMatrixAt(n, m.makeTranslation(p.x, p.y, p.z));
        drops.setColorAt(n++, p.hue < 0 ? white : colour.setHSL(p.hue, .85, .72));
      }
      drops.count = n;
      drops.visible = n > 0;
      if (n) { drops.instanceMatrix.needsUpdate = true; drops.instanceColor.needsUpdate = true; }
    },
  };
}

function rainbow(place, body) {
  const arc = new THREE.Mesh(new THREE.RingGeometry(.95, 1.5, 40, 1, 0, Math.PI), new THREE.ShaderMaterial({
    uniforms: { level: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float level; varying vec2 at; void main() {
      float k = (1.5 - length(at)) / .55;
      vec3 c = clamp(abs(mod(k * 4.6 + vec3(0., 4., 2.), 6.) - 3.) - 1., 0., 1.);
      float side = smoothstep(.0, .35, at.y);
      gl_FragColor = vec4(mix(vec3(1.), c, .72), level * side * .62 * smoothstep(0., .14, k) * smoothstep(1., .86, k)); }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  }));
  arc.material._owned = true;
  arc.visible = false;
  arc.rotation.y = Math.PI / 4;
  arc.renderOrder = 3;
  arc.scale.setScalar(1.25);
  place.group.add(arc);
  return {
    // `left` counts down from 3.4 seconds.
    update(left) {
      arc.visible = left > 0;
      if (!arc.visible) return;
      arc.material.uniforms.level.value = Math.min(1, left, (3.4 - left) * 2);
      arc.position.set(body.position.x, SEA + .35, body.position.z);
    },
  };
}

// A shy visitor in open water, in the colours of little Nori from Moon Bay. It surfaces, blows a fountain and dives. A tap
// near it earns a big one, with a rainbow. It waits outside every lesson.
function whale(place, ring) {
  const mesh = buildVoxelMesh(WHALE, { cacheKey: 'charm:whale', castShadow: false });
  const half = Math.max(place.size.w, place.size.d) / 2;
  const body = new THREE.Group();
  mesh.scale.setScalar(.155);
  body.add(mesh);
  body.visible = false;
  place.group.add(body);
  const spout = fountain(place, body), arc = rainbow(place, body);
  let state = 'away', t = 0, wait = 7 + Math.random() * 9, heading = 0, joy = 0, blown = false;

  const open = (x, z, room) => {
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const gx = Math.floor(x + Math.cos(a) * room + place.size.w / 2), gz = Math.floor(z + Math.sin(a) * room + place.size.d / 2);
      if (place.cellAt(gx, gz)) return false;
    }
    return !place.cellAt(Math.floor(x + place.size.w / 2), Math.floor(z + place.size.d / 2));
  };
  // Look for deep water the child can see from where they stand.
  function spot(near) {
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * Math.PI * 2, r = 4 + Math.random() * 7;
      const x = near.x + Math.cos(a) * r, z = near.z + Math.sin(a) * r;
      if (Math.abs(x) < half + 5 && Math.abs(z) < half + 5 && open(x, z, 2) && open(x, z, 1.1)) return { x, z };
    }
    return null;
  }
  return {
    // True when the tap was meant for the whale.
    greet(x, z) {
      if (state === 'away' || Math.hypot(body.position.x - x, body.position.z - z) > 2.3) return false;
      if (joy <= 0) { joy = 3.4; t = Math.min(t, 3.2); blown = true; spout.blow(true); ring.add(body.position.x, body.position.z, 4.4, 2.2); }
      return true;
    },
    get state() { return state; },
    come(near) { wait = 0; this.near = near; },
    at: body.position,
    update(dt, near) {
      spout.update(dt);
      joy = Math.max(0, joy - dt);
      arc.update(joy);
      if (state === 'away') {
        wait -= dt;
        if (wait > 0 || reducedMotion()) return;
        const at = near && spot(near);
        if (!at) { wait = 6; return; }
        state = 'up'; t = 0; blown = false;
        heading = Math.random() * Math.PI * 2;
        body.position.set(at.x, SEA - 1.3, at.z);
        body.visible = true;
        return;
      }
      t += dt;
      const rise = Math.min(1, t / 1.5), fall = Math.max(0, Math.min(1, (t - 8) / 1.7));
      const e = rise * rise * (3 - 2 * rise) - fall * fall * (3 - 2 * fall);
      heading += dt * .1;
      body.position.x += Math.cos(heading) * dt * .16;
      body.position.z -= Math.sin(heading) * dt * .16;
      body.position.y = SEA - 1.15 + e * .93 + Math.sin(t * 1.7) * .045 + (joy > 2.6 ? Math.sin((3.4 - joy) / .8 * Math.PI) * .5 : 0);
      // The model looks towards -x.
      body.rotation.set(0, heading + Math.PI, fall * .5 - (1 - rise) * .35);
      if (t > 1 && !blown) { blown = true; spout.blow(false); ring.add(body.position.x, body.position.z, 3.2, 2); }
      if (Math.floor(t * .8) !== Math.floor((t - dt) * .8) && t < 8) ring.add(body.position.x, body.position.z, 2.6, 1.9);
      if (t > 9.8) { state = 'away'; body.visible = false; wait = 26 + Math.random() * 30; }
    },
  };
}

// ---------- fireworks ----------

// Nights around New Year. No bangs, no flash: slow flowers of light.
export function festiveNight(date = new Date()) {
  // The island day turns at 05:00, so just after midnight it is still the old year.
  const year = date.getFullYear(), day = islandDay(date);
  return [[year - 1, 11, 31], [year, 0, 1], [year, 11, 31]].some(([y, m, d]) => day === islandDay(new Date(y, m, d, 12)));
}

function fireworks(place) {
  const N = 300, sparks = [];
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(.19, .19, .19), new THREE.MeshBasicMaterial({ toneMapped: false, fog: false }), N);
  mesh.material._owned = true;
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.setColorAt(0, new THREE.Color());
  place.group.add(mesh);
  const m = new THREE.Matrix4(), c = new THREE.Color(), s = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Quaternion();
  let wait = 1.5;
  return {
    update(dt, near, on) {
      wait -= dt;
      if (on && near && wait <= 0 && !reducedMotion()) {
        wait = 1.4 + Math.random() * 2.2;
        // Measured on the screen, not on the ground: a little above the child, left or right.
        const side = (Math.random() - .5) * 6, back = Math.random() * 2.4;
        const x = near.x + side * .7 - back, z = near.z - side * .7 - back, y = 2.6 + Math.random();
        const hue = Math.random(), n = 90;
        for (let i = 0; i < n; i++) {
          const h = 1 - 2 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(1 - h * h), v = (i % 3 ? 3.6 : 2.1) + Math.random() * .3;
          sparks.push({ x, y, z, vx: Math.cos(a) * r * v, vy: h * v, vz: Math.sin(a) * r * v, t: 0, hue: (hue + (i % 3 ? 0 : .14)) % 1 });
        }
        sparks.splice(0, Math.max(0, sparks.length - N));
      }
      let n = 0;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const k = sparks[i];
        k.t += dt / 1.9;
        if (k.t >= 1) { sparks.splice(i, 1); continue; }
        const drag = Math.exp(-1.7 * dt);
        k.vx *= drag; k.vy = k.vy * drag - .9 * dt; k.vz *= drag;
        k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
        mesh.setMatrixAt(n, m.compose(p.set(k.x, k.y, k.z), q, s.setScalar(1 - k.t * k.t)));
        mesh.setColorAt(n++, c.setHSL(k.hue, 1, .74 - k.t * .16));
      }
      mesh.count = n;
      mesh.visible = n > 0;
      if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
    },
  };
}

// ---------- together ----------

export function attachCharm(place) {
  noiseTexture();
  const { position, doorways } = findGlass(place.group);
  const lamps = lamplight(place, doorways);
  const glass = windows(place, position), beam = beacon(place);
  const prints = footprints(place);
  const ring = place.water && !place.indoors ? rings(place) : null;
  // Company for the walk over the island only. A lesson keeps its sea quiet.
  const outdoors = ring && place.landmarks !== undefined;
  const friend = outdoors ? whale(place, ring) : null;
  const sky = outdoors ? fireworks(place) : null;
  const snow = outdoors ? snowmen(place) : null;
  const toys = outdoors ? playthings(place) : null, tree = outdoors ? festiveTree(place) : null;
  let time = 0, was = null;
  return {
    whale: friend,
    snow,
    toys,
    tree,
    update(dtMs) {
      const dt = Math.min(.05, dtMs / 1000);
      time += dt;
      const night = place.night || 0;
      const at = place.playerAt?.();
      const near = at && place.worldPos(at.x, at.z);
      lamps?.update(time, place.lamp || 0);
      glass?.update(place.lamp || 0);
      beam?.update(time, place.lamp || 0);
      prints.update(time);
      snow?.update(dt);
      toys?.update(dt);
      tree?.update(dt, time, night);
      ring?.update(dt);
      const calm = !place.routine || (!place.routine.shelter && place.routine.weather !== 'fog');
      if (friend && (calm || friend.state !== 'away')) friend.update(dt, near);
      sky?.update(dt, near, night > .5 && calm && (place.festive ?? festiveNight()));
    },
    react(type, { x, z } = {}) {
      if (type !== 'player-hop') return;
      if (!reducedMotion() && GFX.ambientScale > .5) prints.step(place.cellAt(x, z), x, z, time);
      snow?.step(x, z, was);
      toys?.step(x, z, was);
      tree?.step(x, z);
      was = { x, z };
    },
    // A finger on open water. Returns true when the sea answered.
    touch(x, z) {
      if (!ring || place.cellAt(Math.floor(x + place.size.w / 2), Math.floor(z + place.size.d / 2))) return false;
      if (friend?.greet(x, z)) return true;
      ring.add(x, z, 1.7);
      audio.sfx('splash');
      return true;
    },
  };
}
