// On the nights with fireworks the explorer, the pet and the nearest friends each hold a sparkler.
// Medium and High (charm.js): one draw for all the sticks and one for all the sparks. A spark follows
// from the time alone, so there is nothing to send but the tips. Small lights only: nothing flashes.
import * as THREE from 'three';
import { tagBloom } from './glow.js';

export const MOST = 5;             // sticks at the same time
const EACH = 36, LONG = .46;       // sparks around one stick; its length
const NEAR = 7;                    // friends further away keep their hands free

const sparks = () => {
  const geo = new THREE.InstancedBufferGeometry(), info = [];
  for (let stick = 0; stick < MOST; stick++) for (let i = 0; i < EACH; i++) info.push(stick, i, (i * .61803) % 1, (i * .75488 + stick * .37) % 1);
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.setAttribute('info', new THREE.InstancedBufferAttribute(new Float32Array(info), 4));
  geo.instanceCount = MOST * EACH;
  return geo;
};
const light = () => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uTip: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) } },
  vertexShader: `
    attribute vec4 info;
    uniform float uT; uniform vec4 uTip[${MOST}];
    varying vec2 vAt; varying vec3 vTint; varying float vGlow;
    float roll(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
    void main() {
      vec4 tip = uTip[int(info.x + .5)];
      vAt = position.xy;
      vec3 p = tip.xyz;
      float size;
      if (info.y < .5) { // the burning end itself
        size = .21; vGlow = tip.w * (.86 + .14 * sin(uT * 11. + info.x * 2.)); vTint = vec3(1., .86, .55);
      } else {
        float turn = uT * (1.5 + info.z) + info.w, t = fract(turn), seed = floor(turn) * 7. + info.y + info.x * 31.;
        float a = roll(seed) * 6.2832, h = roll(seed + .5) * 1.7 - .7, far = .42 + .4 * roll(seed + .9);
        p += vec3(cos(a) * sqrt(max(0., 1. - h * h)), h, sin(a) * sqrt(max(0., 1. - h * h))) * far * (1. - exp(-3.5 * t)) - vec3(0., .3 * t * t, 0.);
        size = .075 * (1. - t * .6); vGlow = tip.w * (1. - t * t);
        vTint = mix(vec3(1., .82, .42), vec3(1., .42, .12), t);
      }
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      gl_Position.xy += position.xy * size * vec2(projectionMatrix[0][0], projectionMatrix[1][1]) * step(.01, tip.w);
    }`,
  fragmentShader: `
    varying vec2 vAt; varying vec3 vTint; varying float vGlow;
    void main() {
      float far = 1. - min(1., length(vAt)), heart = smoothstep(.35, .75, far);
      // It covers a little of what is behind it, or its colour would drown in the snow.
      gl_FragColor = vec4((vTint * (far * far * .4 + heart * .8) + heart * .15) * vGlow, (far * far * .3 + heart * .7) * vGlow);
      #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
});

export function sparklers(place) {
  const held = [], box = new THREE.Box3(), part = new THREE.Box3(), at = new THREE.Matrix4(), tip = new THREE.Vector3(), lean = new THREE.Matrix4().makeRotationX(.35);
  let sticks = null, fire = null, look = 0, time = 0;
  // How far out the right hand is, beside whatever creature this is; the lantern is in the left one.
  const reach = body => {
    const { y } = body.rotation;
    body.rotation.y = 0;
    body.updateMatrixWorld(true);
    box.makeEmpty();
    for (const child of body.children.length ? body.children : [body]) if (!child.held) box.union(part.setFromObject(child));
    body.rotation.y = y;
    body.updateMatrixWorld(true);
    return box.isEmpty() ? .35 : Math.min(.62, (box.max.x - box.min.x) / 2 + .06);
  };
  const make = () => {
    const wood = new THREE.MeshBasicMaterial({ color: 0x8a6a4a });
    wood._owned = true;
    sticks = new THREE.InstancedMesh(new THREE.BoxGeometry(.035, LONG, .035).translate(0, LONG / 2, 0), wood, MOST);
    fire = new THREE.Mesh(sparks(), light());
    fire.material._owned = true;
    fire.renderOrder = 4;
    fire.userData.alive = true;
    for (const mesh of [sticks, fire]) { mesh.frustumCulled = false; mesh.held = true; }
    tagBloom(fire);
    place.group.add(sticks, fire);
  };
  const out = () => {
    for (const mesh of [sticks, fire]) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); }
    sticks.dispose();
    sticks = fire = null;
    held.length = 0;
  };
  // Who holds one now: first the explorer and the pet, then the friends who are near and awake.
  const choose = near => {
    const own = (place.heroes?.() || []).filter(who => who?.mesh && !who.carrying && !who.riding && !place.ride).map(who => who.mesh);
    const far = mesh => Math.hypot(mesh.position.x - near.x, mesh.position.z - near.z);
    const friends = (place.npcs || []).map(n => n.mesh).filter(mesh => mesh?.visible && Math.abs(mesh.rotation.x) < .2 && far(mesh) < NEAR).sort((a, b) => far(a) - far(b));
    return [...own, ...friends].slice(0, MOST);
  };
  return {
    held,
    get meshes() { return [sticks, fire]; },
    update(dt, near, on) {
      if (!on && !sticks) return;
      time += dt;
      if ((look -= dt) <= 0 || !on) {
        look = .6;
        const now = on && near ? choose(near) : [];
        for (const one of held) one.want = now.includes(one.body) ? 1 : 0;
        for (const body of now) if (held.length < MOST && !held.some(one => one.body === body)) held.push({ body, wide: reach(body), k: 0, want: 1 });
      }
      if (held.length && !sticks) make();
      if (!sticks) return;
      for (let i = held.length - 1; i >= 0; i--) {
        const one = held[i];
        one.k = Math.max(0, Math.min(1, one.k + (one.want ? dt * 1.6 : -dt * 2.5)));
        if (!one.k && !one.want) held.splice(i, 1);
      }
      if (!held.length && !on) return out();
      const { uT, uTip } = fire.material.uniforms;
      uT.value = time;
      for (let i = 0; i < MOST; i++) {
        const one = held[i];
        if (!one) { sticks.setMatrixAt(i, at.makeScale(0, 0, 0)); uTip.value[i].set(0, 0, 0, 0); continue; }
        const { position: p, rotation: r } = one.body, s = Math.sin(r.y), c = Math.cos(r.y), up = p.y + .36, out = one.wide, front = .2;
        at.makeRotationY(r.y).multiply(lean).scale(tip.setScalar(Math.max(.001, one.k))).setPosition(p.x + c * out + s * front, up, p.z - s * out + c * front);
        sticks.setMatrixAt(i, at);
        tip.set(0, LONG, 0).applyMatrix4(at);
        uTip.value[i].set(tip.x, tip.y, tip.z, one.k);
      }
      sticks.instanceMatrix.needsUpdate = true;
    },
  };
}
