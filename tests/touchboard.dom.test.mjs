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

const lesson = (correct = 0) => {
  document.body.innerHTML = '<div id="hud"><div id="top-stack"></div><div id="banner"></div></div>';
  // As the verb keeps them: the right stone first.
  const stones = [[5, 5, 760], [1, 1, 67], [6, 2, 758], [2, 7, 759]].map(([x, z, value], i) => ({ x, z, choice: { value, tag: i ? 'other' : 'correct' } }));
  const player = { x: 3, z: 3, carrying: null }, idle = { last: performance.now() };
  const board = new TouchBoard({
    mode: 'chamber', problem: { kind: 'fetch' }, world: { screenPos: p => p }, player, idle, profile: { stats: { correct } },
    place: { worldPos: (x, z) => ({ x: 60 + x * 70, y: 200 + z * 60 }) },
    verb: { stones, ctx: { place: { markers: { A: [{ x: 4, z: 4 }] } }, player } },
  });
  const said = () => board.buttons.filter(b => b.classList.contains('pointed')).map(b => b.textContent);
  expect(board.since).toBeGreaterThan(0); // the time to load the lesson does not count
  board.since = -Infinity;
  const after = ms => { idle.last = performance.now() - ms; board.update(60); return said(); };
  return { board, player, after };
};

it('tells the numbers in the order of the board, not with the right one first', () => {
  const { board } = lesson();
  board.update(60);
  expect(board.buttons.map(b => b.textContent)).toEqual(['67', '758', '759', '760']);
});

it('points a newcomer who waits past every stone, and to the altar with a stone in hand', () => {
  const { player, after } = lesson();
  expect(after(7000)).toEqual([]);
  expect([8100, 9700, 11300, 12900, 14500].map(ms => after(ms)[0])).toEqual(['67', '758', '759', '760', '67']);
  player.carrying = {};
  expect(after(9000)).toEqual(['✨']);
  expect(after(100)).toEqual([]); // a touch sends the hand away
});

it('leaves everybody who has given a right answer alone', () => {
  expect(lesson(1).after(20000)).toEqual([]);
});
