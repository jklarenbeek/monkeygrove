import { test } from 'vitest';
import assert from 'node:assert/strict';
import { finishRound } from '../src/math/trail.js';
import { onScales, weighMove, weighRound, weightText } from '../src/villages/weigh.js';
import { saveVillageWin } from '../src/villages/rounds.js';
import { readPost } from '../src/villages/atlas.js';

test('every order can be weighed exactly and has one right price in whole cents', () => {
  for (const level of [0, 1, 2]) {
    const p = {};
    for (let i = 0; i < 40; i++) {
      const { value: b, attempt } = weighRound(p, level);
      assert.equal(b.goal * b.price % 1000, 0);
      assert.equal(b.answer, b.goal * b.price / 1000);
      assert.equal(new Set(b.options).size, 3);
      assert(b.options.every(n => Number.isInteger(n) && n > 0) && b.options.includes(b.answer));
      let turns = 0;
      while (weighMove(b) !== 'check') {
        assert(turns++ < 12, 'the scales have room for it');
        b.on.push(Number(weighMove(b).at(-1)));
      }
      assert.equal(onScales(b), b.goal);
      b.on.push(0);
      assert.equal(weighMove(b), 'undo');
      finishRound(p, attempt);
      p.trail.weigh.level = level;
      p.trail.weigh.run = 0;
    }
  }
  assert.equal(weightText(1150).replaceAll('\u00a0', ' '), '1 kg 150 g');
  assert.equal(weightText(500).replaceAll('\u00a0', ' '), '500 g');
});

test('a sale takes one box from the farm, and a refused save takes nothing', () => {
  const p = { bananas: 0, post: readPost(null), farm: { shelf: 2 }, groveLand: undefined };
  const { attempt } = weighRound(p, 1);
  assert.equal(saveVillageWin(p, p.post, null, 'weigh', attempt, () => false), null);
  assert.equal(p.farm.shelf, 2);
  assert(saveVillageWin(p, p.post, null, 'weigh', attempt, () => true));
  assert.equal(p.farm.shelf, 1);
  p.farm.shelf = 0;
  assert(saveVillageWin(p, p.post, null, 'weigh', weighRound(p, 1).attempt, () => true), 'Rin also sells without the farm');
  assert.equal(p.farm.shelf, 0);
});
