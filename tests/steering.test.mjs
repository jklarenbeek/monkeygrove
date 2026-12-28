// @vitest-environment happy-dom
import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { Group, OrthographicCamera, PerspectiveCamera, Vector3 } from 'three';
import { World, orbitIsoOffset, screenDirToGridStep } from '../src/world.js';
import { InputController, joystickStepFromVector } from '../src/input.js';
import { Player } from '../src/player.js';
import { cancelAllTweens, updateTweens } from '../src/anim.js';

afterEach(() => {
  cancelAllTweens();
  document.body.replaceChildren();
});

test('screen directions choose the nearest of four hops projected by the actual camera', () => {
  const steps = [[0, 1], [1, 0], [0, -1], [-1, 0]];
  const aspect = 390 / 844;
  for (const camera of [
    new OrthographicCamera(-aspect, aspect, 1, -1, .1, 200),
    new PerspectiveCamera(28, aspect, .1, 200),
  ]) {
    for (let yaw = -180; yaw < 180; yaw += 5) {
      const orbit = yaw * Math.PI / 180;
      camera.position.copy(orbitIsoOffset(orbit));
      camera.lookAt(0, 0, 0);
      camera.updateMatrixWorld();
      const projected = steps.map(([x, z]) => {
        const v = new Vector3(x, 0, z).project(camera);
        return new Vector3(v.x * aspect, v.y, 0).normalize();
      });
      for (let deg = 0; deg < 360; deg += 5) {
        const a = deg * Math.PI / 180;
        const thumb = new Vector3(Math.cos(a), Math.sin(a), 0);
        const [dx, dz] = screenDirToGridStep(thumb.x, thumb.y, orbit);
        const index = steps.findIndex(([x, z]) => x === dx && z === dz);
        const scores = projected.map(p => p.dot(thumb));
        assert.ok(scores[index] >= Math.max(...scores) - 1e-9, `${camera.type} yaw ${yaw}°, input ${deg}°`);
      }
    }
  }
});

test('a slight wobble near a boundary keeps the chosen diagonal until a clear turn', () => {
  const up = [0, -1], left = [-1, 0];
  for (const x of [-1, 0, 1]) assert.deepEqual(joystickStepFromVector({ x, y: -48 }), up);
  assert.deepEqual(joystickStepFromVector({ x: 2, y: -48 }, 0, left), left);
  assert.deepEqual(joystickStepFromVector({ x: 24, y: -48 }, 0, left), up);
  assert.deepEqual(joystickStepFromVector({ x: -40, y: 40 }, 0, up), [0, 1]);
  assert.equal(joystickStepFromVector(null, 0, left), null);
});

function controls() {
  document.body.innerHTML = '<div id="joystick"><div id="joystick-knob"></div></div><div id="screens"></div>';
  const pad = document.querySelector('#joystick');
  pad.getBoundingClientRect = () => ({ left: 44, top: 314, width: 132, height: 132 });
  Object.defineProperty(pad.firstChild, 'offsetWidth', { value: 54 });
  const canvas = document.createElement('canvas');
  const player = new Player(new Group());
  const steps = [];
  player.tryStep = (...step) => steps.push(step);
  const world = { orbit: 0 };
  const input = new InputController({ player, canvas, world, mode: 'hub' });
  input.pickCell = () => null;
  const state = { pointers: new Map() };
  const finger = (dx, dy, pointerId = 1) => ({
    clientX: 110 + dx, clientY: 380 + dy, pointerId, preventDefault() {},
  });
  const down = (...args) => input._onPointerDown(finger(...args), state);
  const move = (...args) => input._onPointerMove(finger(...args), state);
  const end = (type = 'pointerup', id = 1) => input._onPointerEnd({ ...finger(0, 0, id), type }, state);
  return { player, world, input, pad, steps, down, move, end };
}

test('a stationary thumb follows the live camera and reset, just like a swipe or key', () => {
  const { world, input, steps, down, move, end } = controls();
  down(0, 0);
  move(40, -40);
  world.orbit = Math.PI;
  input.update(16);
  world.orbit = 0;
  input.update(16);
  end();
  assert.deepEqual(steps, [[0, -1], [0, 1], [0, -1]]);
  world.orbit = Math.PI / 2;
  input._finishSwipe({ clientX: 40, clientY: -40 }, { x: 0, y: 0 });
  for (const code of ['ArrowUp', 'KeyW']) input._onKeyDown({ code, preventDefault() {} });
  assert.deepEqual(steps.slice(3), [[1, 0], [1, 0], [1, 0]]);
});

test('the real pad bounds and centre govern pickup, drift, extra touches and release', () => {
  const { player, pad, steps, down, move, end } = controls();
  down(0, -127);
  assert.equal(pad.classList.contains('active'), false);
  end('pointercancel');
  down(17, 0);
  move(16, 1);
  assert.deepEqual(steps, []);
  move(44, 0);
  move(15, 0);
  assert.deepEqual(steps, [[1, 0]]);
  down(-42, 0, 2);
  end('pointerup', 2);
  assert.equal(player.moveIntent.key, '1,0');
  move(0, 0);
  assert.equal(player.moveIntent, null);
  end();
  down(-36, -36);
  assert.equal(player.moveIntent.key, '-1,0');
  end('lostpointercapture');
  assert.equal(player.moveIntent, null);
  assert.equal(pad.classList.contains('active'), false);
});

test('an overlay or a scene change ends steering before a repeat', () => {
  for (const reason of ['modal', 'transitioning', 'locked']) {
    const { input, player, down, steps } = controls();
    down(36, 36);
    if (reason === 'modal') document.querySelector('#screens').innerHTML = '<div class="screen"></div>';
    if (reason === 'transitioning') input.game.transitioning = true;
    if (reason === 'locked') player.locked = true;
    input.update(500);
    assert.deepEqual(steps, [[1, 0]]);
    assert.equal(player.moveIntent, null);
  }
});

test('lifting mid-hop finishes one landing and discards a pending turn or repeat', () => {
  for (const turn of [false, true]) {
    const p = new Player(new Group());
    p.sfx = false;
    p.place = {
      cellAt: () => ({ walk: true }), canWalk: () => true,
      worldPos: (x, z) => new Vector3(x, 0, z),
    };
    p.setMoveIntent(1, 0);
    if (turn) p.setMoveIntent(0, -1);
    p.updateMoveIntent(300);
    p.clearMoveIntent();
    assert.deepEqual(p.queue, []);
    updateTweens(300);
    assert.deepEqual([p.x, p.z, p.hopping], [1, 0, false]);
    p.tryStep(1, 0);
    p.tryStep(0, -1);
    assert.deepEqual(p.queue, [{ dx: 0, dz: -1 }], 'discrete key presses still queue');
    cancelAllTweens();
  }
});

test('two-finger pan follows the view after a half-turn', () => {
  const pan = new Vector3();
  const view = { baseVSpan: 20, zoom: 2, pan, orbit: 0, _clampPan() {} };
  World.prototype.panByPixels.call(view, 60, 25);
  assert.ok(pan.length() > 0);
  view.orbit = Math.PI;
  World.prototype.panByPixels.call(view, 60, 25);
  assert.ok(pan.length() < 1e-9);
});

test('a mouse shows a hand above whatever does something, and a finger never asks', async () => {
  const { input, world } = controls(), state = { pointers: new Map() };
  let asked = 0;
  input.game.place = {};
  input._pickCellAt = x => { asked++; return x > 200 ? { x: 1, z: 1, target: true } : { x: 2, z: 2 }; };
  world.magnetPick = x => (x > 150 && x <= 200 ? { x: 1, z: 1 } : null);
  const move = (clientX, pointerType = 'mouse') => input._onPointerMove({ clientX, clientY: 9, pointerId: 1, pointerType }, state);
  const look = async (...at) => { at.forEach(x => move(x)); await new Promise(done => setTimeout(done, 130)); return input.canvas.style.cursor; };
  assert.equal(await look(10, 90, 250), 'pointer', 'on the thing');
  assert.equal(asked, 1, 'many moves, one look');
  assert.equal(await look(180), 'pointer', 'beside it');
  assert.equal(await look(100), '', 'on the ground');
  input.game.mode = 'title';
  assert.equal(await look(250), '');
  asked = 0;
  move(250, 'touch');
  await new Promise(done => setTimeout(done, 130));
  assert.equal(asked, 0);
});
