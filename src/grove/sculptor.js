// The shore shares the island's voxel models and Lambert material. A batch
// merges the solid blocks of one moving part into a single draw call.
import * as T from 'three';
import { buildVoxelMesh, folkLight, voxelMaterial, warmth } from '../voxel.js';
import { PROPS } from '../models/props.js';
import { GFX } from '../gfx.js';
import { reducedMotion } from '../a11y.js';
import { fallingStar } from '../fallingstar.js';

function starField(b, horizon, z, glow) {
  for (let i = 0; i < 177; i++) {
    const x = (i * 13.485 % 36) - 18, y = horizon + .9 + (i * 9.813 % 18);
    b.box(0xfffccc, x, y, z, .055, .061, .07);
    if (i % 7 === 0) {
      b.box(0xfff4b4, x, y, z, .18, .042, .07);
      b.box(0xfff4b4, x, y, z, .044, .24, .07);
    }
  }
  const mesh = b.finish();
  mesh.material = mesh.material.clone();
  mesh.material.transparent = true;
  mesh.material.depthWrite = false;
  mesh.lights = curtains(mesh, horizon, z, glow);
  if (glow === undefined) mesh.bow = rainbowOf(mesh.parent, horizon, z - .5); // not behind a sum
  mesh.shine = (p, fixedLight) => {
    mesh.material.opacity = fixedLight ? Number(fixedLight === 'night') : p.stars;
    mesh.visible = mesh.material.opacity > 0;
    mesh.bow?.shine(fixedLight ? 0 : p.rainbow);
    mesh.lights.shine(fixedLight || GFX.tier === 'low' ? 0 : p.aurora);
  };
  mesh.dispose = () => [mesh.material, mesh.lights, mesh.bow].forEach(part => part?.dispose());
  return mesh;
}

// Northern lights in the sky of a clear winter night, as the open sea mirrors them (water.js): slow
// curtains with rays, green at the hem and violet above. On Medium and High.
function curtains(sky, horizon, z, glow = 1) {
  const geo = new T.PlaneGeometry(46, 15);
  const mat = new T.ShaderMaterial({
    uniforms: { level: { value: 0 }, time: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { at = vec2(position.x, uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float level; uniform float time; varying vec2 at;
    vec3 veil(float x, float t, float foot, float tall) {
      float bend = sin(x * .23 + t * .11) * .6 + sin(x * .61 - t * .07) * .28 + sin(x * 1.3 + t * .16) * .1;
      float k = (at.y - foot - bend * .11) / tall;
      float rays = .62 + .24 * sin(x * 2.9 + bend * 5. - t * .32) + .14 * sin(x * 7.3 - bend * 3. + t * .21);
      float far = .55 + .45 * sin(x * .17 - t * .05 + foot * 9.);
      return mix(vec3(.12, .95, .5), vec3(.55, .25, .95), smoothstep(.1, .7, k))
        * smoothstep(0., .1, k) * pow(max(0., 1. - k), 1.8) * rays * far;
    }
    void main() {
      vec3 c = veil(at.x, time, .13, .34) * .85 + veil(at.x * .8 + 9., time * .8 + 40., .3, .5) * .6;
      gl_FragColor = vec4(c * level * smoothstep(1., .85, at.y), 1.); }`,
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.position.set(0, horizon + 7.5, z - .3);
  mesh.visible = false;
  mesh.onBeforeRender = () => { if (!reducedMotion()) mat.uniforms.time.value = performance.now() / 1000 % 7200; };
  sky.add(mesh);
  const star = fallingStar(sky, { wide: 9, high: 3, path: 5, long: 3, thick: .14 });
  star.position.set(0, horizon + 5, z + .1);
  star.rotation.z = -2.6; // from the upper right down to the left
  return {
    shine(level = 0) {
      star.visible = GFX.tier !== 'low' && glow === 1; // nothing moves behind a sum
      mat.uniforms.level.value = level * glow;
      mesh.visible = level > .01;
    },
    dispose() { for (const o of [mesh, star]) { o.geometry.dispose(); o.material.dispose(); } },
  };
}

// A rainbow over the water after the rain: broad, soft and still. On Medium and High.
function rainbowOf(sky, horizon, z) {
  const mat = new T.ShaderMaterial({
    uniforms: { bright: { value: 0 } },
    vertexShader: 'varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float bright; varying vec2 at;
    vec3 band(float k) { return clamp(vec3(abs(k * 6. - 3.) - 1., 2. - abs(k * 6. - 2.), 2. - abs(k * 6. - 4.)), 0., 1.); }
    void main() {
      float k = (length(at + vec2(0., 4.4)) - 8.4) / 1.3, soft = smoothstep(0., .16, k) * smoothstep(1., .84, k);
      vec3 c = mix(band(clamp(.76 - k, 0., .76)), vec3(1.), .22);
      gl_FragColor = vec4(c, soft * bright * .5 * smoothstep(0., 2., at.y)); }`,
    transparent: true, depthWrite: false,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(20, 10).translate(0, 5, 0), mat);
  mesh.position.set(-3, horizon, z);
  mesh.visible = false;
  sky.add(mesh);
  return {
    shine(level = 0) {
      mat.uniforms.bright.value = level;
      mesh.visible = level > 0 && GFX.tier !== 'low';
    },
    dispose() { mesh.geometry.dispose(); mat.dispose(); },
  };
}

function prop(parent, id, x, y, z, height, yaw = 0) {
  const model = PROPS[id];
  const mesh = buildVoxelMesh(model, { cacheKey: 'prop:' + id });
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(height / model.layers.length);
  mesh.rotation.y = yaw;
  parent.add(mesh);
  return mesh;
}

// The small warm boxes that glow are lamps. charm.js lays light under them at night.
const isLamp = (hex, w, h) => h > .1 && h < .36 && w < .36 && hex >> 16 > 0xf0 && (hex >> 8 & 255) > 0xc8 && (hex & 255) < 0xa8;

function panesOf(position) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xffcf70, transparent: true, depthWrite: false, toneMapped: false }));
  mesh.visible = false;
  return mesh;
}
function shine(mesh, level) {
  mesh.material.opacity = level;
  mesh.visible = level > 0;
}
const blue = new T.Color(0x2b8fc4);
function paintSky({ parent, geo, colours, sea }, p) {
  const field = geo.attributes.color;
  // The sea keeps some blue under a low sun, and its deep never goes grey or black.
  const water = p.sea.clone().lerp(blue, .45 * (p.low || 0));
  const near = p.deep.clone().lerp(water, .3 * (p.low || 0) + .3 * (p.night || 0));
  const sky = sea ? [water, water, near, near]
    : colours.length === 6 ? [p.sky, p.sky, p.rim, water, near, near] : [p.sky, p.sky, p.rim, p.rim];
  sky.forEach((c, i) => {
    for (const j of [0, 1]) field.setXYZ(i * 2 + j, c.r, c.g, c.b);
  });
  field.needsUpdate = true;
  let sun, hemi;
  for (const light of parent.children) {
    if (light.isDirectionalLight) (sun = light).color.copy(p.sun);
    if (light.isHemisphereLight) (hemi = light).color.copy(p.fill);
  }
  if (!sun || !hemi) return;
  const own = warmth({ sun, hemi }, p.lamp, new T.Color()); // only in this picture
  parent.onBeforeRender = () => folkLight.copy(own);
  parent.onAfterRender = () => folkLight.setScalar(1);
}
const turf = new T.Color();
function mow({ field, places, sample, much }, p) {
  turf.copy(sample);
  if (p.season !== 'summer') turf.lerp(new T.Color(p.grass), much);
  for (const i of places) field.setXYZ(i, turf.r, turf.g, turf.b);
  field.needsUpdate = true;
}
// The lines of the waves: a low sun lays gold on two in three of them.
const gold = new T.Color(0xffd9a0), line = new T.Color();
function waveLines({ geometry }, count) {
  const field = geometry.attributes.color;
  return { field, source: field.array.slice(0, count * 72) };
}
function gild({ field, source }, { low = 0 }) {
  for (let i = 0; i < source.length / 3; i++) {
    line.fromArray(source, i * 3).lerp(gold, Math.floor(i / 24) % 3 ? low * .9 : 0); // 24 corners to a line
    field.setXYZ(i, line.r, line.g, line.b);
  }
  field.needsUpdate = true;
}
const evening = new T.Color(0xffc4a0), dark = new T.Color(0x40578a);
function tint({ mesh, much, sleeps }, { low = 0, night = 0 }) {
  mesh.material.color.setHex(0xffffff).lerp(evening, low * much * .7).lerp(dark, night * much * .85);
  if (sleeps) mesh.visible = night <= .5;
}

export function sculptor() {
  const buffers = new Set();
  const skies = [], lawns = [], airs = [], glows = [], lines = [];
  let stars;
  const ink = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide });
  const cube = new T.BoxGeometry();
  const colour = new T.Color();
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  };
  function batch(parent, unlit = false) {
    const verts = [], normals = [], colors = [], ids = [];
    const lights = [];
    function box(hex, x, y, z, w, h, d) {
      if (unlit && isLamp(hex, w, h)) lights.push(new T.Vector3(x, y, z));
      const base = verts.length / 3;
      colour.set(hex);
      const at = cube.attributes.position.array, out = cube.attributes.normal.array, { r, g, b } = colour;
      for (let i = 0; i < at.length; i += 3) {
        verts.push(x + w * at[i], y + h * at[i + 1], z + d * at[i + 2]);
        normals.push(out[i], out[i + 1], out[i + 2]);
        colors.push(r, g, b);
      }
      for (const i of cube.index.array) ids.push(base + i);
      return base; // the first of its 24 corners
    }
    function finish() {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geo.setIndex(ids);
      buffers.add(geo);
      const mesh = new T.Mesh(geo, unlit ? ink : voxelMaterial());
      mesh.castShadow = !unlit;
      mesh.lights = lights;
      parent.add(mesh);
      return mesh;
    }
    return { box, finish };
  }
  function gradient(parent, colours, rows, vertical = false, sea = !vertical) {
    const geo = new T.PlaneGeometry(120, 1, 1, colours.length - 1);
    const colors = [];
    for (let i = 0; i < colours.length; i++) {
      colour.set(colours[i]);
      for (let j = 0; j < 2; j++) {
        geo.attributes.position.setY(i * 2 + j, rows[i]);
        colors.push(colour.r, colour.g, colour.b);
      }
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    buffers.add(geo);
    const mesh = new T.Mesh(geo, ink);
    skies.push({ parent, sea, geo, colours });
    if (!vertical) mesh.rotation.x = -Math.PI / 2;
    parent.add(mesh);
    return mesh;
  }
  // Mark the surface of an island, far hills (`much` lower) or reeds, never the toys or the child's chosen paint.
  function lawn(mesh, grass, much = .84) {
    const field = mesh.geometry.attributes.color;
    const places = [];
    const sample = new T.Color(grass);
    for (let i = 0; i < field.count; i++) {
      if (colour.fromBufferAttribute(field, i).getHex() === grass) places.push(i);
    }
    lawns.push({ field, places, sample, much });
  }
  function starlight(scene, horizon, z, glow) {
    stars = starField(batch(scene, true), horizon, z, glow);
  }
  // Clouds, hills and boats shine by themselves. This gives them the light of the hour, and
  // sends to bed what sleeps at night.
  function air(mesh, much = 1, sleeps = false) {
    if (mesh.material === ink) mesh.material = ink.clone();
    airs.push({ mesh, much, sleeps });
    return mesh;
  }
  // The first `count` boxes of this mesh are the lines of waves.
  const ripples = (mesh, count) => { lines.push(waveLines(mesh, count)); return mesh; };
  // Windows with the light on. `position` holds triangles in the space of the parent (charm.js).
  function panes(parent, position) {
    if (!position.length) return;
    const mesh = panesOf(position);
    buffers.add(mesh.geometry);
    glows.push(mesh);
    parent.add(mesh);
  }
  function climate(p, fixedLight) {
    if (this?.sun) this.sun.visible = !!fixedLight || !p.weather || p.weather === 'clear' || p.weather === 'wind';
    stars?.shine(p, fixedLight);
    lawns.forEach(part => mow(part, p));
    glows.forEach(mesh => shine(mesh, fixedLight ? Number(fixedLight === 'night') : p.lamp || 0));
    if (fixedLight) return;
    airs.forEach(part => tint(part, p));
    lines.forEach(part => gild(part, p));
    skies.forEach(part => paintSky(part, p));
  }
  function dispose() {
    for (const b of buffers) b.dispose();
    stars?.dispose();
    for (const { mesh } of airs) mesh.material.dispose();
    for (const mesh of glows) mesh.material.dispose();
    cube.dispose();
    ink.dispose();
  }
  return { batch, group, gradient, prop, dispose, climate, lawn, starlight, air, ripples, panes };
}
