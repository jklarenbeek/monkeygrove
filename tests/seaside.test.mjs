// @vitest-environment happy-dom
import { test, expect } from 'vitest';
import * as T from 'three';
import { sculptor } from '../src/grove/sculptor.js';
import { seaside } from '../src/villages/seaside.js';
import { findGlass } from '../src/lamps.js';
import { palette } from '../src/climate.js';

const sky = (phase) => palette({ season: 'summer', phase, weather: 'clear', blend: .5 });

test('gulls fly by day and sleep at night, and the clouds take the light of the hour', () => {
  const scene = new T.Scene(), art = sculptor(), life = seaside(art, scene, false);
  const gulls = scene.children.find(o => o.isInstancedMesh);
  const cloud = art.batch(scene, true);
  cloud.box(0xffffff, 0, 0, 0, 1, 1, 1);
  const mesh = art.air(cloud.finish());
  art.climate(sky('day'));
  expect(gulls.visible).toBe(true);
  expect(mesh.material.color.getHex()).toBe(0xffffff);
  art.climate(sky('night'));
  expect(gulls.visible).toBe(false);
  expect(mesh.material.color.r).toBeLessThan(.5);
  life.dispose();
  art.dispose();
});

test('the boats and the fish keep moving for an hour and never leave their part of the sea', () => {
  const scene = new T.Scene(), art = sculptor(), life = seaside(art, scene, false);
  const jumps = new Set();
  for (let t = 0; t < 3600; t += .37) {
    life.move(t);
    for (const o of scene.children) {
      if (o.isInstancedMesh || !o.visible) continue;
      expect(Math.abs(o.position.x)).toBeLessThanOrEqual(13.01);
      expect(o.position.z).toBeLessThan(-16); // behind every island and everything to tap
      expect(Number.isFinite(o.scale.x + o.rotation.z)).toBe(true);
    }
    if (scene.children.filter(o => o.visible).length > 3) jumps.add(Math.floor(t / 6.6));
  }
  expect(jumps.size).toBeGreaterThan(500);
  life.dispose();
  art.dispose();
});

test('the windows of the shops are lit after dark only', () => {
  const scene = new T.Scene(), art = sculptor();
  art.prop(scene, 'bakeryBuilding', 0, 0, 0, 3);
  const { position } = findGlass(scene);
  expect(position.length).toBeGreaterThan(0);
  const before = scene.children.length;
  art.panes(scene, position);
  const lit = scene.children[before];
  art.climate(sky('day'));
  expect(lit.visible).toBe(false);
  art.climate(sky('night'));
  expect(lit.visible).toBe(true);
  art.panes(scene, []); // a village without glass asks for nothing
  expect(scene.children.length).toBe(before + 1);
  art.dispose();
});
