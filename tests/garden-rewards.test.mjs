import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readGrove, gardenPrize, fruitSeed, transact } from '../src/atlas/grove.js';
import { plants, gardenArt } from '../src/atlas/garden.js';
import { design, siteModel } from '../src/town/sites.js';

test('one explorer earns an expandable, reusable seed collection without losing an old crop', () => {
  const p = { bananas: 10, groveLand: { plots: { home: { crop: 2, watered: true } } } };
  const other = { bananas: 0 };
  assert.equal(readGrove(p.groveLand).seedTypes, 129, 'a legacy ripe carrot earns its variety');
  assert.equal(readGrove(p.groveLand).plots.home.gardenSize, 3);
  assert(!transact(p, 'home', 'flower', 0, 2));
  assert(!transact(p, 'home', 'flower', 24, 1));
  assert(transact(p, 'home', 'flower', 0, 1));
  assert(transact(p, 'home', 'flower', 1, 1));
  assert.deepEqual(gardenPrize(p, 1, false), { bananas: 1, seed: null, water: 0 });
  assert.equal(p.bananas, 11);
  assert.deepEqual(gardenPrize(p, 4), { bananas: 4, seed: 1, water: 1 });
  assert.equal(p.groveLand.plots.home.gardenSize, 4);
  assert(transact(p, 'home', 'flower', 2, 2));
  gardenPrize(p, 2);
  assert.equal(p.groveLand.plots.home.gardenSize, 4);
  assert(transact(p, 'home', 'flower', 18, 3));
  gardenPrize(p, 2);
  gardenPrize(p, 2);
  assert.equal(p.groveLand.plots.home.gardenSize, 5);
  assert(transact(p, 'home', 'flower', 24, 5));
  const wallet = p.bananas;
  assert(transact(p, 'home', 'flower', 0, 0));
  assert.equal(p.bananas, wallet);
  assert.equal(p.groveLand.plots.home.crop, 2);
  assert.equal(p.groveLand.plots.home.watered, true);
  assert.deepEqual(readGrove(JSON.parse(JSON.stringify(p.groveLand))), p.groveLand);
  assert.equal(readGrove(other.groveLand).seedTypes, 1);
  assert(readGrove(other.groveLand).plots.home.flowers.every(n => n === 0));
});

test('picked berries and grown market crops contribute seed varieties once', () => {
  const p = { bananas: 10 };
  assert.equal(fruitSeed(p), 2);
  const known = p.groveLand;
  assert.equal(fruitSeed(p), null);
  assert.equal(p.groveLand, known);
  assert.equal(p.bananas, 10);
  assert(transact(p, 'home', 'plant', 1));
  assert(transact(p, 'home', 'water', 0, 12));
  assert.equal(p.groveLand.seedTypes, 133);
  assert.equal(p.groveLand.plots.home.gardenSize, 4);
  assert(transact(p, 'home', 'flower', 18, 8));
});

test('collected seeds are bounded, the garden is shared by the coast, and invalid saved placements are rejected', () => {
  const p = { bananas: 0 };
  for (let i = 1; i < plants.length; i++) assert.equal(gardenPrize(p, 2).seed, i);
  assert.deepEqual(gardenPrize(p, 2), { bananas: 2, seed: null, water: 1 });
  assert.equal(p.groveLand.seedTypes, 255);
  plants.forEach((_, i) => assert(transact(p, 'home', 'flower', i, i + 1)));
  const plot = p.groveLand.plots.home;
  let boxes = 0;
  gardenArt(plot, () => { boxes++; });
  assert(boxes > 25);
  const preview = siteModel(design('garden', [], plot));
  for (const plant of plants) assert(preview.includes(plant.colour));
  const bad = readGrove({ seedTypes: -1, plots: { home: { flowers: Array(25).fill(8) } } });
  assert.equal(bad.seedTypes, 1);
  assert(bad.plots.home.flowers.every(n => n === 0));
  assert(!transact(p, 'home', 'flower', 25, 1));
  assert(!transact(p, 'tide', 'flower', 0, 1));
});
