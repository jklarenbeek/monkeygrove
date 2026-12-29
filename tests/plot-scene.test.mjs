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

test('the land around the plot wears the season, and the crop stays easy to count', () => {
  const seasons = ['spring', 'summer', 'autumn', 'winter'], growing = plot({ crop: 1, watered: false });
  const pictures = seasons.map(season => plotScene(growing, true, season));
  assert.equal(new Set(pictures).size, 4);
  for (const art of pictures) assert.doesNotMatch(art, /NaN|undefined/);
  assert.equal(plotScene(growing, true), pictures[1], 'summer when nobody says otherwise');
  assert.equal(new Set(pictures.map(art => count(art, '#73be51'))).size, 1);
});

test('the picture follows the hour, and the crop stays as easy to count after dark', () => {
  const growing = plot({ crop: 2, watered: false }), hours = ['dawn', 'day', 'dusk', 'night'];
  const pictures = hours.map(hour => plotScene(growing, true, 'winter', hour));
  assert.equal(pictures[0], pictures[1]);
  assert.equal(new Set(pictures).size, 3);
  for (const art of pictures) {
    assert.doesNotMatch(art, /NaN|undefined/);
    assert.equal(count(art, '#73be51'), count(pictures[1], '#73be51'));
  }
  // The veil of the night lies under the crop, not over it.
  assert.ok(pictures[3].indexOf('fill="#0f2b57"') < pictures[3].indexOf('fill="#73be51"'));
});
