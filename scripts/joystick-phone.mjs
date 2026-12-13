// Drive the real canvas with Chromium touch events. The release runs through
// the offline cache. Development also checks the actual landings and camera.
import assert from 'node:assert/strict';
import { playFromFerry } from './phone.mjs';

async function readPad(page) {
  return page.evaluate(() => {
    const pad = document.getElementById('joystick');
    const knob = document.getElementById('joystick-knob');
    const { m41: x, m42: y } = new DOMMatrix(knob.style.transform || undefined);
    const result = { active: pad.classList.contains('active'), knob: [x, y] };
    const game = window.__game;
    if (game?.player) {
      const { x, z, moveIntent, queue } = game.player;
      const project = (i, j) => game.world.screenPos(game.place.worldPos(i, j));
      Object.assign(result, { cell: [x, z], queued: queue.length, step: moveIntent?.key ?? null });
      if (moveIntent) {
        const a = project(x, z), b = project(x + moveIntent.dx, z + moveIntent.dz);
        result.pixels = [b.x - a.x, b.y - a.y].map(n => Math.round(n * 10) / 10);
      }
    }
    return result;
  });
}

function assertReleased(state) {
  assert.equal(state.active, false);
  assert.deepEqual(state.knob, [0, 0]);
  if (state.cell) {
    assert.equal(state.step, null);
    assert.equal(state.queued, 0);
  }
}

await playFromFerry('steering', async ({ page, tap, size, shot, production, errors }) => {
  const session = await page.context().newCDPSession(page);
  const event = (type, ...points) => session.send('Input.dispatchTouchEvent', {
    type, touchPoints: points.map(([x, y], i) => ({ x, y, id: i + 1 })),
  });
  const centre = () => page.locator('#joystick').evaluate(el => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  });
  const wait = ms => page.waitForTimeout(ms);
  const settle = async () => {
    if (production) await wait(750);
    else await page.waitForFunction(() => !window.__game.player.hopping);
    const state = await readPad(page);
    assertReleased(state);
    return state;
  };
  const push = async (label, dx, dy, end = 'touchEnd') => {
    const [x, y] = await centre();
    const before = await readPad(page);
    await event('touchStart', [x, y]);
    await event('touchMove', [x + dx, y + dy]);
    const held = await readPad(page);
    await event(end);
    const after = await settle();
    console.log(label, JSON.stringify({ thumb: [dx, dy], held, landed: after.cell }));
    assert.ok(held.active && held.knob[0] * dx > 0 && held.knob[1] * dy > 0, label);
    if (!production) {
      assert.ok(held.pixels[0] * dx > 0 && held.pixels[1] * dy > 0, label);
      const step = held.step.split(',').map(Number);
      assert.deepEqual(after.cell, before.cell.map((v, i) => v + step[i]), label);
    }
  };

  await tap('#trip-home');
  await page.locator('#joystick').waitFor();
  await wait(850);
  await push('Portrait island beyond the rim', 88, -83);
  await push('Portrait cancel', -32, 32, 'touchCancel');
  const [x, y] = await centre();
  await event('touchStart', [x + 39, y]);
  const rim = await readPad(page);
  await event('touchMove', [x + 15, y]);
  const inward = await readPad(page);
  await event('touchEnd');
  await settle();
  assert.ok(rim.knob[0] > inward.knob[0] && inward.knob[0] > 0, 'stay right of centre');
  await event('touchStart', [x, y - 127]);
  assertReleased(await readPad(page));
  await event('touchCancel');

  await size(844, 390);
  await tap('#btn-villages');
  await tap('[data-do=shops]');
  await tap('[data-do=bakery]');
  await page.locator('#joystick').waitFor();
  await wait(2650);
  for (const [label, rotate] of [['bakery', 0], ['turned', -524], ['reset', 0], ['quarter', -262]]) {
    if (rotate) {
      await event('touchStart', [748, 209]);
      await event('touchMove', [748 + rotate, 209]);
      await event('touchEnd');
    } else if (label === 'reset') await tap('#btn-camera-reset');
    await wait(400);
    await shot(label + '-before');
    await push(label + ' up-right', 38, -38);
    await shot(label + '-after');
    await push(label + ' return', -38, 38);
  }

  // Keep the first thumb down while the second turns the view another 180°.
  const [bx, by] = await centre();
  const thumb = [bx + 38, by - 38];
  await event('touchStart', [bx, by]);
  await event('touchMove', thumb);
  const first = await readPad(page);
  await event('touchStart', thumb, [748, 209]);
  await event('touchMove', thumb, [224, 209]);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const turned = await readPad(page);
  await event('touchCancel');
  await settle();
  console.log('Turn while holding', JSON.stringify({ first, turned }));
  assert.ok(turned.active);
  assert.deepEqual(turned.knob, first.knob);
  if (!production) {
    assert.notEqual(turned.step, first.step);
    assert.ok(turned.pixels[0] > 0 && turned.pixels[1] < 0);
  }
  assert.deepEqual(errors, []);
});
