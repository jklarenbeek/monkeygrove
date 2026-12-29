// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { chestTicket } from '../src/chamber/chest.js';
import { chamberPrize } from '../src/atlas/seedprize.js';
import { readGrove } from '../src/atlas/grove.js';
import { createProfile, persistNow } from '../src/state.js';
import { setLang } from '../src/i18n.js';
import { Duel } from '../src/duel.js';
import { RewardService } from '../src/rewards.js';

beforeEach(() => {
  localStorage.clear();
  setLang('en');
});
afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

function chamber() {
  const g = {
    profile: createProfile('Explorer'), flowToken: 3, chamberIndex: 1,
    lastHubEntry: { type:'portal', worldId:'tide' }, currentWorld:'stump',
    rng: { chance: () => true, pick: hats => hats[0], int: (_min, max) => max },
    atlas: { chamberPrize },
  };
  g.rewards = new RewardService(g);
  return g;
}

test('retries keep the rolled chest together and restore the old landing and quest until saved', () => {
  const g = chamber(), p = g.profile;
  p.flags.firstQuest = 'tide';
  p.groveLand = { plots:{ tide:{ flags:2 }, home:{ crop:2,watered:true } }, water:4, streak:3 };
  p.bananas = 24;
  p.egg.points = 5;
  p.stats.correct = 3;
  assert(persistNow());
  const before = structuredClone(p);
  const old = localStorage.getItem('monkeygrove.save');
  const roll = vi.spyOn(g.rewards,'rollChest');
  const collect = chestTicket(g,false);
  vi.stubGlobal('localStorage',{ getItem: () => old, setItem: () => { throw Error('full'); } });
  assert(!collect());
  assert(!collect());
  assert.deepEqual(p,before);
  vi.unstubAllGlobals();
  assert.equal(localStorage.getItem('monkeygrove.save'),old);
  const paid = collect();
  assert(paid.guided);
  assert.equal(paid.seed,1);
  assert(paid.rewards.includes('💧 +1'));
  assert.equal(p.bananas,42);
  assert.equal(p.egg.points,8);
  assert.equal(p.owned.hats.length,1);
  assert.equal(p.stats.chambers,1);
  assert.equal(p.stats.correct,3);
  assert.equal(p.flags.firstQuest,'garden');
  assert.equal(p.flags.questPlot,'tide');
  assert.equal(p.groveLand.streak,0);
  assert.equal(p.groveLand.water,5);
  assert.equal(p.groveLand.plots.tide.flags,3);
  assert.equal(p.groveLand.plots.stump.flags,0);
  assert(p.groveLand.plots.home.watered);
  const raw = localStorage.getItem('monkeygrove.save');
  assert.equal(collect(),paid);
  assert.equal(roll.mock.calls.length,1);
  assert.equal(localStorage.getItem('monkeygrove.save'),raw);
});

test('each newly solved chamber gets a plantable seed, including after the last variety', () => {
  const g = chamber(), p = g.profile;
  for (let i=1; i<=9; i++) {
    g.flowToken++;
    g.chamberIndex = i;
    const collect = chestTicket(g,true);
    const prize = collect();
    assert.equal(prize.seed,Math.min(i,8));
    assert.equal(collect(),prize);
    assert.equal(p.groveLand.water,i);
    assert.equal(p.groveLand.streak,i);
    assert.equal(p.groveLand.plots.tide.flags,i);
    if (i > 7) assert.match(prize.rewards.join(' '),/🌱\s\+1 Starflower/);
    const saved = JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0];
    assert.deepEqual(readGrove(saved.groveLand),p.groveLand);
  }
  assert.equal(p.groveLand.seedTypes,255);
  assert.equal(p.groveLand.starSeeds,2);
  assert.equal(p.groveLand.plots.home.gardenSize,5);
});

test('a stale chamber, deleted tab save or sibling can never collect the other player’s prize', () => {
  const g = chamber(), p = g.profile;
  const old = chestTicket(g,true);
  g.flowToken++;
  assert(!old());
  const other = chestTicket(g,true);
  const sibling = createProfile('Sibling');
  assert(!other());
  assert.equal(p.stats.chambers,0);
  assert.equal(sibling.stats.chambers,0);
  assert.equal(sibling.bananas,0);
  g.profile = sibling;
  const stale = chestTicket(g,true);
  localStorage.removeItem('monkeygrove.save');
  assert(!stale());
  assert.equal(localStorage.getItem('monkeygrove.save'),null);
});

test('unfinished duel and non-portal chests keep their own prizes without an island flag or garden credit', () => {
  for (const overrides of [{ duel:{} },{ lastHubEntry:null }]) {
    const g = Object.assign(chamber(),overrides);
    const before = g.profile.groveLand;
    const prize = chestTicket(g,true)();
    assert.equal(prize.seed,undefined);
    assert.equal(g.profile.groveLand,before);
    assert.equal(g.profile.bananas,18);
    assert.equal(g.profile.stats.chambers,1);
  }
});
test('only the final solved duel turn pays a garden prize, with its chest, exactly once', () => {
  const g = chamber(), p = g.profile;
  const duel = g.duel = new Duel(g, [p.id], 'tide', 0, { soloChallenge:true });
  p.flags.firstQuest = 'tide';
  p.groveLand = readGrove({ seedTypes:255, water:4, starSeeds:2 });
  g.solvedInChamber = 3;
  for (const i of [0,1]) {
    g.chamberIndex = duel.round = i;
    assert.equal(chestTicket(g,true)().duelPrize,undefined);
    assert.equal(p.groveLand.water,4);
  }
  g.chamberIndex = duel.round = 2;
  duel.queue = [{},{}];
  assert.equal(duel.finishPrize(p),undefined);
  duel.queue = [];
  g.solvedInChamber = 2;
  assert.equal(duel.finishPrize(p),undefined);
  g.solvedInChamber = 3;
  assert.equal(duel.finishPrize({ id:'someone else' }),undefined);
  const old = localStorage.getItem('monkeygrove.save');
  const before = structuredClone(p);
  const collect = chestTicket(g,false);
  g.duel = null;
  assert(!collect());
  g.duel = duel;
  vi.stubGlobal('localStorage',{ getItem: () => old, setItem: () => { throw Error('full'); } });
  assert(!collect());
  assert(!collect());
  assert.deepEqual(p,before);
  vi.unstubAllGlobals();
  const paid = collect();
  assert.deepEqual(paid.duelPrize,{ bananas:0,seed:8,water:1 });
  assert.equal(collect(),paid);
  assert.equal(p.stats.chambers,3);
  assert.equal(p.bananas,before.bananas+20);
  assert.equal(p.egg.points,before.egg.points+3);
  assert.equal(p.groveLand.water,5);
  assert.equal(p.groveLand.starSeeds,3);
  assert.equal(p.groveLand.plots.tide.flags,0);
  assert.equal(p.flags.firstQuest,'tide');
  assert.deepEqual(JSON.parse(localStorage.getItem('monkeygrove.save')).profiles[0].groveLand,p.groveLand);
});
