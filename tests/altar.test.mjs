import assert from 'node:assert/strict';
import { test } from 'vitest';
import { FetchVerb } from '../src/verbs/FetchVerb.js';

function setup() {
  const altar = { x: 4, z: 2 };
  const ctx = {
    player: {
      x: 1, z: 2, carrying: {}, carryData: { value: 88 }, queue: [],
      pathTo(x, z) { this.queue = [{ x: 2, z: 2 }, { x, z }]; return true; },
      face() {}, dropCarry() { return { mesh: {}, data: this.carryData }; },
    },
    place: { markers: { A: [altar] }, cellAt: () => ({ walk: true }) },
    hud: { setAction() {} },
  };
  const verb = new FetchVerb(ctx);
  verb.stones = [2, 3].map(x => ({
    x, z: 2, pickUpMesh() { assert.fail('an intermediate choice replaced the stone in hand'); },
  }));
  verb.pots = [];
  verb._deliver = (_, choice) => { verb.delivery = choice.value; };
  return verb;
}

test('the 88 stone reaches the altar even with a pedestal en route and on the target square', () => {
  const verb = setup();
  assert(verb.onCellTap(4, 2));
  const player = verb.ctx.player;
  for (const x of [2, 3]) {
    player.queue.shift();
    verb.onArrive(x, 2);
    assert.equal(verb.delivery, x === 2 ? undefined : 88);
  }
  assert.equal(verb.pendingDeliver, null);
});

test('a new destination cancels automatic delivery', () => {
  const verb = setup();
  assert(verb.onCellTap(4, 2));
  assert.equal(verb.onCellTap(3, 5), false);
  assert.equal(verb.pendingDeliver, null);
  verb.onArrive(3, 5);
  assert.equal(verb.delivery, undefined);
});

// The monkey stands on 5,5 with the right answer under its feet and a wrong one in its hands.
function standingOnAnswer() {
  const verb = setup();
  const { player } = verb.ctx;
  Object.assign(player, { x: 5, z: 5, carrying: null, hopping: false,
    carry(mesh, data) { this.carrying = mesh; this.carryData = data; } });
  verb.stones = [{ x: 5, z: 5, choice: { value: 6, tag: 'correct' }, taken: false,
    pickUpMesh() { this.taken = true; return {}; } }];
  return { verb, player };
}

test('tapping the stone under the monkey picks it up', () => {
  const { verb, player } = standingOnAnswer();
  assert.equal(verb.onCellTap(5, 5), true);
  assert.equal(player.carryData.value, 6);
});

test('impatient taps right after picking a stone do not swap it back', () => {
  const { verb, player } = standingOnAnswer();
  verb.onArrive(5, 5);
  verb.stones.push({ x: 5, z: 5, choice: { value: 8 }, taken: false,
    pickUpMesh() { assert.fail('the extra tap swapped the stone back'); } });
  assert.equal(verb.onCellTap(5, 5), true);
  assert.equal(player.carryData.value, 6);
});

test('a tap on the stone the monkey is just leaving is left to the walk', () => {
  const { verb, player } = standingOnAnswer();
  player.hopping = true;
  assert.equal(verb.onCellTap(5, 5), false);
  assert.equal(player.carrying, null);
});
