import { test } from 'vitest';
import assert from 'node:assert/strict';
import { beds, boxesOf, bring, check, choices, earned, fillChurn, levelOf, milkRound, newJob, openStall, readFarm, restOf, stallRound, supply, waterAnswer, work } from '../src/farm/fields.js';
import { aggregateBusinessReport, applyPrepAction, completeOrder, createBusinessState, ensureShop } from '../src/business/engine.js';
import { INGREDIENTS } from '../src/business/data.js';

const rowsFor = n => { for (let a = 2; a <= 10; a++) if (n % a === 0 && n / a >= 2 && n / a <= 10) return { rows: a, inRow: n / a }; };
const answers = job => [rowsFor(job.total), { water: waterAnswer(job) }, { boxes: boxesOf(job), rest: restOf(job) }][job.step];

test('every field can be sown, watered and packed at every level, with the answer among the choices', () => {
  for (let level = 0; level < 4; level++) for (const bed of beds) for (const crop of bed.crops) for (let turn = 0; turn < 60; turn++) {
    const farm = { ...readFarm(), turn }, job = farm.beds[bed.id] = newJob(farm, bed.id, crop, level);
    assert.deepEqual(readFarm({ beds: { [bed.id]: job } }).beds[bed.id], job, 'a saved field comes back unchanged');
    assert(rowsFor(job.total), `${job.total} plants fit in rows`);
    if (level < 2) assert.equal(restOf(job), 0);
    assert(boxesOf(job) >= 2 && boxesOf(job) <= 10);
    for (const [what, right] of [['water', waterAnswer(job)], ['boxes', boxesOf(job)], ['rest', restOf(job)]]) {
      const list = choices(job, what);
      assert.equal(new Set(list).size, 4);
      assert.equal(list.filter(n => Math.abs(n - right) < 1e-9).length, 1, `${what} ${right} in ${list}`);
      assert(list.every(n => n >= 0));
      assert.deepEqual(choices(job, what), list, 'the same field asks the same');
    }
    for (let step = 0; step < 3; step++) {
      assert.equal(job.step, step);
      const wrong = [{ rows: 1, inRow: job.total }, { water: waterAnswer(job) + 1 }, { boxes: boxesOf(job) + 1, rest: restOf(job) }][step];
      const before = structuredClone(job);
      assert.equal(work(farm, bed.id, wrong).correct, false);
      assert.deepEqual(job, before, 'a miss changes nothing on the field');
      assert.equal(work(farm, bed.id, answers(job)).correct, true);
      assert.deepEqual(readFarm(JSON.parse(JSON.stringify(farm))).beds[bed.id], job);
    }
    assert.equal(farm.progress.farm_boxes.attempts, 2);
    assert.equal(farm.progress.farm_boxes.correct, 1);
  }
});

test('the harvest fills the pantry for free, never past its limit, and the rest goes to the village', () => {
  const p = { business: createBusinessState() }, farm = readFarm(), shop = ensureShop(p, 'bakery');
  farm.beds.bakery = { ...newJob(farm, 'bakery', 'flour', 1), total: 20, box: 4, rows: 4, inRow: 5, step: 3 };
  assert.deepEqual(bring(p, farm, 'bakery'), { given: 5, over: 0, saved: 150, crop: 'flour' });
  assert.equal(shop.stock.flour, 11);
  assert.equal(shop.farmed.flour, 5);
  assert.equal(farm.beds.bakery, null);
  assert.deepEqual(supply(p, 'bakery', 'flour', 4), { given: 1, over: 3, saved: 30 });
  assert.equal(shop.stock.flour, shop.stockLimit);
  assert.equal(bring(p, farm, 'bakery'), null, 'the same harvest is not delivered twice');
  farm.beds.grocery = { ...newJob(farm, 'grocery', 'carrot', 0), step: 3, rows: 2, inRow: 2, total: 4, box: 2 };
  bring(p, farm, 'grocery');
  assert.equal(farm.shelf, 2);
});

test('home-grown flour lowers the costs and raises the profit by exactly its price', () => {
  const sale = grown => {
    const p = { business: createBusinessState() }, shop = ensureShop(p, 'bakery');
    if (grown) supply(p, 'bakery', 'flour', 1);
    const task = { id: 't', kind: 'prep', mode: 'tray_array', expected: { total: 12 } };
    const order = { id: 'o', recipeId: 'rolls', quantity: 2, priceCents: 800, costCents: 130, tasks: [task], customerId: 'owl' };
    shop.activeOrder = order;
    assert(applyPrepAction(shop, order, task, { rows: 3, inRow: 4 }).correct);
    completeOrder(shop, order);
    return shop;
  };
  const bought = sale(false), home = sale(true);
  assert.equal(home.day.costCents, bought.day.costCents - INGREDIENTS.flour.unitCostCents);
  assert.equal(home.day.profitCents, home.day.revenueCents - home.day.costCents);
  assert.equal(home.shopCoins, bought.shopCoins + INGREDIENTS.flour.unitCostCents);
  assert.equal(home.farmed.flour, 0);
  const paid = sale(false);
  paid.farmed = { flour: 99, gold: 3, milk: -2 };
  assert.deepEqual(ensureShop({ business: { bakery: paid } }, 'bakery').farmed, { flour: paid.stock.flour });
});

test('the churn can always be filled exactly', () => {
  for (let level = 0; level < 4; level++) for (let turn = 0; turn < 80; turn++) {
    const farm = { ...readFarm(), turn }, round = milkRound(farm, level), poured = [];
    let left = round.goal;
    for (const jug of round.jugs) while (left >= jug) { poured.push(jug); left -= jug; }
    assert.equal(left, 0, `${round.goal} with ${round.jugs}`);
    assert(poured.length > 1 && poured.length <= 8, `${poured}`);
    assert.equal(fillChurn(farm, round, poured.slice(1)).correct, false);
    const { correct, cartons } = fillChurn(farm, round, poured);
    assert(correct && cartons >= 1 && cartons <= 6);
    assert.equal(fillChurn(farm, round, [round.goal]).correct, round.jugs.includes(round.goal));
  }
});

test('one price earns the most, and it differs from round to round', () => {
  for (let level = 0; level < 4; level++) {
    const places = new Set();
    for (let turn = 0; turn < 100; turn++) {
      const farm = { ...readFarm(), turn }, round = stallRound(farm, level);
      const cash = round.prices.map(p => earned(round, p).cash);
      assert.equal(cash.filter(c => c >= earned(round, round.best).cash).length, 1);
      assert(round.prices.length >= 3 && round.prices.length <= 5 && round.friends.length === round.limits.length);
      assert(cash.every(c => c > 0));
      places.add(round.prices.indexOf(round.best) === 0 ? 'low' : round.prices.at(-1) === round.best ? 'high' : 'middle');
      assert.equal(openStall(farm, round, round.best).correct, true);
      assert.equal(openStall(farm, round, round.prices.find(p => p !== round.best)).correct, false);
    }
    assert(places.size === 3, `level ${level}: ${[...places]}`);
  }
});

test('a damaged farm starts fresh and practice shows up in the report for parents', () => {
  for (const raw of [null, 3, [], 'x', { beds: 4 }, { beds: { bakery: { crop: 'gold' } }, turn: -1, progress: { a: 1, farm_milk: { attempts: 1, correct: 5 } } }]) {
    const farm = readFarm(raw);
    assert.deepEqual(farm.beds, { bakery: null, pizzeria: null, grocery: null });
    assert.deepEqual([farm.turn, farm.progress], [0, {}]);
  }
  assert.equal(readFarm({ beds: { bakery: { crop: 'flour', level: 1, step: 2, total: 20, drink: 2, box: 5, rows: 3, inRow: 4 } } }).beds.bakery, null);
  const p = { business: createBusinessState(), farm: { progress: { farm_boxes: { attempts: 4, correct: 4 }, tray_array: { attempts: 1, correct: 1 } } } };
  const { modes } = aggregateBusinessReport(p);
  assert.equal(modes.farm_boxes.coverage, 'covered');
  assert.equal(modes.tray_array.attempts, 1);
  assert.deepEqual([1, 3, 4, 5, 6, 7, 8].map(levelOf), [0, 0, 1, 1, 2, 3, 3]);
  assert.equal(check({ step: 0, total: 12 }, { rows: 3, inRow: 4.0 }), true);
});
