// @vitest-environment happy-dom
import { expect, it } from 'vitest';
import { TouchBoard } from '../src/touchboard.js';

it('leaves the labels alone until something moves', () => {
  document.body.innerHTML = '<div id="hud"><div id="top-stack"></div><div id="banner"></div></div>';
  const stone = (x, value) => ({ x, z: 3, choice: { value } });
  const stones = [stone(1, 5), stone(2, 6), stone(6, 7)];
  let shift = 0;
  const game = {
    mode: 'chamber', problem: { kind: 'fetch' }, world: { screenPos: p => p },
    place: { worldPos: (x, z) => ({ x: 100 + x * 80 + shift, y: 200 + z * 40 }) },
    verb: { stones, ctx: { place: { markers: {} }, player: { carrying: null } } },
  };
  const board = new TouchBoard(game);
  board.update(60);
  const [a, b, c] = board.buttons;
  const home = b.style.left;
  expect([a, b, c].map(x => x.textContent)).toEqual(['5', '6', '7']);

  b.style.left = '1px';
  board.update(60);
  expect(b.style.left).toBe('1px'); // nothing moved, nothing placed

  shift = 30; // the camera travels
  board.update(60);
  expect(parseFloat(b.style.left)).toBe(parseFloat(home) + 30);

  stones[0].taken = true; // the labels move up one place in the row
  board.update(60);
  expect(board.buttons.map(x => x.textContent)).toEqual(['6', '7']);
  expect(board.buttons[0].style.left).toBe(`${parseFloat(home) + 30}px`);
  board.destroy();
});

it('shows every number once: on the badge, or on the stone when the badge is out of view', () => {
  document.body.innerHTML = '<div id="hud"><div id="top-stack"></div><div id="banner"></div></div>';
  const stone = (x, value) => ({ x, z: 3, choice: { value }, label: { visible: true } });
  const near = stone(1, 5), far = stone(900, 6);
  const board = new TouchBoard({
    mode: 'chamber', problem: { kind: 'fetch' }, world: { screenPos: p => p },
    place: { worldPos: (x, z) => ({ x: 100 + x * 60, y: 200 + z * 40 }) },
    verb: { stones: [near, far], ctx: { place: { markers: {} }, player: { carrying: null } } },
  });
  board.update(60);
  expect(board.buttons.map(b => b.hidden)).toEqual([false, true]);
  expect([near.label.visible, far.label.visible]).toEqual([false, true]);
  board.destroy();
  expect(near.label.visible).toBe(true);
});

it('steps aside for the explorer at the start, and stands still while they walk', () => {
  document.body.innerHTML = '<div id="hud"><div id="top-stack"></div><div id="banner"></div></div>';
  const stone = { x: 2, z: 3, choice: { value: 5 }, label: { visible: true } };
  const player = { x: 2, z: 2.6, carrying: null };
  const board = new TouchBoard({
    mode: 'chamber', problem: { kind: 'fetch' }, world: { screenPos: p => p }, player,
    place: { worldPos: (x, z) => ({ x: 100 + x * 60, y: 200 + z * 40 }) },
    verb: { stones: [stone], ctx: { place: { markers: {} }, player } },
  });
  const spot = () => [board.buttons[0].style.left, board.buttons[0].style.top];
  board.update(60);
  const first = spot();
  expect(Math.max(Math.abs(parseFloat(first[0]) + 24 - 220), Math.abs(parseFloat(first[1]) + 24 - 304))).toBeGreaterThanOrEqual(30);
  Object.assign(player, { x: 4, z: 5 });
  board.sight = null; // and the window changed too
  board.update(60);
  expect(spot()).toEqual(first);
});
