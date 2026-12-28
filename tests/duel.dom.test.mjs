// @vitest-environment happy-dom
import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n.js';
import { createProfile, loadSave, profiles } from '../src/state.js';
import { mountGameShell } from './game-shell.mjs';
import { chestTicket } from '../src/chamber/chest.js';
import { RewardService } from '../src/rewards.js';
import { Duel, parseCode, showDuelSetup } from '../src/duel.js';

const q = selector => document.querySelector('#screens ' + selector);
const all = selector => [...document.querySelectorAll('#screens ' + selector)];
let titles;

beforeEach(() => {
  document.body.innerHTML = '<div id="screens"></div><div id="toasts"></div>';
  localStorage.clear();
  loadSave();
  setLang('en');
  titles = 0;
  for (const name of ['Bo & <Li>', 'Sam', 'Noor']) createProfile(name, { lang: 'en' });
  showDuelSetup({ showTitle: () => { titles++; } });
});
const chosen = () => all('[data-pid].equipped .t-name').map(n => n.textContent);

test('two players and a world are picked, and the last two choices count', () => {
  assert.deepEqual(all('[data-pid] .t-name').map(n => n.textContent), ['Bo & <Li>', 'Sam', 'Noor']);
  assert.equal(q('#duel-start').disabled, true);
  all('[data-pid]')[0].click();
  assert.equal(q('#duel-start').disabled, true);
  all('[data-pid]')[1].click();
  assert.equal(q('#duel-start').disabled, false);
  all('[data-pid]')[2].click();
  assert.deepEqual(chosen(), ['Sam', 'Noor']);
  all('[data-pid]')[2].click();
  assert.deepEqual(chosen(), ['Sam']);
  assert.ok(all('[data-pid]').every(tile => tile.tagName === 'BUTTON'), 'the keyboard reaches them');
  assert.deepEqual(all('[data-pid]').map(tile => tile.getAttribute('aria-pressed')), ['false', 'true', 'false']);
  assert.deepEqual(all('[data-world][aria-pressed=true]').map(b => b.dataset.world), ['garden']);
  q('#duel-back').click();
  assert.equal(titles, 1);
});

test('a new code can be read back, and a wrong code starts nothing', () => {
  q('[data-world="tide"]').click();
  q('#code-make').click();
  assert.equal(parseCode(q('#code-out').textContent).world, 'tide');
  assert.equal(q('#code-in').value, q('#code-out').textContent);
  q('#code-in').value = 'nothing';
  q('#code-in').dispatchEvent(new Event('input', { bubbles: true }));
  q('#code-play').click();
  assert(q('#code-in').isConnected);
  q('#code-in').value = 'g3-k7qz2';
  q('#code-in').dispatchEvent(new Event('input', { bubbles: true }));
  q('#code-play').click();
  assert.equal(q('#code-in'), null);
  assert(q('#duel-go'));
});

test('choosing a player or a world keeps the code, the place and the focus', () => {
  q('#code-make').click();
  const code = q('#code-out').textContent, screen = q('.screen');
  screen.scrollTop = 200;
  all('[data-pid]')[0].click();
  assert(screen.isConnected, 'the same screen stays open');
  assert.equal(q('#code-in').value, code);
  assert.equal(q('#code-out').textContent, code);
  q('#code-in').value = 'G3-K7';
  q('#code-in').dispatchEvent(new Event('input', { bubbles: true }));
  const world = q('[data-world="vines"]');
  world.focus();
  world.click();
  assert.equal(q('#code-in').value, 'G3-K7', 'a half typed code stays');
  assert.equal(document.activeElement.dataset.world, 'vines');
  assert.equal(screen.scrollTop, 200);
});
for (const mode of ['tie','winner','partner']) test(mode + ' shows each local finisher’s real earnings and plants for the right explorer', async () => {
  mountGameShell();
  const g = {
    flowToken: 1, runChamber: vi.fn(), refreshHudCounts() {}, plantDuelSeed: vi.fn(),
    rng: { chance: () => false, int: min => min },
  };
  g.rewards = new RewardService(g);
  const partner = mode === 'partner' ? { name:'Otter', score:200 } : null;
  const local = profiles().slice(0,partner ? 1 : 2);
  const onDone = vi.fn();
  const duel = new Duel(g, local.map(p => p.id), 'tide', 0, { soloChallenge:!!partner, partner, onDone });
  duel.start();
  for (let round=0; round<3; round++) for (const [i,p] of local.entries()) {
    if (i) q('#duel-go').click();
    const go = q('#duel-go');
    go.click();
    go.click();
    await vi.waitFor(() => assert.equal(g.duel,duel));
    assert.equal(g.profile,p);
    for (let j=1; j<=3; j++) {
      assert(duel.nextProblem());
      duel.scoreCorrect(mode === 'winner' && i ? 1 : j);
      p.bananas += 4+i;
      g.solvedInChamber = j;
    }
    const receipt = chestTicket(g,true)();
    duel.chamberDone(receipt);
    duel.chamberDone(receipt);
    go.click();
    assert.equal(p.groveLand?.water ?? 0,round === 2 ? 1 : 0);
    assert(all('.duel-receipt').some(row => row.textContent.includes(p.name)));
  }
  duel._finish();
  assert.equal(g.runChamber.mock.calls.length,3*local.length);
  assert.equal(onDone.mock.calls.length,1);
  assert.deepEqual(onDone.mock.calls[0][0],{ world:'tide',seed:0,score:108 });
  assert.equal(all('.duel-receipt').length,local.length);
  for (const [i,p] of local.entries()) {
    assert.equal(p.bananas,72+9*i);
    assert.equal(p.groveLand.seedTypes,3);
    const row = all('.duel-receipt')[i].textContent;
    assert(row.includes('🍌 +' + p.bananas));
    assert.match(row,/🌱.*Sunflower.*💧/i);
    q('#duel-plant-' + i).click();
    assert.deepEqual(g.plantDuelSeed.mock.calls[i],[p.id,2]);
  }
  assert.equal(profiles().at(-1).bananas,0);
  assert.equal(profiles().at(-1).groveLand,undefined);
  if (partner) assert.match(q('.duel-round').textContent,/Otter: ⭐ 200/);
});
