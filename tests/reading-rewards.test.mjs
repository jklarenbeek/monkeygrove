import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Rng } from '../src/rng.js';
import { readGrove } from '../src/atlas/grove.js';
import { curricula, loadCourse, readLibrary } from '../src/languageengine.js';
import { saveReading } from '../src/language/rewards.js';

function reader(course, p, i) {
  const grade = course.region.years.at(-1), rng = new Rng(125);
  const edit = (update, save = () => true) => saveReading(course, p, p.language, i, update, save);
  const act = (key, save) => edit(d => course.advance(d, i, key, 3, rng), save);
  const solve = save => edit(d => course.answer(d, i, course.current(d, i).answer, 42), save);
  const start = () => edit(d => course.start(d, i, grade, rng));
  const study = skill => edit(d => course.practise(d, grade, rng, 1, skill));
  return { edit, act, solve, start, study };
}

for (const region of curricula) {
  test(region.id + ' pays only solved pages and complete readings, including after a full reread and reload', async () => {
    const c = await loadCourse(region);
    const p = { bananas: 2 };
    for (let i = 0; i < 3; i++) {
      const { start, act, edit, solve } = reader(c, p, i);
      for (let run = 0; run < 2; run++) {
        const before = p.bananas;
        assert(!start().prize);
        assert(!act('end0'));
        assert(!edit(d => c.answer(d, i, '???', 4)).prize);
        for (let k = 0; k < 4; k++) {
          const old = p.language;
          const paid = solve();
          assert.deepEqual(paid.prize, { bananas: 1, seed: null, water: 0 });
          assert(!solve());
          assert(!saveReading(c, p, old, i, () => true, () => true));
          assert(!act('next').prize);
        }
        assert.equal(c.state(p.language).log.at(-4).solo, false);
        assert.equal(p.bananas, before + 4);
        const water = i * 2 + run;
        assert.equal(p.groveLand?.water ?? 0, water);
        if (run) {
          assert(!act('secret').prize);
          assert.equal(solve().prize.bananas, 1);
          assert(!act('next').prize);
        }
        p.language = readLibrary(JSON.parse(JSON.stringify(p.language)));
        const snapshot = structuredClone(p);
        for (const fail of [() => false, () => { throw Error('full'); }]) {
          assert(!act('end0', fail));
          assert.deepEqual(p, snapshot);
        }
        const end = run ? 'end2' : 'end0';
        assert.deepEqual(act(end).prize, { bananas: 0, seed: water + 1, water: 1 });
        assert(!act(end));
        assert(!act('choose').prize);
        p.language = readLibrary(p.language);
        assert(!act('end0').prize);
        assert.equal(p.groveLand.water, water + 1);
        assert.equal(p.language.gifts[i], 1);
      }
    }
  });

  test(region.id + ' credits a practice card and the last source comparison in a full garden', async () => {
    const c = await loadCourse(region), p = { bananas: 0, groveLand: readGrove({
      seedTypes: 255, starSeeds: 2, water: 3, plots: { home: { crop: 2, flowers: [2, 9] } },
    }) };
    const { solve, study } = reader(c, p, -1);
    const old = structuredClone(p.groveLand.plots);
    assert(!study('spell').prize);
    const snapshot = structuredClone(p);
    assert(!solve(() => false));
    assert.deepEqual(p, snapshot);
    assert.deepEqual(solve().prize, { bananas: 1, seed: 8, water: 1 });
    assert(!solve());
    assert(!study('harbour').prize);
    const total = c.current(c.state(p.language), -1).total ?? c.harbour.length;
    for (let k = 0; k < total; k++) {
      if (k) assert(!study('next').prize);
      assert.equal(solve().prize.seed, k === total - 1 ? 8 : null);
      assert(!solve());
    }
    assert(!study('next'));
    assert.equal(p.groveLand.starSeeds, 4);
    assert.equal(p.groveLand.water, 5);
    assert.equal(p.bananas, total + 1);
    assert.deepEqual(p.groveLand.plots, old);
  });
}
