import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Rng } from '../src/rng.js';
import { languages } from '../src/locales.js';
import { getPack, listPacks, suggestedPack, coverageForReport } from '../src/curriculum/index.js';
import { createCurriculumState, setCurriculumGroep, retargetCurriculumPack, applyParentPatch,
  eligibleObjectives, eligibleSkillIds, checkupTarget, applyCheckupResult, schoolStage, stepForPack } from '../src/curriculum/placement.js';
import { createCheckup, checkupNext, checkupRecord, checkupResult } from '../src/curriculum/checkup.js';
import { createMathState, SKILLS, WORLDS, nextProblem, recordResult } from '../src/mathengine.js';
import { ensureHostable } from '../src/chamber/board.js';
import { createShopState, nextBusinessOrder, completeOrder } from '../src/business/engine.js';

const strict = (packId, order) => ({
  ...setCurriculumGroep(createCurriculumState({ packId }), order), strictness: 'strict',
});

test('one distinct programme per supported school region with safe fallback for old ids', () => {
  assert.deepEqual(Object.keys(languages).map(suggestedPack),
    ['NL_PO', 'GB_ENG', 'US_MA', 'NZ_NZ', 'DE_BY', 'RU_RU', 'ES_ES', 'PT_PT', 'FR_FR']);
  for (const id of ['__proto__', 'constructor', 'ZZ', '']) assert.equal(getPack(id).id, 'NL_PO');
  const signatures = new Set(listPacks().map(p => p.stages.map(s => eligibleSkillIds(strict(p.id, s.order)).sort().join()).join('|')));
  assert.equal(signatures.size, 9);
});

for (const pack of listPacks()) {
  test(pack.id + ' — all years deliver playable, graded, in-range problems including echoes', () => {
    assert.equal(pack.stages.length, 8);
    assert.equal(new Set(pack.objectives.map(o => o.id)).size, pack.objectives.length);
    const report = coverageForReport(pack.id);
    assert(Object.values(report.domains).every(d => d.total > 0));
    for (const stage of pack.stages) {
      const curriculum = strict(pack.id, stage.order);
      const skills = eligibleSkillIds(curriculum);
      assert(skills.length && skills.every(s => Object.hasOwn(SKILLS, s)));
      if (stage.skills) {
        assert.deepEqual(new Set(skills), new Set([...stage.skills, ...stage.practice]));
        assert(stage.skills.length <= 8);
      }
      const rng = new Rng(pack.id + stage.id);
      for (const world of WORLDS) {
        const math = createMathState();
        for (let i = 0; i < 12; i++) {
          const opts = { curriculum, world, rng, echo: i % 4 === 0, targetFact: i === 4 ? '7x8' : null };
          const p = ensureHostable(nextProblem(math, opts), math, opts);
          assert(skills.includes(p.skillId), [stage.id, world, p.skillId, skills].join(' '));
          assert(Number.isFinite(p.difficulty));
          if (p.kind === 'fetch') {
            assert.equal(p.choices.filter(c => c.value === p.answer).length, 1, p.equation);
            assert(p.choices.length >= 4);
          }
          recordResult(math, p, { correct: true });
        }
      }
    }
  });
  test(pack.id + ' — check replay, probe-to-school mapping and upper ceiling', () => {
    const cur = strict(pack.id, 8);
    let state = createCheckup(checkupTarget(cur));
    for (let i = 0; i < 19; i++) {
      const q = checkupNext(state);
      if (q.type !== 'item') break;
      if (pack.locale) {
        assert.equal(stepForPack(q.stepId, pack.id).legacyGroup, q.skillId);
        assert(eligibleSkillIds(strict(pack.id, 1 + (q.stepId >> 3))).includes(q.skillId));
      }
      const copy = JSON.parse(JSON.stringify(state));
      assert.deepEqual(checkupNext(copy), q);
      checkupRecord(copy, { correct: true, ms: 4200 });
      state = copy;
    }
    const result = checkupResult(state);
    assert(result.complete && result.allClear);
    assert.equal(result.itemsAsked, 13);
    assert.deepEqual(eligibleSkillIds(applyCheckupResult(cur, result)), eligibleSkillIds(cur));
  });
}

function samples(packId, order, skill, count = 30) {
  const curriculum = strict(packId, order);
  assert(eligibleSkillIds(curriculum).includes(skill), packId + ' ' + order + ' ' + skill);
  const math = createMathState();
  const rng = new Rng('school');
  return Array.from({ length: count }, () => nextProblem(math, {
    curriculum, rng, skill, kind: 'fetch', probe: { order, upper: true },
  }));
}

test('national operand differences survive generator selection without extending the 10 by 10 gem board', () => {
  for (const id of ['GB_ENG', 'NZ_NZ']) {
    const math = createMathState();
    const times = samples(id, 5, 'tables_mix', 100);
    assert(times.some(p => p.answer === 144));
    assert(times.every(p => p.meta.a >= 11 && p.meta.a <= 12 && p.meta.b <= 12));
    for (const p of times) recordResult(math, p, { correct: true });
    assert.deepEqual(math.facts, {});
    assert(samples(id, 5, 'div_facts').every(p => p.answer * p.meta.a === p.meta.c && p.meta.a >= 11));
  }
  assert(samples('US_MA', 5, 'tables_mix').every(p => p.answer <= 100));
  assert(samples('GB_ENG', 4, 'tables_c').every(p => p.meta.a === 8));
  for (const id of ['DE_BY', 'RU_RU']) {
    assert(samples(id, 6, 'big_numbers').every(p => p.answer >= 100000 && p.answer <= 1000000));
  }
  assert(samples('ES_ES', 6, 'big_numbers').every(p => p.answer < 10000));
});

test('parts of a whole and decimal notation differ by programme', () => {
  const fr = samples('FR_FR', 4, 'frac_magnitude', 80);
  assert.deepEqual(new Set(fr.map(p => p.meta.d)), new Set([2, 3, 4, 5, 6, 8, 10]));
  for (const p of [...fr, ...samples('ES_ES', 6, 'frac_magnitude')]) {
    assert(p.meta.n < p.meta.d && p.meta.d <= 12 && p.meta.hi === 1);
  }
  for (const id of ['US_MA', 'FR_FR']) {
    assert(samples(id, 6, 'frac_decimal').every(p => [10, 100].includes(p.meta.d) && !p.equation.includes('%')));
    assert(!eligibleSkillIds(strict(id, 7)).includes('percent_of'));
    assert(eligibleSkillIds(strict(id, 8)).includes('percent_of'));
  }
  const pt = samples('PT_PT', 6, 'frac_dec_pct');
  assert(pt.every(p => p.meta.d === 100 && p.equation.includes('%') && p.answer === p.meta.n));
  assert(!eligibleSkillIds(strict('PT_PT', 6)).includes('percent_of'));
  assert(samples('NZ_NZ', 5, 'percent_of').every(p => [10, 25, 50].includes(p.meta.pct)));
  const inverse = samples('US_MA', 8, 'percent_of').filter(p => p.meta.part);
  assert(inverse.length && inverse.every(p => p.meta.part === p.answer * p.meta.pct / 100));
});

test('discounts respect the local year, including a school route without percentage calculation', () => {
  function discounts(id, order) {
    const c = strict(id, order), shop = createShopState(), rng = new Rng(92);
    for (let i = 0; i < 36; i++) {
      const order = nextBusinessOrder(shop, c, { rng });
      if (order.tasks.some(t => t.mode === 'percentage_discount')) return true;
      completeOrder(shop, order);
    }
    return false;
  }
  assert(!discounts('DE_BY', 8));
  assert(!discounts('US_MA', 7));
  assert(discounts('US_MA', 8));
  assert(discounts('NZ_NZ', 5));
});

test('a different programme cannot inherit or erase the earlier measured position', () => {
  const old = applyCheckupResult(strict('NL_PO', 7), { frontier: 34, targetBand: 6, ceilingBand: 7 });
  const nz = retargetCurriculumPack(old, 'NZ_NZ');
  assert.equal(schoolStage(nz), 'grade_6');
  assert(!nz.checkup.completed);
  const parent = applyParentPatch(nz, { confirmedStage: 'grade_8' });
  assert.equal(schoolStage(parent), 'grade_8');
  const restored = retargetCurriculumPack(parent, 'NL_PO');
  assert.deepEqual(restored.checkup, old.checkup);
  assert.deepEqual(eligibleSkillIds(restored), eligibleSkillIds(old));
  assert.equal(schoolStage(retargetCurriculumPack(restored, 'NZ_NZ')), 'grade_8');
  assert(!Object.values(restored.placements).some(v => v.placements));
});

test('fraction operations move from equal to related to unlike denominators', () => {
  const equal = [...samples('GB_ENG', 4, 'frac_addsub'), ...samples('US_MA', 6, 'frac_addsub'),
    ...samples('FR_FR', 6, 'frac_addsub'), ...samples('NL_PO', 7, 'frac_addsub')];
  const related = samples('PT_PT', 7, 'frac_addsub');
  const unlike = samples('US_MA', 7, 'frac_addsub');
  assert(equal.every(p => p.meta.b === p.meta.d));
  assert(related.every(p => p.meta.d % p.meta.b === 0));
  assert(related.some(p => p.meta.d > p.meta.b));
  assert(unlike.some(p => p.meta.d % p.meta.b));
  for (const p of [...equal, ...related, ...unlike]) {
    const { a, b, c, d, minus } = p.meta;
    assert(a > 0 && b > a && c > 0 && d > c);
    const matches = p.choices.filter(choice => {
      const [x, y] = choice.value.split('/').map(Number);
      return x * b * d === y * (a * d + (minus ? -b : b) * c);
    });
    assert.equal(matches.length, 1, p.equation);
    assert.equal(matches[0].value, p.answer);
  }
});

test('temperatures below zero have one largest value and follow the school year', () => {
  for (const [id, first] of [['NL_PO', 8], ['DE_BY', 7], ['GB_ENG', 5], ['NZ_NZ', 7], ['RU_RU', 8], ['US_MA', 8]]) {
    assert(!eligibleSkillIds(strict(id, first - 1)).includes('signed_order'));
    for (const p of samples(id, first, 'signed_order')) {
      assert.equal(p.answer, Math.max(...p.choices.map(c => c.value)));
      assert(p.answer < 0);
    }
  }
});

test('decimal practice alone never certifies percentage conversion', () => {
  const report = coverageForReport('US_MA', { business: { skills: [{ id: 'frac_decimal', mastered: true, n: 12 }] } });
  const goals = report.domains.ratios.objectives;
  assert.equal(goals.find(g => g.gameSkills.includes('frac_decimal')).coverage, 'covered');
  assert.equal(goals.find(g => g.gameSkills.includes('frac_dec_pct')).coverage, 'playable');
});

test('new and returning checks honour a measured frontier, and a manual change clears obsolete results', () => {
  const old = applyCheckupResult(strict('FR_FR', 8), { frontier: 26, ceilingBand: 7, targetBand: 7 });
  assert.deepEqual(eligibleSkillIds(old), eligibleSkillIds(strict('FR_FR', 4)));
  const changed = applyParentPatch(old, { confirmedStage: 'grade_6' });
  assert.deepEqual(eligibleSkillIds(changed), eligibleSkillIds(strict('FR_FR', 6)));
  assert(!changed.checkup.completed);
  const draft = createCheckup(checkupTarget(changed));
  checkupNext(draft);
  checkupRecord(draft, { correct: true, ms: 3137 });
  const other = retargetCurriculumPack({ ...changed, checkupDraft: draft }, 'ES_ES');
  assert.equal(other.checkupDraft, null);
  const back = retargetCurriculumPack(JSON.parse(JSON.stringify(other)), 'FR_FR');
  assert.deepEqual(checkupNext(back.checkupDraft), checkupNext(draft));
});

test('a visiting skill cannot monopolise the first draw and exclude the number line', () => {
  const curriculum = strict('DE_BY', 7);
  const math = createMathState(), rng = new Rng(8);
  for (const id of ['big_numbers', 'div_remainder']) {
    recordResult(math, nextProblem(math, { curriculum, skill: id, rng }), { correct: true });
  }
  const opts = { curriculum, world: 'vines', rng };
  const problem = nextProblem(math, opts);
  assert.equal(problem.kind, 'numberline');
  recordResult(math, problem, { correct: true });
  assert.equal(nextProblem(math, opts).skillId, 'signed_order');
});

test('a first lesson stays in the own year wherever that year has work, and visitors never come from the next one', () => {
  let visitors = 0;
  for (const id of ['NL_PO', 'GB_ENG', 'US_MA', 'NZ_NZ', 'DE_BY', 'FR_FR', 'ES_ES', 'PT_PT', 'RU_RU']) {
    for (const { id: stage, order } of getPack(id).stages) {
      const curriculum = setCurriculumGroep(createCurriculumState({ packId: id }), order);
      const goals = eligibleObjectives(curriculum), of = list => new Set(list.flatMap(o => o.gameSkills));
      const own = of(goals.filter(o => o.stage === stage)), all = of(goals);
      // A skill that both years list is asked with the numbers of the own year.
      for (const k of own) assert.equal(goals.find(o => o.gameSkills.includes(k)).stage, stage, `${id} ${order} ${k}`);
      const business = [...own].some(k => SKILLS[k].world === 'business');
      for (const world of ['tide', 'garden', 'stump', 'vines']) {
        if (![...all].some(k => SKILLS[k].world === world)) continue;
        const work = [...own].some(k => SKILLS[k].world === world), math = createMathState(), rng = new Rng(id + order + world);
        let met = 0;
        for (let i = 0; i < 9; i++) {
          const p = nextProblem(math, { curriculum, world, rng }), visitor = SKILLS[p.skillId].world === 'business';
          if (visitor || work) assert(own.has(p.skillId), `${id} ${order} ${world}: ${p.skillId}`);
          met += visitor;
          recordResult(math, p, { correct: true, exercise: 'x' + i });
        }
        assert(business || !met);
        visitors += met;
      }
    }
  }
  assert(visitors > 100, 'the own year still has its visitors');
});
