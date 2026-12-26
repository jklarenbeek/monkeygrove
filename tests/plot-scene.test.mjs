import { test } from 'vitest';
import assert from 'node:assert/strict';
import { plotScene } from '../src/atlas/plot-scene.js';
import { readGrove, crops } from '../src/atlas/grove.js';

const plot = change => ({ ...readGrove({}).plots.home, ...change });
const count = (art, colour) => art.split(`fill="${colour}"`).length - 1;

test('the picture shows as many plants as the question counts', () => {
  const sprout = '#73be51';
  const empty = count(plotScene(plot({}), true), sprout);
  crops.forEach((crop, i) => {
    const art = plotScene(plot({ crop: i + 1, watered: false }), true);
    assert.equal(count(art, sprout) - empty, crop.count, crop.icon);
  });
});

test('water, a house and flowers change the picture', () => {
  const pictures = [plot({}), plot({ crop: 1 }), plot({ crop: 1, watered: true }), plot({ house: 0, owned: 1 }), plot({ house: 1, owned: 2 }), plot({ flowers: [1] })]
    .map(p => plotScene(p, true));
  assert.equal(new Set(pictures).size, pictures.length);
  for (const art of pictures) assert.doesNotMatch(art, /NaN|undefined/);
  assert.doesNotMatch(plotScene(plot({ gardenSize: undefined }), false), /NaN|undefined/, 'a plot at another village has no flower garden');
});
