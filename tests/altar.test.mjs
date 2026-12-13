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
