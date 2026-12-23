// @vitest-environment happy-dom
import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n.js';
import { createProfile, loadSave } from '../src/state.js';
import { masteryReport } from '../src/mathengine.js';
import { showParents, showParentProfileSelect } from '../src/screens/parents.js';
import { showBusinessOrder, showBusinessPayment, showBusinessPrep } from '../src/screens/business.js';

const q = selector => document.querySelector('#screens ' + selector);
const all = selector => [...document.querySelectorAll('#screens ' + selector)];
const change = (selector, value) => {
  const field = q(selector);
  field.value = value;
  field.dispatchEvent(new Event('change', { bubbles: true }));
};
// happy-dom loses the option marked in HTML when a list is long, so read the mark first.
const chosen = selector => (q(selector + ' option[selected]') || q(selector)).value;
let profile;

beforeEach(() => {
  document.body.innerHTML = '<div id="screens"></div><div id="toasts"></div>';
  localStorage.clear();
  loadSave();
  setLang('en');
  profile = createProfile('Bo & <Li>', { lang: 'en' });
  profile.curriculum = { packId: 'NL_PO', birthDate: '2018-06-15', ageAtStart: 8, confirmedStage: 'grade_5', estimatedStage: 'grade_5' };
});
const report = () => masteryReport(profile.math, { now: Date.now() });

test('a family with several players picks one, and names are never read as markup', () => {
  const chosen = [];
  let back = 0;
  showParentProfileSelect({ profiles: [profile, { ...profile, id: 'other', curriculum: null }], onChoose: id => chosen.push(id), onBack: () => { back++; } });
  assert.deepEqual(all('[data-parent-profile] .t-name').map(n => n.textContent), ['Bo & <Li>', 'Bo & <Li>']);
  assert.equal(all('.t-price').length, 1, 'a school year is shown only when it is known');
  all('[data-parent-profile]')[1].click();
  q('#scr-back').click();
  assert.deepEqual(chosen, ['other']);
  assert.equal(back, 1);
  showParentProfileSelect({ profiles: [] });
  assert.equal(all('[data-parent-profile]').length, 0);
  assert.ok(q('.parent-picker-card p').textContent);
});

test('the report names the player, and every setting is passed on by itself', () => {
  const patches = [], asked = [], memory = [];
  showParents({
    report: report(), profile, details: true, onClose() {},
    onCurriculumChange: patch => { patches.push(patch); }, onRequestCheckup: () => { asked.push(1); }, onMemoryToggle: on => { memory.push(on); },
  });
  assert.equal(q('.family-summary h3').textContent, 'Bo & <Li>');
  assert.ok(q('.family-details').open);
  assert.equal(chosen('[data-pack]'), 'NL_PO');
  assert.equal(chosen('[data-stage]'), 'grade_5');
  assert.equal(chosen('[data-strictness]'), 'soft');
  assert.equal(q('[data-birth-date]').value, '2018-06-15');
  assert.equal(chosen('[data-memory]'), 'off');
  change('[data-pack]', 'GB_ENG');
  change('[data-birth-date]', '2017-01-02');
  change('[data-stage]', 'grade_6');
  change('[data-strictness]', 'strict');
  change('[data-memory]', 'on');
  q('[data-request-checkup]').click();
  assert.deepEqual(patches, [{ packId: 'GB_ENG' }, { birthDate: '2017-01-02' }, { confirmedStage: 'grade_6' }, { strictness: 'strict' }]);
  assert.deepEqual(memory, [true]);
  assert.equal(asked.length, 1);
});

test('without settings or a player the screen still explains itself', () => {
  showParents({ report: report(), profile, onClose() {} });
  assert.ok(!q('.family-details').open);
  assert.equal(q('[data-stage]'), null);
  assert.ok(q('.curriculum-domain'));
  showParents({ report: null, profile: null, onClose() {} });
  assert.equal(q('.family-summary'), null);
  assert.ok(q('.family-details .card'));
});

test('practice in the shops, on stage, with memory and on expeditions each has its card', () => {
  profile.memory = { enabled: true, anchors: { '6x8': { lociId: 'shop', adoptedAt: 1 } }, walks: {}, probes: [] };
  profile.groveLand = { stars: 6, solo: 5 };
  profile.trail = { sharing: { solo: 2, done: 3, level: 1 } };
  showParents({
    report: report(), profile, details: true, onClose() {},
    businessReport: { ordersServed: 3, profitCents: 450, modes: { money_make_amounts: { coverage: 'covered' } }, shops: { bakery: { ordersServed: 3, profitCents: 450 } } },
    stageReport: { modes: { echo: { attempts: 2, coverage: 'partial' } } },
  });
  const text = q('.family-details').textContent;
  for (const part of [/3 orders served/, /€4\.50/, /Money amounts to 100 · covered/, /5 \/ 6/]) assert.match(text, part);
  assert.equal(q('[data-trail] b').textContent, '2/3');
  assert.doesNotMatch(text, /undefined|NaN|money_make_amounts|grade_5/);
});

test('clearing the letter guide reports a failed save and keeps the letter', () => {
  profile.post = { mimi: { used: 3 } };
  const clear = vi.fn(() => false);
  showParents({ report: report(), profile, details: true, onClose() {}, onClearGuide: clear });
  assert.match(q('.family-summary').textContent, /✉️/);
  assert.equal(q('[data-guide-status]').textContent, '');
  q('[data-clear-guide]').click();
  assert.equal(clear.mock.calls.length, 1);
  assert.ok(q('[data-guide-status]').textContent);
});

test('showParents renders translated curriculum coverage without exposing internal ids', () => {
  const html = () => document.getElementById('screens').innerHTML;
  const known = {
    worlds: {
      tide: {
        skills: [
          { id: 'add_20', nameKey: 'skill.add_20', mastered: true, n: 12, acc10: 1 },
          { id: 'sub_20', nameKey: 'skill.sub_20', mastered: true, n: 11, acc10: 0.9 },
        ],
      },
      garden: {
        skills: [
          { id: 'tables_a', nameKey: 'skill.tables_a', mastered: false, n: 3, acc10: 0.5 },
        ],
      },
      stump: { skills: [] },
      vines: { skills: [] },
    },
  };

  setLang('en');
  showParents({ report: known, profile, onClose() {} });
  assert.match(html(), /Curriculum/);
  assert.match(html(), /Country: Netherlands/);
  assert.match(html(), /Learning path: Dutch primary math \(NL_PO\)/);
  assert.match(html(), /Birthday: 2018-06-15/);
  assert.match(html(), /Stage: Grade 5/);
  assert.match(html(), /Operations/);
  assert.match(html(), /Add and subtract to 20 · covered/);
  assert.match(html(), /Tables of 2, 5, and 10 · started/);
  assert.ok(!html().includes('nl_po.grade3.add_sub_to_20'));
  assert.ok(!html().includes('curriculum.domain.operations'));
  assert.ok(!html().includes('grade_5'));

  showParents({
    report: known,
    profile,
    businessReport: {
      ordersServed: 3,
      profitCents: 450,
      modes: {
        money_make_amounts: { coverage: 'covered' },
        recipe_measure_whole: { coverage: 'partial' },
      },
    },
    onClose() {},
  });
  assert.match(html(), /Bakery\/pizzeria practice/);
  assert.match(html(), /3 orders served/);
  assert.match(html(), /Profit: €4\.50/);
  assert.match(html(), /Money amounts to 100 · covered/);
  assert.match(html(), /Measurement units · started/);
  assert.ok(!html().includes('money_make_amounts'));
  assert.ok(!html().includes('recipe_measure_whole'));

  showParents({
    report: known,
    profile,
    businessReport: { ordersServed: 0, profitCents: 0 },
    onClose() {},
  });
  assert.match(html(), /Bakery\/pizzeria practice/);
  assert.ok(!html().includes('undefined'));

  const task = {
    id: 'pay',
    kind: 'payment',
    mode: 'money_make_amounts',
    objectiveId: 'nl_po.grade4.money_to_100',
    expected: { amountCents: 450, paidCents: 500, changeCents: 50 },
  };
  showBusinessOrder({
    order: { recipeId: 'margherita', priceCents: 450, tasks: [task] },
    customerName: 'Sam',
    activeTask: task,
    onCloseDay() {},
  });
  assert.ok(!html().includes('money_make_amounts'));
  assert.ok(!html().includes('grade_4'));

  showBusinessPrep({
    task: { ...task, kind: 'prep', mode: 'recipe_measure_whole', objectiveId: 'nl_po.grade5.measurement_units_intro' },
    onSubmit() {},
    onClose() {},
  });
  assert.ok(!html().includes('recipe_measure_whole'));
  assert.ok(!html().includes('grade_5'));

  showBusinessPayment({ task, onSubmit() {}, onClose() {} });
  assert.ok(!html().includes('money_make_amounts'));
  assert.ok(!html().includes('grade_4'));

  setLang('nl');
  showParents({ report: known, profile, onClose() {} });
  assert.match(html(), /Leerlijn/);
  assert.match(html(), /Land: Nederland/);
  assert.match(html(), /Leerpad: Nederlands basisschoolrekenen \(NL_PO\)/);
  assert.match(html(), /Verjaardag: 2018-06-15/);
  assert.match(html(), /Groep: Groep 5/);
  assert.match(html(), /Bewerkingen/);
  assert.match(html(), /Plussommen en minsommen tot 20 · beheerst/);
  assert.match(html(), /Tafels van 2, 5 en 10 · gestart/);
});

test('a changed school year keeps the opened sections, the field and the place on the page', () => {
  profile.expeditions = undefined;
  showParents({
    report: report(), profile, onClose() {},
    onCurriculumChange: (patch) => { profile.curriculum = { ...profile.curriculum, ...patch }; },
    onRequestCheckup: () => { profile.flags.checkupRequested = true; },
    onMemoryToggle: (on) => { profile.memory = { ...profile.memory, enabled: on }; },
  });
  const details = q('.family-details'), stage = q('[data-stage]'), root = q('.screen');
  details.open = true;
  root.scrollTop = 900;
  stage.focus();
  change('[data-stage]', 'grade_6');
  assert.ok(details.isConnected && details.open, 'the parent opened it, so it stays open');
  assert.equal(q('[data-stage]'), stage);
  assert.equal(stage.value, 'grade_6');
  assert.equal(document.activeElement, stage);
  assert.equal(root.scrollTop, 900);
  assert.match(q('.curriculum-meta').textContent, /Stage: Grade 6/, 'the chips above follow');
  change('[data-memory]', 'on');
  assert.equal(q('[data-memory]').value, 'on');
  q('[data-request-checkup]').click();
  assert.equal(q('[data-request-checkup]'), null);
  assert.match(details.textContent, /✓/);
  assert.equal(root.scrollTop, 900);
});

test('a cleared letter guide leaves the screen at once', () => {
  profile.post = { mimi: { used: 3 } };
  showParents({ report: report(), profile, details: true, onClose() {}, onClearGuide: () => { delete profile.post.mimi; return true; } });
  q('[data-clear-guide]').click();
  assert.equal(q('[data-clear-guide]'), null);
  assert.doesNotMatch(q('.family-summary').textContent, /✉️/);
});


test('a recent reading session gets a reading-related family follow-up', async () => {
  profile.language = { courses: { NL_NL: { log: [{ t: Date.now() }] } } };
  showParents({ report: report(), profile, onClose() {} });
  await vi.dynamicImportSettled(); // Wait for the reading report and its redraw before teardown.
  assert.match(q('.family-summary').textContent, /short story together/);
});
