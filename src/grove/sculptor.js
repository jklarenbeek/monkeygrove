// The shore shares the island's voxel models and Lambert material. A batch
// merges the solid blocks of one moving part into a single draw call.
import * as T from 'three';
import { buildVoxelMesh, voxelMaterial } from '../voxel.js';
import { PROPS } from '../models/props.js';

function starField(b, horizon, z) {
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
  return mesh;
}

function prop(parent, id, x, y, z, height, yaw = 0) {
  const model = PROPS[id];
  const mesh = buildVoxelMesh(model, { cacheKey: 'prop:' + id, castShadow: false });
  mesh.position.set(x, y, z);
  mesh.scale.setScalar(height / model.layers.length);
  mesh.rotation.y = yaw;
  parent.add(mesh);
  return mesh;
}

// The small warm boxes that glow are lamps. charm.js lays light under them at night.
const isLamp = (hex, w, h) => h > .1 && h < .36 && w < .36 && hex >> 16 > 0xf0 && (hex >> 8 & 255) > 0xc8 && (hex & 255) < 0xa8;

export function sculptor() {
  const buffers = new Set();
  const skies = [], lawns = [];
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
      const { position, normal } = cube.attributes;
      for (let i = 0; i < position.count; i++) {
        verts.push(x + w * position.getX(i), y + h * position.getY(i), z + d * position.getZ(i));
        normals.push(normal.getX(i), normal.getY(i), normal.getZ(i));
        colors.push(colour.r, colour.g, colour.b);
      }
      for (const i of cube.index.array) ids.push(base + i);
    }
    function finish() {
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
      geo.setIndex(ids);
      buffers.add(geo);
      const mesh = new T.Mesh(geo, unlit ? ink : voxelMaterial());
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
  // Mark the surface of an island, never the toys or the child's chosen paint.
  function lawn(mesh, grass) {
    const field = mesh.geometry.attributes.color;
    const places = [];
    const sample = new T.Color(grass);
    for (let i = 0; i < field.count; i++) {
      if (colour.fromBufferAttribute(field, i).getHex() === grass) places.push(i);
    }
    lawns.push({ field, places, sample });
  }
  function starlight(scene, horizon, z) {
    stars = starField(batch(scene, true), horizon, z);
  }
  function climate(p, fixedLight) {
    if (this?.sun) this.sun.visible = !!fixedLight || !p.weather || p.weather === 'clear' || p.weather === 'wind';
    if (stars) {
      stars.material.opacity = fixedLight ? Number(fixedLight === 'night') : p.stars;
      stars.visible = stars.material.opacity > 0;
    }
    for (const { field, places, sample } of lawns) {
      colour.copy(sample);
      if (p.season !== 'summer') colour.lerp(new T.Color(p.grass), .84);
      for (const i of places) field.setXYZ(i, colour.r, colour.g, colour.b);
      field.needsUpdate = true;
    }
    if (fixedLight) return;
    for (const { parent, geo, colours, sea } of skies) {
      const field = geo.attributes.color;
      const sky = sea ? [p.sea, p.sea, p.deep, p.deep]
        : colours.length === 6 ? [p.sky, p.sky, p.rim, p.sea, p.deep, p.deep] : [p.sky, p.sky, p.rim, p.rim];
      sky.forEach((c, i) => {
        for (const j of [0, 1]) field.setXYZ(i * 2 + j, c.r, c.g, c.b);
      });
      field.needsUpdate = true;
      for (const light of parent.children) {
        if (light.isDirectionalLight) light.color.copy(p.sun);
        if (light.isHemisphereLight) light.color.copy(p.fill);
      }
    }
  }
  function dispose() {
    for (const b of buffers) b.dispose();
    stars?.material.dispose();
    cube.dispose();
    ink.dispose();
  }
  return { batch, group, gradient, prop, dispose, climate, lawn, starlight };
}
