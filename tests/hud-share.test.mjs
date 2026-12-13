// @vitest-environment happy-dom
import { beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { mountGameShell } from './game-shell.mjs';
import { setLang } from '../src/i18n.js';
import * as hud from '../src/hud.js';
import { ShareVerb } from '../src/verbs/ShareVerb.js';
import { Shares } from '../src/math/sharing.js';

const get = id => document.getElementById(id);
const cue = () => get('banner-instruction').textContent;
function board(total, baskets = 3) {
  const shares = new Shares(total, baskets);
  const vars = { total, baskets, remainder: shares.remainder };
  const problem = { prompt: { key: shares.remainder ? 'q.share_remainder' : 'q.share', vars } };
  const v = new ShareVerb({ hud, problem });
  v.shares = shares;
  v.refreshLanguage();
  return v;
}

beforeEach(() => {
  mountGameShell();
  setLang('nl');
  hud.showHud();
  hud.setTask('share');
  hud.setBanner('', '7 ÷ 3');
});

test('7 ÷ 3 explains the stump, signals the complete round and recovers after a seventh tap', () => {
  const v = board(7), b = v.shares;
  assert.match(cue(), /rest.*stronk/);
  assert.doesNotMatch(cue(), /2 per mandje/);
  assert(get('verb-panel').classList.contains('hidden'));
  for (const i of [0,1,2]) b.deal(i);
  assert.equal(v.guide().id, 'share_more');
  b.deal(0);
  assert.match(v.guide().hint, /minst/);
  b.deal(1);
  b.deal(2);
  v.refreshLanguage();
  assert.match(cue(), /2 per mandje, 1 over.*✅/);
  assert(get('btn-action').classList.contains('ready'));
  assert.equal(v.guide().hint, cue());
  assert.equal(get('sr-announce').textContent, cue());
  assert.equal(v.done, false);
  assert.equal(v.solvedEquation(), '7 = 3 × 2 + 1');
  b.deal(0);
  v.refreshLanguage();
  assert.match(cue(), /↶/);
  assert.equal(v.guide().id, 'take_back');
  assert(!get('btn-action').classList.contains('ready'));
  b.undo();
  v.refreshLanguage();
  assert.match(cue(), /1 over/);
  assert.equal(b.history.length, 6);
  assert.deepEqual(b.counts, [2,2,2]);
});

test('an exact split shows the quotient and no leftover instructions', () => {
  const v = board(6);
  for (const i of [0,1,2,0,1,2]) v.shares.deal(i);
  v.refreshLanguage();
  assert.match(cue(), /2 per mandje.*✅/);
  assert.doesNotMatch(cue(), /rest|over/);
  assert.equal(v.solvedEquation(), '6 ÷ 3 = 2');
  v.shares.undo();
  v.refreshLanguage();
  assert(!get('btn-action').classList.contains('ready'));
  assert.match(cue(), /6 kokosnoten/);
});

test('live language change describes several leftovers and keeps the earned solution', () => {
  const v = board(22,5);
  for (let i = 0; i < 20; i++) v.shares.deal(i % 5);
  v.refreshLanguage();
  assert.match(cue(), /4 per mandje, 2 over/);
  setLang('en');
  v.refreshLanguage();
  assert.match(cue(), /4 in each basket, 2 left over.*✅/);
  assert.equal(get('btn-action').getAttribute('aria-label'), 'Check the baskets');
  v.done = true;
  v.refreshLanguage();
  assert.equal(get('banner-equation').textContent, '22 = 5 × 4 + 2');
  assert.doesNotMatch(cue(), /✅/);
});

test('every supported group size, quotient and leftover stops at the last full round', () => {
  for (let groups = 2; groups <= 6; groups++) {
    for (let n = 2; n <= 12; n++) for (let r = 0; r < groups; r++) {
      const v = board(n * groups + r, groups);
      for (let i = 0; i < n * groups; i++) {
        assert.notEqual(v.guide().id, 'share_ready');
        v.shares.deal(i % groups);
      }
      assert.equal(v.guide().id, 'share_ready');
      assert.equal(v.shares.pile, r);
      assert.equal(v.solvedEquation(), r ? `${n*groups+r} = ${groups} × ${n} + ${r}` : `${n*groups} ÷ ${groups} = ${n}`);
    }
  }
});
