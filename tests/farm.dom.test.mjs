// @vitest-environment happy-dom
import { beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n.js';
import { boxesOf, bring, earned, milkRound, newJob, readFarm, restOf, stallRound, waterAnswer, work } from '../src/farm/fields.js';
import { showLoad, showMilk, showStall, showWork } from '../src/farm/panels.js';

const q = sel => document.querySelector(sel), text = sel => q(sel).textContent;
const press = (field, n) => q(`[data-${field}="${n}"]`).click();
beforeEach(() => { document.body.innerHTML = '<div id="screens"></div>'; setLang('en'); });

function field(level, find = () => true) {
  for (let turn = 0; turn < 200; turn++) {
    const farm = readFarm({ turn }), job = newJob(farm, 'bakery', 'berries', level);
    if (find(job)) { farm.beds.bakery = job; return { farm, job }; }
  }
  assert.fail('no such field');
}
const show = (farm, job) => {
  const answers = [];
  showWork({ bedId: 'bakery', job, onClose() {}, onSubmit(answer) { answers.push(work(farm, 'bakery', answer)); return answers.at(-1); } });
  return answers;
};

test('sow in equal rows, water and pack with some left for the hens', () => {
  const { farm, job } = field(2, j => restOf(j) > 0 && j.total === 30);
  let answers = show(farm, job);
  q('#business-prep-done, #farm-done').click();
  assert.deepEqual([answers[0].correct, job.step], [false, 0], '2 × 2 is not 30');
  assert(!q('#business-feedback').hidden, 'a hint comes, and the rows stay');
  for (let i = 2; i < 5; i++) q('#hand-rows-more').click();
  for (let i = 2; i < 6; i++) q('#hand-inRow-more').click();
  assert.equal(document.querySelectorAll('.farm-field text').length, 30, 'the drawing is the field');
  q('#farm-done').click();
  assert.deepEqual([job.step, job.rows, job.inRow], [1, 5, 6]);

  answers = show(farm, job);
  assert(q('#farm-done').disabled, 'choose something first');
  press('water', waterAnswer(job));
  q('#farm-done').click();
  assert.equal(job.step, 2);

  answers = show(farm, job);
  press('boxes', boxesOf(job));
  assert(q('#farm-done').disabled, 'the rest is a question of its own');
  press('rest', restOf(job));
  q('#farm-done').click();
  assert.equal(job.step, 3);
  showLoad({ bedId: 'bakery', job, onBring() {}, onClose() {} });
  assert.equal(document.querySelectorAll('.farm-boxes span').length, boxesOf(job));
  const profile = { business: {} };
  assert.equal(bring(profile, farm, 'bakery').crop, 'berries');
});

test('the youngest count drops and never see a remainder', () => {
  const { farm, job } = field(0);
  Object.assign(job, { step: 2, rows: 2, inRow: job.total / 2 });
  show(farm, job);
  assert.equal(q('[data-rest]'), null);
  assert.equal(job.total % job.box, 0);
});

test('jugs fill the churn and pouring too much can start over', () => {
  const round = milkRound(readFarm(null), 1), seen = [];
  showMilk({ round, level: 1, onClose() {}, onSubmit(a) { seen.push(a.poured.reduce((x, y) => x + y, 0)); return { correct: false }; } });
  assert(q('#farm-done').disabled);
  press('jug', 1000);
  assert.match(text('#churn-total'), /1 L/);
  q('#churn-back').click();
  assert.match(text('#churn-total'), /0 L/);
  for (let left = round.goal; left > 0;) { const jug = round.jugs.find(n => n <= left); press('jug', jug); left -= jug; }
  q('#farm-done').click();
  assert.deepEqual(seen, [round.goal]);
});

test('the stall shows who buys, and tells the totals only after a try', () => {
  const round = stallRound(readFarm(null), 1), low = round.prices[0];
  showStall({ round, onClose() {}, onSubmit: price => ({ correct: earned(round, price).cash === Math.max(...round.prices.map(p => earned(round, p).cash)) }) });
  press('price', low);
  assert.equal(document.querySelectorAll('.farm-friends .buys').length, earned(round, low).sold);
  assert.doesNotMatch(text('.farm-sums'), /=/, 'the child works out the sum');
  q('#farm-done').click();
  assert.match(text('.farm-sums'), /=/, 'after a try the sums can be compared');
});
