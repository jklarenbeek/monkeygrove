// The build leaves out parts of three.js. What stays must still ask only for what is there.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseAst } from 'vite';
import { lean } from '../scripts/lean-three.mjs';

const source = file => readFileSync(new URL('../node_modules/three/build/' + file, import.meta.url), 'utf8');

test('the renderer finds every part of the virtual-reality manager that it asks for', () => {
  const code = lean(source('three.module.js'), 'three.module.js', parseAst);
  parseAst(code);
  const standin = code.match(/class WebXRManager \{[\s\S]*?\n\}/)[0];
  const asked = new Set([...code.matchAll(/\bxr\.(\w+)/g)].map(m => m[1]));
  assert.ok(asked.size > 8);
  for (const name of asked) assert.ok(standin.includes(name), name);
});

test('a copy of an object still works without the code that saves a scene', async () => {
  const code = lean(source('three.core.js'), 'three.core.js', parseAst);
  assert.ok(source('three.core.js').length - code.length > 20000);
  const { Object3D, Mesh, Color, BoxGeometry, MeshBasicMaterial } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));
  const mesh = new Mesh(new BoxGeometry(), new MeshBasicMaterial({ color: 0xff8800 })), all = new Object3D();
  mesh.userData = { id: 'egg', friend: new Mesh(), tint: new Color(1, 1, 1) };
  all.add(mesh, mesh.clone());
  const [, copy] = all.children;
  assert.equal(copy.userData.id, 'egg');
  assert.equal(copy.userData.tint, 0xffffff);
  assert.equal(copy.material.color.getHex(), 0xff8800);
});

test('a three.js that looks different stops the build', () => {
  assert.throws(() => lean('class Renderer {}', 'three.module.js', parseAst), /has changed/);
});
