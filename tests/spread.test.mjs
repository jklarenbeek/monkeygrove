import { test } from 'vitest';
import assert from 'node:assert/strict';
import { puzzle } from '../src/chorus/games.js';
import { Rng } from '../src/rng.js';
import { spread } from '../src/math/spread.js';
import { route } from '../src/villages/airmail.js';
import { counterRound, counterSale } from '../src/villages/counter.js';
import { shoppingRound } from '../src/villages/groceries.js';
import { quiz } from '../src/villages/quiz.js';
import { weighRound } from '../src/villages/weigh.js';

const place = ({ options, answer }) => [...options].sort((a, b) => a - b).indexOf(answer);
const later = turn => ({ trail: Object.fromEntries(['counter', 'groceries', 'weigh'].map(id => [id, { level: turn % 3, round: turn, recent: [] }])) });

test('a sum keeps its answer, one wrong number a step away and the limits it was given', () => {
  for (let n = 0; n <= 100; n++) for (const [step, slip] of [[1, 0], [1, 1], [1, -1], [5, 0]]) {
    if (n < step && slip < 0) continue;
    const list = spread(new Rng(`${n}/${step}/${slip}`), n * step, { step, slip, most: 103 * step });
    assert.equal(new Set(list).size, 3);
    assert(list.includes(n * step) && list.every(m => m >= 0 && m <= 103 * step && m % step === 0), `${n}: ${list}`);
    assert(list.some(m => Math.abs(m - n * step) === step), 'the usual slip is there');
    if (slip) assert(list.includes(n + slip), 'the known mistake stays');
  }
  assert.deepEqual(spread(new Rng(1), 1, { least: 1 }).sort(), [1, 2, 4], 'no free item at the till');
});

test('in the village lessons and for the beats of the music the right answer is often the smallest, the middle and the largest', () => {
  const seen = {}, count = (id, sum) => (seen[id] ??= [0, 0, 0])[place(sum)]++;
  for (let turn = 0; turn < 360; turn++) {
    const { value: b } = counterRound(later(turn), 0);
    b.source = turn % 2;
    if (b.level) count('counter', counterSale(b, 1 + turn % 3));
    count('groceries', shoppingRound(later(turn), 0).value);
    count('beats', puzzle(5, [2, 5, 8][turn % 3], { plays: Array(7).fill(turn), solo: [] }));
    count('weigh', weighRound(later(turn), 0).value);
    count('flight', route(turn % 3, turn).legs.find(leg => leg.id === 'fillGate'));
    for (const town of ['mill', 'bloom', 'cape']) {
      count('riddle', quiz('riddle', town, turn % 3, turn).stages[0]);
      for (const stage of quiz('letter', town, turn % 3, turn).stages) if (stage.expression) count('letter', stage);
    }
  }
  assert.equal(Object.keys(seen).length, 7);
  for (const [id, places] of Object.entries(seen)) {
    const all = places.reduce((a, b) => a + b);
    assert(places.every(n => n > all * .17 && n < all * .5), `${id}: ${places}`);
  }
});
