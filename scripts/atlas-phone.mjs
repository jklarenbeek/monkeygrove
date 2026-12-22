import assert from 'node:assert/strict';
import { playFromStart } from './phone.mjs';
import { puzzle } from '../src/atlas/academy.js';

// Use Chrome's actual audio graph. Deny the first start attempt and require
// another gesture. Sample the music gain node, excluding clicks and ambience.
function audioProbe() {
  const Base = window.AudioContext;
  let tries = 0;
  window.AudioContext = class extends Base {
    constructor(...args) {
      super(...args);
      window.soundContext = this;
      this.suspend();
      window.musicGains = [];
    }
    resume() {
      window.resumeTries = ++tries;
      if (tries < 2) return Promise.reject(new Error('Simulated blocked start'));
      return super.resume();
    }
    createGain() {
      const gain = super.createGain();
      if (window.musicGains.length < 5) window.musicGains.push(gain);
      return gain;
    }
  };
}

async function hear(page) {
  await page.waitForFunction(() => window.resumeTries >= 2 && window.soundContext.state === 'running');
  await page.evaluate(() => {
    const meter = window.meter = window.soundContext.createAnalyser();
    window.musicGains.find(g => g.gain.value === .25).connect(meter);
  });
  await page.waitForFunction(() => {
    const a = new Float32Array(window.meter.fftSize);
    window.meter.getFloatTimeDomainData(a);
    return a.some(x => Math.abs(x) > .00001);
  });
  console.log('Measured music after a rejected first start without a visibility change');
}

async function garden({ tap, shot, profile, page }) {
  await tap('#my-plot');
  await shot('garden');
  await tap('#plant-1');
  await tap('#answer-14');
  assert.equal((await profile()).groveLand.plots.home.watered, false);
  await tap('#answer-12');
  assert.match(await page.locator('#trade-0').innerText(), /6 × 🍌2 = 🍌12/);
  assert.match(await page.locator('#trade-1').innerText(), /3 × 🍌2 = 🍌6\s+🎁 3 🥕/);
  await shot('harvest-choices');
  await tap('#trade-1');
  await shot('profit');
  await tap('#answer-2');
  await tap('#answer-3');
  assert.equal((await profile()).bananas, 7);
  assert.equal((await profile()).groveLand.shared, 3);
  await tap('#design');
  assert.match(await page.locator('#goal-0').innerText(), /Nog 🍌5 nodig/);
  await tap('#goal-1');
  assert.equal((await profile()).groveLand.plots.home.goal, 1);
  await tap('#goal-1');
  assert.equal((await profile()).groveLand.plots.home.goal, undefined);
  await tap('#goal-0');
  assert.equal((await profile()).bananas, 7);
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-atlas');
  await tap('#my-plot');
  const meter = page.locator('.at-card progress');
  assert.equal(await meter.getAttribute('max'), '12');
  assert.equal(await meter.getAttribute('value'), '7');
  await shot('savings');
  await tap('#plant-2');
  assert.equal(await meter.getAttribute('value'), '1');
  await tap('#answer-16');
  await tap('#trade-0');
  await tap('#answer-18');
  assert.equal(await meter.getAttribute('value'), '12');
  assert.equal((await profile()).bananas, 25);
  assert.equal((await profile()).groveLand.plots.home.house, null);
  await shot('goal-ready');
  await tap('#view');
  await shot('my-land');
}

async function retryStarSave(page, tap, profile, answer) {
  const before = await profile();
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'monkeygrove.save') {
        Storage.prototype.setItem = write;
        throw new DOMException('Storage full', 'QuotaExceededError');
      }
      return write.call(this, key, value);
    };
  });
  await tap('#check');
  assert.match(await page.locator('.at-note').innerText(), /Opslaan lukt nu niet/);
  assert.equal(await page.locator('output').innerText(), String(answer));
  assert.equal(await page.locator('#again').count(), 0);
  assert.deepEqual(await profile(), before);
}

async function sky({ tap, shot, profile, page }) {
  await tap('#academy');
  const balance = (await profile()).bananas;
  for (let k = 0; k < 6; k++) {
    const q = puzzle(k, 'nl');
    assert.equal(await page.locator('.at-formula').innerText(), q.line.replace(/ +/g, ' '));
    if (k === 0) await tap('#clue');
    if (k === 1) await shot('negative');
    for (const c of String(q.answer)) await tap('#digit' + c);
    if (k < 2) await retryStarSave(page, tap, profile, q.answer);
    await tap('#check');
    const saved = await profile();
    assert.equal(saved.bananas, balance + 6 * (k + 1));
    assert.equal(saved.groveLand.stars, k + 1);
    assert.equal(saved.groveLand.solo, k);
    await tap('#again');
  }
  assert.equal((await profile()).groveLand.stars, 6);
  assert.equal((await profile()).groveLand.solo, 5);
  await tap('#atlas-close');
}

// A pressed button may look different, but it must stay under the pointer.
// Check the top border separately from the regular centre taps below.
async function mapEdge(page, tap) {
  const map = page.locator('#btn-atlas');
  const { x, y, width } = await map.boundingBox();
  await page.mouse.move(x + width / 2, y + 1);
  await page.mouse.down();
  await page.waitForTimeout(180);
  assert.equal((await map.boundingBox()).y, y);
  await page.mouse.up();
  await page.locator('.at-map').waitFor();
  await tap('#atlas-close');
}

await playFromStart('atlas', async phone => {
  const { page, tap, profile, shot, size, errors } = phone;
  page.setDefaultTimeout(25000);
  await tap('#name-skip');
  await page.locator('#group-8').waitFor();
  await shot('group');
  await tap('#group-8');
  await shot('age');
  await tap('#age-12');
  await page.locator('#btn-atlas').waitFor();
  await hear(page);
  await shot('island');
  const p = await profile();
  assert.equal(p.curriculum.groep, 8);
  assert.equal(p.curriculum.ageAtStart, 12);
  assert.equal(p.curriculum.birthDate, null);
  assert.deepEqual(await page.locator('#hud button:visible').evaluateAll(nodes => nodes.map(n => n.id)),
    ['btn-settings', 'btn-first-quest', 'btn-atlas']);
  await mapEdge(page, tap);
  await tap('#btn-atlas');
  await shot('map');
  await tap('#more');
  await tap('#school');
  await tap('#group-7');
  await tap('#age-11');
  assert.equal((await profile()).curriculum.groep, 7);
  assert.equal((await profile()).curriculum.ageAtStart, 11);
  await tap('#more');
  await tap('#school');
  await tap('#group-8');
  await tap('#age-12');
  assert.equal((await profile()).curriculum.groep, 8);
  assert.equal((await profile()).curriculum.ageAtStart, 12);
  await tap('#wardrobe');
  await tap('#tab-coat');
  await tap('#part-scarf');
  await tap('#scarf-0');
  await tap('#tab-face');
  await tap('#part-paint');
  await tap('#paint-2');
  await shot('scarf');
  await tap('#wear');
  await tap('#btn-atlas');
  assert.equal((await profile()).bananas, 4);
  await garden(phone);
  await tap('#btn-atlas');
  await sky(phone);
  await tap('#my-plot');
  await tap('#design');
  assert.match(await page.locator('#build-0').innerText(), /🍌61 − 12 = 🍌49/);
  await tap('#build-0');
  assert.equal(await page.locator('.at-card progress').count(), 0);
  await tap('#build-0');
  await tap('#build-0');
  await tap('#view');
  await shot('cottage');
  await page.reload();
  await tap('#attract-start');
  await tap('#btn-atlas');
  const after = await profile();
  assert.equal(after.bananas, 49);
  assert.equal(after.groveLand.sales, 30);
  assert.equal(after.groveLand.costs, 9);
  assert.equal(after.groveLand.plots.home.goal, undefined);
  assert.equal(after.groveLand.plots.home.house, 0);
  assert.equal(after.groveLand.scarf, 0);
  assert.equal(after.groveLand.paint, 2);
  assert.equal(after.groveLand.shared, 3);
  await size(320, 568);
  await shot('small');
  await tap('#sail-tide');
  await page.locator('#btn-action[title="Getijdenpoel"]').filter({ hasText: '🌊' }).waitFor();
  await shot('bridge');
  await tap('#btn-action');
  await page.locator('#hud[data-task]:not([data-task=hub])').waitFor({ state: 'attached' });
  await shot('chamber');
  await tap('#btn-home');
  await page.locator('#btn-atlas').waitFor();
  assert.equal((await profile()).groveLand.plots.tide.flags, 0);
  assert.deepEqual(errors, []);
  console.log('Welcome, contextual controls, real music, clothes, garden, village gift, six secondary quests, house, reload, crossing and unfinished chamber passed');
}, audioProbe);
