// @vitest-environment happy-dom
import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { wayBack } from '../src/screens/wayback.js';

const place = (el, top, height = 50) => { el.getBoundingClientRect = () => ({ top, bottom: top + height, left: 10, width: 50, height }); };

test('the way back follows a long page and presses the real button', async () => {
  document.body.innerHTML = '<div id="screens"><div class="screen"><header><button id="atlas-close">‹</button><h2>Map</h2></header></div></div>';
  const host = document.getElementById('screens'), page = host.firstElementChild, real = document.getElementById('atlas-close');
  const copy = wayBack(host), pressed = vi.fn();
  real.onclick = pressed;
  place(page, 0, 700);
  const scroll = top => { place(real, 10 - top); page.dispatchEvent(new Event('scroll')); };
  scroll(20);
  assert.equal(copy.hidden, true, 'the real one is still in view');
  scroll(400);
  assert.equal(copy.hidden, false);
  assert.equal(copy.textContent, '‹');
  assert.equal(copy.style.left, '35px');
  assert.equal(copy.getAttribute('aria-hidden'), 'true');
  scroll(0);
  assert.equal(copy.hidden, true);
  scroll(400);
  copy.click();
  assert.equal(pressed.mock.calls.length, 1);
  assert.equal(copy.hidden, true);
  scroll(400);
  host.innerHTML = '<div class="screen">Another page</div>';
  await new Promise(done => { setTimeout(done, 5); });
  assert.equal(copy.hidden, true, 'gone with its page');
});
