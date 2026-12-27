// Fireworks for the nights around New Year and for a birthday (birthday.js). A rocket climbs, and a flower of light opens
// above the island: a ball, a ring, a heart, a star, a daisy or a number. No bangs and no flash.
// Everything a spark does follows from its age, so the graphics chip works it out alone:
// one draw for each rocket and nothing to send but the time.
import * as THREE from 'three';
import { tagBloom } from './glow.js';
import { audio } from './audio.js';

export const RISE = 1;          // seconds from the ground to the top
const LIFE = 2.3, TRAIL = 5, ROCKETS = 5;
const COLOURS = [[0xffb21f, 0xff4f7b], [0x25d8ff, 0xf4f0ff], [0xb263ff, 0xff7ad0], [0x55e86b, 0xffd84a], [0xff7a2e, 0xffe08a]];

// Drawn flat, facing the camera, which always looks from the same side.
const across = new THREE.Vector3(1, 0, -1).normalize();
const upward = new THREE.Vector3(0, 1, 0).projectOnPlane(new THREE.Vector3(1, 1.15, 1).normalize()).normalize();
const flat = (n, draw) => Array.from({ length: n }, (_, i) => {
  const [x, y] = draw(i / n * Math.PI * 2, i / n);
  return across.clone().multiplyScalar(x).addScaledVector(upward, y);
});
const ball = (n, size) => Array.from({ length: n }, (_, i) => {
  const h = 1 - 2 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(1 - h * h);
  return new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r).multiplyScalar(size);
});
// Three dots wide, five dots high.
const DIGITS = ['####.##.##.####', '.#.##..#..#.###', '###..#####..###', '###..####..####', '#.##.####..#..#', '####..###..####', '####..####.####', '###..#..#.#..#.', '####.#####.####', '####.####..####'];
// The new year, already on the last evening of the old one.
export const newYear = (now = new Date()) => now.getFullYear() + Number(now.getMonth() === 11);
// A number in sparks: one on every dot and one between two dots.
export function numberDots(number) {
  const dots = [], digits = [...String(number)];
  const lit = (d, x, y) => x < 3 && y < 5 && DIGITS[d][y * 3 + x] === '#';
  digits.forEach((d, i) => {
    const left = (i - (digits.length - 1) / 2) * 4.4 - 1;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) if (lit(d, x, y)) {
      dots.push([left + x, 2 - y]);
      if (lit(d, x + 1, y)) dots.push([left + x + .5, 2 - y]);
      if (lit(d, x, y + 1)) dots.push([left + x, 1.5 - y]);
    }
  });
  return dots;
}
// Each shape: what opens outside and what opens inside, in the second colour.
const SHAPES = {
  ball: () => [ball(60, 1), ball(26, .5)],
  ring: () => [flat(40, a => [Math.cos(a), Math.sin(a) * .45]), ball(30, .5)],
  heart: () => [flat(52, a => [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]), ball(16, .3)],
  star: () => [flat(60, (a, k) => {
    const arm = k * 10, i = Math.floor(arm), f = arm - i;
    const corner = j => { const r = j % 2 ? .42 : 1.05, t = j * Math.PI / 5; return [Math.sin(t) * r, Math.cos(t) * r]; };
    const [x, y] = corner(i), [u, v] = corner(i + 1);
    return [x + (u - x) * f, y + (v - y) * f];
  }), ball(16, .28)],
  number: n => {
    const size = n < 100 ? 1.5 : 1; // an age is short, so it may be larger than a year
    return [numberDots(n).map(([x, y]) => flat(1, () => [x * .165 * size, y * .2 * size])[0]), []];
  },
  daisy: () => [flat(66, a => { const r = .5 + .5 * Math.abs(Math.cos(a * 3)); return [Math.sin(a) * r, Math.cos(a) * r]; }), ball(20, .28)],
};
export const shapes = Object.keys(SHAPES);

// One small square for every spark and for each piece of its tail.
const [SPARK, ROCKET, SHINE, SMOKE] = [0, 1, 2, 3];
export function sparks(name, number = newYear()) {
  const dir = [], info = [], trail = name === 'number' ? 2 : TRAIL; // a number has to stay sharp
  const add = (d, second, kind, lag, own) => { dir.push(d.x, d.y, d.z); info.push(second, kind, lag, own); };
  // A number is there to be read: smoke behind it, or it is lost against the balloon and the snow.
  if (name === 'number') add(across, 0, SMOKE, 0, 0);
  SHAPES[name](number).forEach((side, second) => side.forEach((d, i) => {
    for (let lag = 0; lag < trail; lag++) add(d, second, SPARK, lag, (i * .618) % 1);
  }));
  for (let lag = 0; lag < 12; lag++) add(across, 1, ROCKET, lag, 0);
  if (name !== 'number') add(across, 0, SHINE, 0, 0);
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('dir', new THREE.InstancedBufferAttribute(new Float32Array(dir), 3));
  geo.setAttribute('info', new THREE.InstancedBufferAttribute(new Float32Array(info), 4));
  geo.instanceCount = info.length / 4;
  return geo;
}

const material = () => {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uFrom: { value: new THREE.Vector3() }, uAt: { value: new THREE.Vector3() }, uOne: { value: new THREE.Color() }, uTwo: { value: new THREE.Color() } },
    vertexShader: `
      attribute vec3 dir; attribute vec4 info;
      uniform float uT; uniform vec3 uFrom, uAt, uOne, uTwo;
      varying vec2 vAt; varying vec3 vTint; varying float vGlow, vSmoke;
      void main() {
        float second = info.x, kind = info.y, lag = info.z, own = info.w, size, t;
        vec3 p;
        vAt = position.xy;
        vSmoke = 0.;
        vTint = mix(uOne, uTwo, second);
        if (kind < .5) {
          t = uT - ${RISE.toFixed(2)} - lag * .055;
          float age = clamp(t / ${LIFE.toFixed(2)}, 0., 1.);
          p = uAt + dir * 2.05 * (1. - exp(-2.6 * max(t, 0.))) - vec3(0., .34 * t * t, 0.);
          float twinkle = mix(1., .6 + .4 * sin(t * 8. + own * 40.), smoothstep(.45, .7, age));
          // Close together at first, so they begin dim: a flower opens, it never flashes.
          vGlow = smoothstep(0., .55, t) * (1. - age * age) * twinkle * (1. - lag * .19);
          size = .17 * (1. - lag * .13) * (1. - age * .4);
        } else if (kind < 1.5) {
          t = uT - lag * .035;
          float k = clamp(t / ${RISE.toFixed(2)}, 0., 1.);
          p = mix(uFrom, uAt, 1. - (1. - k) * (1. - k)) + dir * sin(t * 13.) * .05 * (1. - k);
          vGlow = step(0., t) * (1. - smoothstep(.85, 1., k)) * (1. - lag / 12.);
          vTint = vec3(1., .8, .42);
          size = .17 * (1. - lag * .05);
        } else if (kind > 2.5) {
          t = uT - ${RISE.toFixed(2)};
          p = uAt - vec3(0., .34 * t * t, 0.);
          vGlow = vSmoke = .66 * smoothstep(0., .7, t) * (1. - smoothstep(.7, 1., t / ${LIFE.toFixed(2)}));
          size = 5.2;
        } else {
          t = uT - ${RISE.toFixed(2)};
          p = uAt;
          vGlow = -.13 * smoothstep(0., .6, t) * (1. - smoothstep(.6, ${LIFE.toFixed(2)}, t));
          size = 3.4;
        }
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
        gl_Position.xy += position.xy * vec2(1., kind > 2.5 ? .42 : 1.) * size * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * step(.001, abs(vGlow));
      }`,
    fragmentShader: `
      varying vec2 vAt; varying vec3 vTint; varying float vGlow, vSmoke;
      void main() {
        float far = 1. - min(1., length(vAt)), soft = far * far;
        // The shine around a flower only adds light. A spark also covers what is behind it,
        // or its colour would drown in the snow.
        if (vSmoke > 0.) gl_FragColor = vec4(vec3(.012, .02, .06) * vSmoke, 1.) * smoothstep(0., .8, far) * vec4(1., 1., 1., vSmoke);
        else if (vGlow < 0.) gl_FragColor = vec4(vTint * soft * -vGlow, 0.);
        else {
          float heart = smoothstep(.42, .78, far);
          gl_FragColor = vec4((vTint * (soft * .3 + heart * .75) + heart * .06) * vGlow, (soft * .25 + heart * .75) * vGlow);
        }
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  mat._owned = true;
  return mat;
};

// Made once and shared by every rocket and every visit.
const forms = {};

// `number` is what one of the rockets writes.
export function fireworks(place, most = ROCKETS, number = newYear()) {
  const sky = [];
  let wait = 1.2, turn = shapes.indexOf('number');
  const rocket = () => {
    const free = sky.find(r => r.t > RISE + LIFE + .3);
    if (free || sky.length >= most) return free;
    const mesh = new THREE.Mesh(forms.ball ??= sparks('ball'), material());
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    mesh.userData.alive = true;
    tagBloom(mesh);
    place.group.add(mesh);
    sky.push({ mesh, t: Infinity, heard: true });
    return sky.at(-1);
  };
  // From the ground or the sea at (x, z), straight up.
  const launch = (x, z, { ground = 0, high = 4.2, heard = false } = {}) => {
    const r = rocket();
    if (!r) return false;
    const name = shapes[turn++ % shapes.length], { uFrom, uAt, uOne, uTwo } = r.mesh.material.uniforms;
    const [one, two] = COLOURS[name === 'number' ? 0 : Math.floor(Math.random() * COLOURS.length)];
    r.mesh.geometry = forms[name === 'number' ? number : name] ??= sparks(name, number);
    uFrom.value.set(x, ground, z);
    uAt.value.set(x, high, z);
    uOne.value.set(one);
    uTwo.value.set(two);
    r.t = 0;
    r.heard = !heard;
    return true;
  };
  return {
    launch,
    get flying() { return sky.filter(r => r.mesh.visible).length; },
    update(dt, near, on) {
      wait -= dt;
      if (on && near && wait <= 0) {
        wait = 1.5 + Math.random() * 2;
        // Measured on the screen, not on the ground: above the child, left or right.
        const wide = typeof innerWidth === 'number' && innerWidth > innerHeight ? 9 : 3.6;
        const written = shapes[turn % shapes.length] === 'number'; // straight above the child, or a part falls off the screen
        const side = written ? 0 : (Math.random() - .5) * wide * .7, back = written ? 1.2 : Math.random() * 1.2;
        launch(near.x + side - back, near.z - side - back, { high: (near.y || 0) + (written ? 4.4 : 3.6 + Math.random() * .8) });
      }
      for (const r of sky) {
        r.t += dt;
        r.mesh.visible = r.t < RISE + LIFE + .3;
        r.mesh.material.uniforms.uT.value = r.t;
        if (!r.heard && r.t > RISE) { r.heard = true; audio.sfx('sparkle'); }
      }
    },
  };
}
