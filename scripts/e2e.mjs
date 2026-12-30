// End-to-end smoke test: boots the real WebGL game in headless Chrome and drives
// the flow node/happy-dom can't reach — title -> create profile -> hub -> bakery ->
// pizzeria (its own shop + footprint) -> music stage (grades a song) -> crabs -> leaks.
// Self-contained: spawns its own Vite dev server on a dedicated port and tears it
// down. Needs a Chrome/Chromium (skips cleanly if none is found, so CI without a
// browser won't fail). Run with: npm run test:e2e
import { chromium } from 'playwright';
import { findChrome } from './test-browser.mjs';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';

const PORT = Number(process.env.MG_E2E_PORT || 5191);
const URL = `http://localhost:${PORT}/monkeygrove/`;
const CHROME = findChrome();

if (!CHROME) {
  console.log('e2e: no Chrome/Chromium found — skipping (set MG_CHROME to run).');
  process.exit(0);
}

const sh = (sel) => `document.querySelector(${JSON.stringify(sel)})`;

async function waitForServer(timeoutMs = 40000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try { if ((await fetch(URL)).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('dev server did not come up');
}

const server = spawn('node', ['node_modules/vite/bin/vite.js', '--port', String(PORT), '--strictPort', '--no-open'], {
  stdio: 'ignore',
});
process.on('exit', () => server.kill('SIGTERM'));

let browser;
let code = 0;
try {
  await waitForServer();
  browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader'],
  });
  const page = await browser.newPage({ viewport: { width: 900, height: 660 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

  // helpers — overlays intercept real pointer events, so click/fill via JS
  const click = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (e) { e.click(); return true; } return false; }, sel);
  const waitSel = (sel, t = 10000) => page.waitForFunction((s) => !!document.querySelector(s), sel, { timeout: t });
  const present = (sel) => page.evaluate((s) => !!document.querySelector(s), sel);
  const evalp = (js) => page.evaluate(js);
  const text = () => page.evaluate(() => document.querySelector('#screens')?.innerText || '');
  const pause = (ms) => page.waitForTimeout(ms);

  await page.goto(URL, { waitUntil: 'load', timeout: 30000 });

  // 1. boot + WebGL
  await waitSel('#attract-start');
  assert.ok(await present('#game-canvas'), 'game canvas exists');
  assert.equal(await evalp('(() => { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); })()'), true, 'WebGL is available');

  // 2. Three optional questions and an animal. The longer story is available from the hub.
  await click('#attract-start');
  await waitSel('#name-skip');
  await click('#name-skip');
  await waitSel('#group-skip');
  await click('#group-skip');
  await waitSel('#age-skip');
  await click('#age-skip');
  await waitSel('#wear');
  await click('#wear');
  // the opening of the story plays by itself for a new explorer
  await waitSel('#cutscene-skip', 20000);
  await pause(1500);
  await click('#cutscene-skip');
  await waitSel('#trip-home');
  await click('#trip-home');
  await waitSel('#btn-atlas');
  await pause(900);
  await click('#btn-settings');
  await waitSel('#watch-intro');
  await click('#watch-intro');
  await page.waitForFunction(() => {
    const c = document.getElementById('cutscene-ui');
    return (c && !c.classList.contains('hidden')) || !!document.querySelector('#story-next');
  }, { timeout: 20000 });
  if (await evalp(`!!${sh('#cutscene-ui:not(.hidden)')}`)) {
    // wait for the first prose page, remember it, tap onward, and confirm the
    // page actually changed before skipping the rest of the scene
    await waitSel('#cutscene-dialog:not(.hidden)', 15000);
    const page1 = await evalp(`${sh('#cutscene-text')}.textContent`);
    await pause(400); // the arm delay protects fresh pages from double-taps
    await click('#cutscene-ui');
    await page.waitForFunction((p1) => {
      const d = document.getElementById('cutscene-dialog');
      return d && !d.classList.contains('hidden')
        && d.querySelector('#cutscene-text')?.textContent !== p1;
    }, page1, { timeout: 15000 });
    assert.ok(await present('#cutscene-skip'), 'cutscene skip button is offered');
    await click('#cutscene-skip');
  } else {
    // fallback path (cutscene chunk unavailable): the eager DOM story cards
    for (let i = 0; i < 15 && await present('#story-next'); i++) { await click('#story-next'); await pause(250); }
  }
  await page.waitForFunction(() => !document.getElementById('cutscene-ui')
    || document.getElementById('cutscene-ui').classList.contains('hidden'), null, { timeout: 10000 });
  await pause(800);
  await click('#btn-settings');
  await waitSel('#check-now');
  await click('#check-now');
  await waitSel('#checkup-skip');
  await click('#checkup-skip');
  await pause(1500);

  // 5. landed in the hub (no screen open, HUD live)
  assert.equal(await evalp(`!${sh('#screens')}.firstElementChild`), true, 'hub: no modal screen open');
  assert.ok(await present('#btn-settings'), 'hub HUD is visible');

  // 6. dev preset: complete the festival so ALL builds exist (bakery, pizzeria, stage),
  //    then enter the bakery business scene. festival_complete builds every plot, so we
  //    can drive both shops and the music stage from one preset.
  await click('#btn-settings');
  await waitSel('#settings-extra-toggle');
  await click('#settings-extra-toggle');
  await waitSel('[data-settings-preset="festival_complete"]');
  await click('[data-settings-preset="festival_complete"]');
  await pause(1500);
  // The resident's existing fruit stand remains the island entrance to
  // the shopping street, including on an already completed island.
  await page.waitForFunction(() => window.__game.mode === 'hub' && !window.__game.transitioning);
  await click('#scr-back');
  assert(await page.evaluate(() => {
    const g = window.__game, spot = g.place.buildSpots.fruitstand;
    return spot && g.scene.onTap(spot.x, spot.z);
  }), 'Rin has a tappable stall');
  await waitSel('[data-mode=shops] [data-do=supermarket]');
  assert(await present('[data-do=bakery]') && await present('[data-do=pizzeria]'));
  await click('[data-do=supermarket]');
  await waitSel('[data-mode=basket]');
  await click('[data-do=back]');
  await click('[data-do=explore]');
  await page.waitForFunction(() => !window.__game.transitioning);
  await click('[data-do=home]');
  // Full mastery may have earned a line ceremony on this return trip.
  for (let i = 0; i < 18; i++) {
    await page.waitForFunction(() => window.__game.mode === 'hub'
      || document.querySelector('#story-next, #cutscene-ui:not(.hidden) #cutscene-skip'));
    if (await evalp("window.__game.mode === 'hub'")) break;
    console.log('Return from the shopping street', await evalp('window.__game.mode'));
    if (!await click('#story-next')) await click('#cutscene-skip');
    await pause(450);
  }
  await page.waitForFunction(() => window.__game.mode === 'hub' && !window.__game.transitioning);
  console.log('Built fruit stand opened the supermarket, bakery and pizzeria street.');

  // switchTo() is async (it plays the portal transition and lazy-loads the
  // business-* chunk); await the promise so the assertion is real and
  // this.business exists before we use it.
  assert.equal(await evalp('window.__game.switchTo("business", { buildId: "bakery" })'), true,
    'business mode starts (bakery is built)');
  await pause(1200);

  // 7. the order panel works and shows the bake status; the bakery serves ONLY bakery goods
  await evalp('window.__game.business.showBusinessOrderPanel()');
  await waitSel('#business-serve');
  const panel = await text();
  assert.ok(/oven|🍞|🔥/i.test(panel), `order panel shows a bake status (got: ${panel.slice(0, 80)})`);
  assert.equal(await evalp('window.__game.business.shopId'), 'bakery', 'the bakery controller is the bakery');
  assert.equal(await evalp("['flatbread','berry_tart','rolls'].includes(window.__game.business.shop().activeOrder.recipeId)"),
    true, 'the bakery only serves bakery recipes');

  // 7b. the pizzeria is its OWN shop, own footprint, and serves only pizza
  await evalp('window.__game.startHub()');
  await pause(500);
  assert.equal(await evalp('window.__game.switchTo("business", { buildId: "pizzeria" })'), true,
    'business mode starts (pizzeria is built)');
  await pause(1000);
  assert.equal(await evalp('window.__game.business.shopId'), 'pizzeria', 'the pizzeria controller is the pizzeria');
  assert.equal(await evalp('window.__game.place.shopId'), 'pizzeria', 'the pizzeria scene is the pizzeria');
  assert.equal(await evalp("['margherita','tomato_pizza','party_pizza'].includes(window.__game.business.shop().activeOrder.recipeId)"),
    true, 'the pizzeria only serves pizza recipes');
  // different footprint from the bakery (the two shops are not the same room)
  const pizzaRoom = await evalp('({ w: window.__game.place.size.w, d: window.__game.place.size.d })');
  assert.ok(pizzaRoom.w === 17 && pizzaRoom.d === 11, `pizzeria has its own footprint (got ${JSON.stringify(pizzaRoom)})`);

  // 7c. the music stage plays and grades a song (progress recorded)
  await evalp('window.__game.startHub()');
  await pause(500);
  assert.equal(await evalp('window.__game.switchTo("stage")'), true, 'music stage starts (stage is built)');
  await pause(1000);
  // play the Echo song and grade its exact sequence — a correct round bumps progress
  await evalp('window.__game.stage.playSong("echo")');
  await pause(300);
  const echoBefore = await evalp('(window.__game.profile.stage.progress.echo?.correct) || 0');
  await evalp('window.__game.stage.grade({ sequence: window.__game.stage.round.sequence.slice() })');
  await pause(300);
  const echoAfter = await evalp('(window.__game.profile.stage.progress.echo?.correct) || 0');
  assert.ok(echoAfter > echoBefore, `music stage grades a correct Echo round (${echoBefore} -> ${echoAfter})`);

  // 8. crabs: drop into a fetch chamber (its template carries crab markers) and
  //    confirm the crabs actually roam — the wandering AI ticks without errors
  //    and isn't a frozen metronome.
  const skill = await evalp('Object.keys(window.__game.profile.math.skills)[0]');
  // About one board in 240 has none: the stones lie all around its only crab, and
  // the game leaves a crab without room to walk out. The next board has one again.
  let crabCount = 0;
  for (let board = 0; board < 4 && !crabCount; board++) {
    await evalp(`window.__game.debugChamber(${JSON.stringify(skill)}, 'fetch')`);
    await pause(500);
    crabCount = await evalp('window.__game.crabs.length');
  }
  assert.ok(crabCount > 0, `fetch chamber spawned crabs (got ${crabCount})`);
  // A crab can pause or return to its starting square between two samples.
  // Observe actual horizontal travel on animation frames, even on software GL.
  const before = await page.evaluate(() => window.__game.crabs.map(({ mesh }) =>
    [mesh.position.x, mesh.position.z]));
  await page.waitForFunction((start) => {
    const { crabs } = window.__game;
    return crabs.length === start.length && crabs.some(({ mesh }, i) =>
      Math.hypot(mesh.position.x - start[i][0], mesh.position.z - start[i][1]) > 0.1);
  }, before, { timeout: 12000 });

  // 9. disposal/leak guard: 10× hub<->chamber must not grow GL geometry
  //    unboundedly. Shared/cached geometry persists (fine); per-place geometry must be
  //    freed by place.dispose(). A staircase upward is a leak.
  const geoCount = () => evalp('window.__game.world.renderer.info.memory.geometries');
  const samples = [];
  for (let i = 0; i < 10; i++) {
    await evalp('window.__game.startHub()');
    await pause(350);
    await evalp(`window.__game.debugChamber(${JSON.stringify(skill)}, 'fetch')`);
    await pause(350);
    samples.push(await geoCount());
  }
  const baseline = samples[2]; // let the first couple of loops warm the shared caches
  const peak = Math.max(...samples.slice(2));
  assert.ok(peak <= baseline * 1.5 + 40, `geometry count stays bounded over 10× transitions (samples: ${samples.join(',')})`);

  assert.deepEqual(errors, [], `no page errors during the run`);
  console.log(`e2e: PASSED — boot -> profile -> hub -> bakery -> pizzeria -> music stage -> crabs roam -> 10× transitions bounded (${samples.join(',')}), no errors.`);
} catch (e) {
  console.error('e2e: FAILED —', e.stack);
  code = 1;
} finally {
  await browser?.close().catch(() => {});
  server.kill('SIGTERM');
}
process.exit(code);
