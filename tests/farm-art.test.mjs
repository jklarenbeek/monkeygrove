// The pages of the farm: what a child counts in the picture is what the sum asks.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { churn, crate, cropArt, farmView, field, jug } from '../src/farm/art.js';
import { beds } from '../src/farm/fields.js';

const count = (text, part) => text.split(part).length - 1;

test('the field shows exactly the rows and the plants of the sum', () => {
  for (const [rows, inRow] of [[1, 1], [2, 8], [7, 9], [10, 10]]) {
    const art = field(rows, inRow, 'sprout');
    assert.equal(count(art, '<use '), rows * inRow);
    assert.equal(new Set([...art.matchAll(/<use [^>]* y="([^"]+)"/g)].map(m => m[1])).size, rows);
  }
});

test('every crop of the farm has a drawing of its own', () => {
  const ids = beds.flatMap(b => b.crops), art = ids.map(cropArt);
  assert.equal(new Set(art).size, ids.length);
  for (const svg of art) assert.match(svg, /<path/);
  assert.match(crate(ids[0], 5), /<small>5<\/small>/);
});

test('the milk reaches the green line when the can holds what the baker asked', () => {
  const surface = full => Number(churn(6000, full).match(/clip-path[^]*?M18 ([\d.]+)q/)?.[1]);
  assert.equal(surface(6000), 30);
  assert.ok(surface(3000) > 30 && surface(7000) < 30);
  assert.ok(Number.isNaN(surface(0)), 'an empty can is empty');
  assert.match(churn(6000, 7000), /#c23b22/);
});

test('a jug that holds more is drawn larger', () => {
  const size = ml => Number(jug(ml, 5000).match(/scale\(([\d.]+)\)/)[1]);
  assert.ok(size(1000) < size(2000) && size(2000) < size(5000));
  assert.equal(size(5000), 1);
});

test('the view over the farm stays light', () => {
  for (const wide of [false, true]) for (const hour of ['dawn', 'day', 'dusk', 'night']) assert.ok(farmView(wide, hour).length < 130_000);
});

test('the farm behind the page has the light of the hour, and says when its sky is dark', () => {
  const views = ['day', 'dusk', 'night'].map(hour => farmView(false, hour));
  assert.equal(new Set(views).size, 3);
  assert.equal(farmView(false), views[0]);
  assert.deepEqual(views.map(view => view.includes('class="dark-sky"')), [false, false, true]);
});
