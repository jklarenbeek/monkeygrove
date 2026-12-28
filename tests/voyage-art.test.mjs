// The paper theatres of the star sea are drawn in our own blocks, not with the emoji of a device.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { icon, peep, sky } from '../src/voyage/sky.js';

test('every story has its own theatre without a letter in it', () => {
  const views = Array.from({ length: 12 }, (_, i) => sky(i));
  assert.equal(new Set(views).size, 12);
  views.forEach((view, i) => {
    assert.doesNotMatch(view, /<text|undefined|NaN|\p{Extended_Pictographic}/u);
    assert.ok(view.length < 12_000);
    assert.ok(icon(i));
  });
});

test('a card shows the middle of the theatre and nothing cut off at its sides', () => {
  for (let i = 0; i < 12; i++) {
    assert.match(peep(i), /viewBox="70 0 220 112" preserveAspectRatio="xMidYMax slice"/);
    assert.match(sky(i), /viewBox="0 0 360 125" preserveAspectRatio="xMidYMid slice"/);
    assert.ok(peep(i).length < sky(i).length);
  }
});
