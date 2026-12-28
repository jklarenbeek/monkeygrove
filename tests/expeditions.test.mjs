import { test } from 'vitest';
import assert from 'node:assert/strict';
import { roles, phases, domains, readBook, lights, complete, stretchFor, suggestion, roundFor, openCase } from '../src/expeditions/book.js';
import { openSea } from '../src/expeditions/sea.js';
import { mission } from '../src/expeditions/cases.js';
import { coach, matches } from '../src/expeditions/coach.js';
import { createCurriculumState, setCurriculumGroep, applyParentPatch, curriculumStage,
  checkupTarget, applyCheckupResult, eligibleSkillIds, functioneringsniveau } from '../src/curriculum/placement.js';
import { createCheckup, checkupNext, checkupRecord, checkupResult, CHECKUP_MAX_ITEMS } from '../src/curriculum/checkup.js';
import { nextBusinessOrder, createShopState, completeOrder, nextBusinessReview } from '../src/business/engine.js';
import { stageSongs } from '../src/stage/engine.js';
import { DEC } from '../src/math/generators/decimals.js';
import { Rng } from '../src/rng.js';
import { createMathState, nextProblem, recordResult, WORLDS } from '../src/mathengine.js';
import { ensureHostable } from '../src/chamber/board.js';

function placement(grade, miss = null) {
  const prior = setCurriculumGroep(createCurriculumState(), grade);
  const check = createCheckup(checkupTarget(prior));
  for (let i = 0; i < 21; i++) {
    const item = checkupNext(check);
    if (item.type !== 'item') break;
    checkupRecord(check, { correct: item.skillId !== miss, ms: 5900 });
  }
  const result = checkupResult(check);
  assert(result.complete && result.itemsAsked <= CHECKUP_MAX_ITEMS);
  return { cur: applyCheckupResult(prior, result), scored: check.answers.filter(a => !a.unscored).map(a => a.skillId) };
}

test('6–8 with no birthday use their groep in shops and on stage, including after a check', () => {
  for (const grade of [6, 7, 8]) {
    const { cur } = placement(grade);
    assert.equal(curriculumStage(cur), 'grade_' + grade);
    assert(stageSongs(cur).every(song => song.unlocked));
    const shop = createShopState('pizzeria');
    const seen = new Set(), rng = new Rng('new orders');
    for (let i = 0; i < 40; i++) {
      const o = nextBusinessOrder(shop, cur, { rng });
      for (const task of o.tasks) seen.add(task.mode);
      shop.activeOrder = o;
      completeOrder(shop, o);
    }
    assert(seen.has('fraction_of_quantity_recipe'));
    assert.equal(seen.has('percentage_discount'), grade >= 7);
    assert.equal(nextBusinessReview(shop, cur).some(t => t.mode === 'demand_chart'), grade === 8);
    assert.equal(curriculumStage(applyParentPatch(cur, { confirmedStage: 'grade_4' })), 'grade_4');
  }
  assert.equal(curriculumStage(createCurriculumState({ age: 12 })), 'grade_8');
  assert.equal(curriculumStage(setCurriculumGroep(createCurriculumState({ age: 12 }), 7)), 'grade_7');
});

test('the ceiling requires upper maths evidence, including advanced percentages', () => {
  const { cur, scored } = placement(8);
  assert.equal(functioneringsniveau(cur).label, 'E8+');
  assert.equal(new Set(scored).size, 13);
  for (const id of ['percent_adv', 'scale', 'frac_dec_pct', 'dec_muldiv', 'frac_equiv', 'big_numbers']) {
    assert(scored.includes(id));
    const { cur: limited } = placement(8, id);
    assert.notEqual(functioneringsniveau(limited)?.label, 'E8+');
    assert.equal(limited.checkup.allClear, false);
  }
  cur.checkup.itemsAsked = 4;
  assert.equal(functioneringsniveau(cur), null);
});

test('normal story chambers reach the upper maths, including after the first 200 results', () => {
  for (const grade of [6, 7, 8]) for (const strictness of ['strict', 'soft']) {
    const cur = { ...setCurriculumGroep(createCurriculumState(), grade), strictness };
    const allowedSkills = eligibleSkillIds(cur);
    const math = createMathState(), rng = new Rng('grades');
    const seen = new Set();
    for (let i = 0; i < 100; i++) {
      let world = WORLDS[i % 4], kind;
      for (let step = 0; step < 3; step++) {
        const opts = { world, kind, allowedSkills, rng, now: 1700000000000 };
        const item = ensureHostable(nextProblem(math, opts), math, opts);
        assert(WORLDS.includes(item.world));
        assert(allowedSkills.includes(item.skillId));
        if (i > 70) seen.add(item.skillId);
        recordResult(math, item, { correct: true }, { now: opts.now });
        world = item.world;
        kind = item.kind;
      }
    }
    for (const id of ['dec_compare', 'dec_addsub', 'dec_muldiv', 'percent_of', 'scale', 'frac_dec_pct', 'percent_adv']) {
      if (allowedSkills.includes(id)) assert(seen.has(id), [grade, strictness, id].join(' '));
    }
  }
});

const draft = (role, grade, hard, round = 0) => ({ role, grade, hard, round, index: 0, help: 0 });
const numeric = q => q.stages.filter(x => x.phase === 'solve').map(x => x.answer);

test('all seven jobs have distinct return trips, readable choices and all four domains per grade and level', () => {
  assert.equal(roles.length, 7);
  for (const grade of [6, 7, 8]) for (const hard of [false, true]) {
    const covered = new Set();
    for (const role of roles) {
      let last;
      for (let round = 0; round < 12; round++) {
        const d = draft(role, grade, hard, round);
        const nl = mission(d, 'nl'), en = mission(d, 'en');
        assert.equal(nl.domain, en.domain);
        assert.deepEqual(numeric(nl), numeric(en));
        assert.notEqual(last, nl.question);
        last = nl.question;
        if (!round) covered.add(nl.domain);
        for (const q of [nl, en]) {
          assert.deepEqual([...new Set(q.stages.map(x => x.phase))], phases);
          assert(!/undefined|NaN|Infinity|\$\{/.test(JSON.stringify(q)));
          for (const item of q.stages) {
            assert(item.hint && item.prompt);
            assert(matches(item, String(item.answer)));
            if (item.options) {
              assert.equal(new Set(item.options).size, item.options.length);
              assert.equal(item.options.filter(opt => matches(item, opt)).length, 1);
            } else {
              assert(Number.isFinite(item.answer) && item.expression && item.unit);
              assert(matches(item, String(item.answer).replace('.', ',')));
              assert(!matches(item, String(item.answer + 1)));
              assert(!matches(item, ''));
            }
          }
        }
      }
    }
    assert.deepEqual(covered, new Set(Object.keys(domains)));
  }
});

test('worked examples including ceiling, money, average, area, volume, time, ratio, net and chart', () => {
  const samples = [
    ['restaurant', 8, false, 0, [90, 270, 34, 153, 7]],
    ['restaurant', 8, true, 0, [90, 270, 34, 171, 171]],
    ['restaurant', 8, true, 1, [4.5, 4.75, 19]],
    ['trade', 8, true, 0, [80, 75]],
    ['trade', 7, true, 1, [2.67, 4]],
    ['bridge', 7, true, 0, [20, 60]],
    ['bridge', 8, true, 1, [2850, 2907]],
    ['architect', 6, true, 0, [42, 26]],
    ['architect', 7, true, 0, [160, 1120]],
    ['architect', 8, true, 1, [81, 405]],
    ['hotel', 7, false, 0, [54, 50, 4]],
    ['hotel', 8, true, 0, [51, 21, 19]],
    ['hotel', 8, true, 1, [24, 4]],
    ['weather', 7, true, 0, [11.25, 7]],
    ['weather', 8, true, 0, [15, 13, 156]],
    ['detective', 8, true, 0, [20, 16]],
  ];
  for (const [id, grade, hard, round, expected] of samples) {
    assert.deepEqual(numeric(mission(draft(id, grade, hard, round), 'nl')), expected);
  }
  for (let round = 0; round < 12; round += 2) {
    const q = mission(draft('restaurant', 8, false, round), 'nl');
    const guests = Number(q.lines[0].match(/\d+/)[0]);
    const [diners, slices, pizzas, price, diff] = numeric(q);
    assert.equal(diners, guests * .75);
    assert(slices === diners * 3 && pizzas * 8 >= slices && (pizzas - 1) * 8 < slices);
    assert.equal(price, pizzas * 4.5);
    assert.equal(diff, Math.abs(price - 160));
    assert.equal(q.stages.at(-1).answer.startsWith('Ja'), price <= 160);
  }
});

test('local hints change strategy, persist support per phase and never duplicate a light or completion', () => {
  let book = readBook();
  assert.equal(suggestion(book, 8), 'restaurant');
  for (let index = 0; index < 3; index++) {
    const hard = index > 0;
    book.draft = draft('restaurant', 8, hard, roundFor(book, 'restaurant', 8, hard));
    const q = mission(book.draft, 'nl');
    if (index === 2) {
      const guide = coach(book, q.stages[2], nl => nl);
      const first = guide.help('ask');
      assert.notEqual(first, guide.help('another'));
      guide.record(true);
      assert(book.weights.some(n => n !== 10));
      book = readBook(JSON.parse(JSON.stringify(book)));
      assert.equal(book.draft.help, 4);
    }
    book.draft.index = q.stages.length;
    assert(complete(book, q));
    assert(!complete(book, q));
    assert.deepEqual(lights(book, 8), ['restaurant']);
    assert.equal(stretchFor(book, 'restaurant', 8), index !== 2);
    book = readBook(JSON.parse(JSON.stringify(book)));
  }
  assert.equal(book.rows.restaurant8S2.solo, 0);
  assert.equal(book.rows.restaurant8S2.support[2], 1);
  assert.equal(book.rows.restaurant8F.solo, 1);
  assert.equal(lights(book, 6).length, 0);
  assert.equal(readBook({ rows: { bogus: {} }, draft: { role: 'fake' } }).draft, undefined);
});


test('Returning to a bookmarked job restores the exact step and support for each level', () => {
  const b = readBook();
  Object.assign(openCase(b, 'restaurant', 8, false), { index: 2, help: 1 });
  Object.assign(openCase(b, 'restaurant', 8, true), { index: 4, help: 8 });
  Object.assign(openCase(b, 'hotel', 6, false), { index: 1, help: 0 });
  const restored = readBook(JSON.parse(JSON.stringify(b)));
  for (const [role, grade, hard, step, support] of [
    ['restaurant', 8, true, 4, 8], ['restaurant', 8, false, 2, 1], ['hotel', 6, false, 1, 0],
  ]) {
    const current = openCase(restored, role, grade, hard);
    assert.deepEqual(current, { role, grade, hard, index: step, help: support, round: 0 });
  }
});

test('Displayed decimal and percentage equations always give the exact expected choice', () => {
  const rng = new Rng(435);
  const seen = new Set();
  for (const level of [840, 980, 1100]) for (let i = 0; i < 80; i++) {
    for (const generate of [DEC.dec_addsub, DEC.dec_muldiv, DEC.frac_dec_pct]) {
      const { equation, answer, choices } = generate(level, rng);
      const [, a, symbol, b] = equation.replaceAll(',', '.').match(/^([0-9.]+) *([+−×÷/]) *([0-9.]+)/);
      const x = Number(a), y = Number(b), percent = equation.endsWith('%');
      const expected = { '+': x + y, '−': x - y, '×': x * y, '÷': x / y, '/': x / y * (percent ? 100 : 1) };
      assert(Math.abs(answer - expected[symbol]) < 1e-9, equation);
      assert.equal(choices.filter(c => c.value === answer).length, 1);
      seen.add(percent ? '%' : symbol);
    }
  }
  assert.deepEqual(seen, new Set(['+', '−', '×', '÷', '/', '%']));
});

test('writes money in a result with two decimals or none, in every language', () => {
  let broken = 0;
  for (const lang of ['nl', 'en', 'de', 'ru', 'es', 'pt', 'fr']) for (const role of roles) for (const grade of [6, 7, 8])
    for (const hard of [false, true]) for (let round = 0; round < 6; round++) {
      const { result } = mission({ role, grade, hard, round }, lang);
      for (const [, cents] of result.matchAll(/€\s?\d+[.,](\d+)/g)) { broken++; assert.equal(cents.length, 2, result); }
      for (const [, cents] of result.matchAll(/\d+[.,](\d+)\s?€/g)) { broken++; assert.equal(cents.length, 2, result); }
    }
  assert.ok(broken > 20, String(broken));
});

test('the sea of the seven lights has one lit buoy for every finished expedition, and no mist after the last', () => {
  const lit = svg => svg.split('url(#sea-shine)').length - 1;
  const mist = svg => [...svg.split('<g fill=').at(-1).matchAll(/opacity="([^"]+)"/g)].map(m => +m[1]);
  for (const wide of [true, false]) for (const hour of ['dawn', 'day', 'dusk', 'night']) {
    let before = 9;
    for (let count = 0; count <= 7; count++) {
      const svg = openSea(count, wide, hour), thick = mist(svg).reduce((a, b) => a + b);
      assert.equal(lit(svg), count === 7 ? 8 : count, `${count} finished: the harbour itself shines only after the last`);
      assert.ok(thick < before, `${count} finished: the mist gets thinner`);
      before = thick;
      assert.doesNotMatch(svg, /NaN|undefined/);
      assert.match(svg, /aria-hidden="true"/);
      assert.equal(svg.includes('dark-sky'), hour === 'night' || hour === 'dusk', 'light letters on a dark sky');
    }
    assert.equal(before, 0);
  }
});
