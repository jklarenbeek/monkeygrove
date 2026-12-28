// @vitest-environment happy-dom
// The kitchen and the farm lie behind their pages: only a picture, never in the way.
import { beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { backdrop } from '../src/screens/backdrop.js';
import { kitchen } from '../src/screens/kitchen.js';
import { showBusinessPayment, showBusinessPrep } from '../src/screens/business.js';
import { RECIPES } from '../src/business/data.js';

beforeEach(() => { document.body.innerHTML = '<div id="screens"></div>'; });
const recipe = pizza => Object.values(RECIPES).find(r => (r.kind === 'pizza') === pizza).id;

test('a picture is drawn once for a tall screen and once for a wide one', () => {
  const asked = [], view = backdrop(wide => { asked.push(wide); return wide ? 'wide' : 'tall'; });
  const size = (w, h) => { window.innerWidth = w; window.innerHeight = h; return view()[1].innerHTML; };
  assert.deepEqual([size(360, 640), size(360, 600), size(640, 360), size(360, 640)], ['tall', 'tall', 'wide', 'tall']);
  assert.deepEqual(asked, [false, true]);
  assert.equal(view()[1]['aria-hidden'], 'true');
});

test('the picture follows the hour of the island, and each hour is drawn once', () => {
  const asked = [], view = backdrop((wide, hour) => { asked.push(hour); return hour; });
  window.innerWidth = 360; window.innerHeight = 640;
  vi.useFakeTimers();
  const at = clock => { vi.setSystemTime(new Date(2026, 5, 10, clock)); return view()[1].innerHTML; };
  try { assert.deepEqual([12, 0, 13, 1].map(at), ['day', 'night', 'day', 'night']); } finally { vi.useRealTimers(); }
  assert.deepEqual(asked, ['day', 'night']);
  assert.equal(new Set(['dawn', 'day', 'dusk', 'night'].map(hour => kitchen(true, false, hour))).size, 4);
});

test('each shop has its own kitchen, and the work goes on in front of it', () => {
  assert.notEqual(kitchen(true, false), kitchen(false, false));
  for (const pizza of [true, false]) for (const wide of [true, false]) assert.ok(kitchen(pizza, wide).length < 130_000);
  const seen = [true, false].map(pizza => {
    showBusinessPayment({ task: { id: 'a', mode: 'money_make_amounts', expected: { amountCents: 500 } }, order: { customerId: 'bunny', recipeId: recipe(pizza) }, onSubmit: () => ({ correct: true }), onClose() {} });
    const screen = document.querySelector('.screen'), view = screen.querySelector('.page-view');
    assert.equal(screen.firstElementChild, view);
    assert.equal(view.querySelectorAll('button, a, [tabindex]').length, 0);
    const svg = view.firstElementChild;
    document.querySelector('[data-money="500"]').click();
    assert.equal(document.querySelector('.page-view').firstElementChild, svg, 'a tap does not draw the kitchen again');
    return view.innerHTML;
  });
  assert.notEqual(seen[0], seen[1]);
});

test('making something by hand happens in the kitchen too', () => {
  showBusinessPrep({ task: { id: 'b', mode: 'tray_array', expected: { total: 12 } }, order: { recipeId: recipe(false) }, onSubmit: () => ({ correct: true }), onClose() {} });
  assert.ok(document.querySelector('.hand-task > .page-view svg'));
});
