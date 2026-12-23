import { test } from 'vitest';
import assert from 'node:assert/strict';
import { deal, buy, bill, rescue } from '../src/town/loaves.js';

function play(rule, price) {
  const round = deal(rule, price);
  for (const i of [0, 1, 0, 1]) buy(round, i);
  return round;
}

test('all queue choices conserve play coins, stock and costs, including unsold bread', () => {
  for (const rule of ['open', 'lock', 'pact', 'late', 'oven', 'club']) {
    for (let mask = 0; mask < 16; mask++) {
      const r = deal(rule, 1);
      for (let tap = 0; tap < 4; tap++) {
        const before = bill(r), i = (mask >> tap) & 1;
        const changed = buy(r, i);
        const { cash, stalls, receipts, fed } = bill(r);
        assert.equal(fed, before.fed + Number(changed));
        assert.equal(cash + receipts.reduce((n, row) => n + row.sales, 0), 10);
        assert.equal(fed + stalls[0].left + stalls[1].left, rule === 'late' ? 2 : 4);
        assert(stalls.every(s => s.left >= 0) && cash >= 0);
        assert(receipts.every(row => row.gain + row.paid === row.sales));
      }
    }
  }
});

test('two signs can be one monopoly, two independent bakers or two price fixers', () => {
  const open = bill(play('open')), lock = bill(play('lock')), pact = bill(play('pact'));
  assert.deepEqual(open.stalls.map(s => s.owner), [0,1]);
  assert.deepEqual(lock.stalls.map(s => s.owner), [0,0]);
  assert.deepEqual(pact.stalls.map(s => s.owner), [0,1]);
  assert.equal(open.fed, 4);
  for (const b of [lock, pact]) {
    assert.equal(b.cash, open.cash);
    assert.equal(b.cash, 2);
    assert.equal(b.fed, 2);
    assert(b.stuck);
  }
  assert.deepEqual(lock.receipts, [{ sales: 8, paid: 4, gain: 4 }]);
  const same = deal('pact');
  assert(buy(same, 1) && buy(same, 1));
  assert.equal(buy(same, 0), false);
  assert.deepEqual(bill(same).receipts.map(r => r.gain), [-2, 6]);
});

test('temporary sole supply admits a newcomer and a common oven leaves pricing independent', () => {
  const late = play('late');
  assert(!bill(late).stuck);
  assert.equal(bill(late).fed, 2);
  late.rule = 'open';
  assert(buy(late, 1) && buy(late, 1));
  assert.deepEqual(bill(late), bill(play('open')));
  const club = bill(play('club')), keep = bill(play('oven')), lower = bill(play('oven', 1));
  assert.deepEqual(club.receipts.map(r => r.paid), [1,2]);
  assert.deepEqual(keep.receipts.map(r => r.gain), [3,3]);
  assert.deepEqual(lower.receipts.map(r => r.gain), [1,3]);
  assert.equal(lower.cash - keep.cash, 2);
});

test('pay only for a restored, explained market and protect first evidence on replay', () => {
  const p = { flags: {} };
  let count = 0;
  const pay = () => ++count;
  for (const rule of ['lock', 'pact']) {
    const answer = rule === 'lock' ? 'blocked' : 'agreed';
    const g = { before: play(rule), round: deal() };
    assert(!rescue(p, g, answer, pay));
    g.round = play('club');
    assert(!rescue(p, g, answer, pay));
    g.round = play('open');
    assert(!rescue(p, g, 'tool', pay));
    assert(!rescue(p, g, answer, () => null));
    assert(g.error && !g.done);
    assert(rescue(p, g, answer, pay));
    assert(!rescue(p, g, answer, pay));
    assert(rescue(p, { before: g.before, round: g.round }, answer, pay));
  }
  assert.deepEqual(p.flags, { picnicLock: 'help', picnicPact: 'help' });
  assert.equal(count, 2);
});
