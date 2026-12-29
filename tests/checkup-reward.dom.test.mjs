// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { runCheckup } from '../src/checkupflow.js';
import { checkupNext, checkupRecord, createCheckup } from '../src/curriculum/checkup.js';
import { checkupTarget, setCurriculumGroep } from '../src/curriculum/placement.js';
import { activeProfile, createProfile, persistNow } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';

const q = id => document.getElementById('checkup-' + id);
const stored = () => JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0];
let game, profile, onDone;

beforeEach(() => {
  document.body.innerHTML = '<div id="screens"></div><div id="toasts"></div>';
  localStorage.clear();
  profile = createProfile('Explorer', { lang: 'en' });
  game = { profile, flowToken: 1, refreshHudCounts: vi.fn() };
  onDone = vi.fn();
});
afterEach(() => {
  vi.unstubAllGlobals();
  closeScreen();
});

function draft(correct, stopAtBookend = false) {
  const c = profile.curriculum = setCurriculumGroep(profile.curriculum, 6);
  const m = c.checkupDraft = { ...createCheckup(checkupTarget(c)), runId: 'sample' };
  for (let i = 0; i < 20; i++) {
    const req = checkupNext(m);
    if (req.type === 'done' || (stopAtBookend && req.purpose === 'bookend')) break;
    checkupRecord(m, { correct, ms: correct ? 2000 : 8000, difficulty: 520 });
  }
  assert(persistNow());
  return m;
}

function denyPrize() {
  const source = localStorage;
  vi.stubGlobal('localStorage', {
    getItem: key => source.getItem(key),
    setItem() { throw new DOMException('Full', 'QuotaExceededError'); },
  });
}

for (const correct of [true, false]) {
  test(`one completion pays the same after repeated failures, correct = ${correct}`, () => {
    const m = draft(correct);
    const before = stored();
    denyPrize();
    runCheckup(game, { onDone });
    const retry = q('retry');
    assert.equal(document.activeElement, retry);
    retry.click();
    assert.equal(q('plant'), null);
    assert.equal(onDone.mock.calls.length, 0);
    assert.deepEqual(stored(), before);
    assert.deepEqual(profile.math, before.math);
    assert.equal(profile.bananas, 0);
    assert.equal(profile.groveLand, undefined);
    vi.unstubAllGlobals();
    q('retry').click();
    retry.click();
    const saved = stored();
    assert.equal(saved.bananas, 10);
    assert.equal(saved.groveLand.water, 1);
    assert.equal(saved.curriculum.checkup.completed, true);
    assert.equal(saved.curriculum.checkupDraft, null);
    const scored = m.answers.filter(a => !a.unscored);
    assert.equal(Object.values(saved.math.skills).reduce((sum, s) => sum + s.n, 0), scored.length);
    assert.equal(game.refreshHudCounts.mock.calls.length, 1);
    assert.match(document.querySelector('[role=status]').textContent.replaceAll('\u00a0', ' '), /🍌 \+10.*🌱.*💧\s\+1/);
    q('plant').click();
    q('done-play').click();
    assert.equal(onDone.mock.calls.length, 1);
    assert.deepEqual(game.gardenAfterHub, { profile, seed: 2 });
  });
}

test('a stopped last card resumes without a second calibration or a prize for stopping', () => {
  draft(true, true);
  runCheckup(game, { onDone });
  q('stop').click();
  assert.equal(profile.bananas, 0);
  assert.equal(profile.curriculum.checkupDraft.flags.quit, true);
  const math = structuredClone(profile.math);
  runCheckup(game, { onDone });
  q('stop').click();
  assert.deepEqual(profile.math, math);
  assert.equal(profile.bananas, 0);
});

test('leave a rejected prize, reopen the completed draft and plant the full collection reward', () => {
  profile.groveLand = { seedTypes: 255, water: 3, starSeeds: 2 };
  draft(true);
  denyPrize();
  runCheckup(game, { onDone });
  q('leave').click();
  assert.equal(onDone.mock.calls.length, 1);
  assert.equal(profile.groveLand.starSeeds, 2);
  vi.unstubAllGlobals();
  runCheckup(game, { onDone });
  assert.equal(stored().groveLand.starSeeds, 3);
  assert.equal(stored().groveLand.water, 4);
  q('plant').click();
  assert.equal(game.gardenAfterHub.seed, 9);
  assert.equal(stored().bananas, 10);
});

test('a newer explorer prevents an old retry from paying either child', () => {
  draft(true);
  denyPrize();
  runCheckup(game, { onDone });
  vi.unstubAllGlobals();
  const next = createProfile('Sibling');
  q('retry').click();
  assert(q('reload'));
  assert.equal(next, activeProfile());
  assert.equal(next.bananas, 0);
  assert.equal(profile.bananas, 0);
  assert.equal(stored().curriculum.checkup.completed, false);
  assert.equal(game.refreshHudCounts.mock.calls.length, 0);
});
