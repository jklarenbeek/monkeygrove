// First-load performance budget. Runs after `vite build` (see `npm run build`) and
// FAILS the build if the first download re-bloats — the guardrail that makes the
// lazy-fonts (TODO_01) and code-split-business (TODO_02) wins stick. Checks:
//   1. the first-load `index` JS gzip stays under budget (the target is kids on
//      slow school Wi-Fi / cheap Android, so this stays a HARD cap),
//   2. no always-loaded webfont ships (none in the precache, none @font-face'd in the
//      always-loaded CSS — the dyslexia font must stay lazy, registered at runtime),
//   3. the PWA precache total stays under budget,
//   4. the bakery `business-*` chunk stays lazily-loaded (its own chunk, never folded
//      into `index` nor static-imported / module-preloaded from the entry).
// Re-run standalone (no rebuild) with `npm run build:check`. Update the budgets below
// — and ARCHITECTURE.md's "Performance budget" — deliberately when the baseline moves.
import { libraries } from './pack-courses.mjs';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

// --- Budgets ---------------------------------------------------------------
// Headroom is small on purpose: enough to absorb gzip jitter between toolchain
// versions, tight enough to catch a re-bloating feature (a font is 100+ KB, a
// folded-back chunk a few KB gzip). Recorded post-TODO_01/02 (2026-06-18):
// index 210.09 kB gzip, precache 15 entries / 1088.28 KiB.
// 2026-06-27: bumped 215 -> 217 for the unified creature roster — 10 new
// hand-authored character meshes (8 full-body pets + chibi monkey/mimi) that the
// hub/attract/avatar reference eagerly (~1.5 kB gzip). index was ~215.2 kB gzip.
// 2026-06-27: bumped 217 -> 235 for story mode — the vendored yijingjs engine and
// per-chapter content land in the entry (~221 kB gzip today). Raised DELIBERATELY,
// not removed: the cap stays a real guardrail (the target is cheap Android / school
// Wi-Fi). When the entry approaches this again, code-split the story screens/prose
// into a lazy chunk (like business-*/duel-*) rather than just bumping the number.
// 2026-06-28: precache 1150 -> 1200 for the liveliness work — sky,
// quality tiers, contact shadows, micro-prop scatter, ambient ecosystem, and GPU
// sway are all PROCEDURAL code (no shipped image/HDR/audio assets), so only the
// always-lazy app chunks grew (~a few KiB uncompressed). index gzip stayed well
// under cap (~227). Bumped deliberately; the cap stays a real guardrail.
// 2026-06-28: precache 1200 -> 1235 for true selective bloom + depth-of-field. These
// ship NO new npm dependency — they reuse three.js's own bundled
// postprocessing addons (EffectComposer/UnrealBloomPass/BokehPass/OutputPass + the
// tiny postfx chunk, ~29 KiB raw across 8 lazy chunks). They stay OUT of the first-load
// index (dynamic import + the guard below) but ARE precached for offline High-tier
// play, so the offline total grew. index gzip is unchanged-tier (~234). Bumped
// deliberately so the ~0.3 KiB margin became real headroom; the cap stays a guardrail.
// 2026-06-30: 235 -> 242 for the SUPER_PROMPT curriculum build-out (Phases 1-2). The
// adaptive engine gained 10 first-load skills (counting/number_bonds/big_numbers + the
// decimals/%/scale business group) with their generators, the 64-step ladder registry,
// the Mimi-arc + wonder-card copy, and the matching EN/NL strings — real first-load
// functionality (~5 kB gzip), not bloat. Raised DELIBERATELY, headroom kept small.
// 2026-07-01: 242 -> 244 for the Phase-6 wonder layer: the shared voxel→SVG renderer
// (so the line-draw ceremony shows the REAL friend mesh, not an emoji) and the Gem Tree's
// 8×8 hexagram-reveal grid. ~1.7 kB gzip of real first-load feature; restores jitter room.
// 2026-07-01: 244 -> 300 (first-load) and 1235 -> 1300 (precache) for the two new
// minigames — the bakery/pizzeria split (each shop its own independent economy) and the
// music-stage minigame (Kiki's three grade-gated songs). Both heavy scenes stay lazy
// (business-* / stage-* chunks, guarded below), but their pure engine/data are eager
// (state.js heals shop + stage state on load; curriculum/parents read their reports), so
// first-load grew ~2 kB gzip and the offline precache grew by the new stage-* chunk.
// First-load raised to 300 at the author's request (comfortable headroom for cheap
// Android / school Wi-Fi); precache raised to clear the new chunk with jitter room.
// Bumped DELIBERATELY — the caps stay real guardrails.
// 2026-07-03: precache 1300 -> 1340 for Mimi's Check (docs/05) — the adaptive
// placement probe: the pure state machine (curriculum/checkup.js), the overlay
// with groep picker + numpad (screens/checkup.js), confirm-target probes and
// uncertainty-boosted calibration in the engine, Mimi's offer logic, the parent
// functioneringsniveau readout, and the EN/NL strings. All of it is eager by
// design (it runs at onboarding, before anything lazy loads) and code-splitting
// would not shrink the precache anyway — lazy chunks are precached too. Real
// first-load functionality (~19 KiB raw), bumped DELIBERATELY with jitter room;
// the cap stays a real guardrail. index gzip stays well under its own cap.
// 2026-07-03: precache 1340 -> 1370 for the 3D story cutscenes — the intro theft,
// the Four-Directions reveal, the Crab King sighting, and the finale confession now
// play as directed scenes on the real engine (voxel actors, camera glides, the
// gray↔bloom dial) instead of emoji cards. All of it lives in the lazy `cutscene-*`
// chunk (~11 KiB raw, guarded below) so first-load is untouched; only the offline
// precache grew. Bumped DELIBERATELY with jitter room; the cap stays a guardrail.
// 2026-12-16: 300 -> 280 (first-load). Settings and the island panels moved out of the
// startup chunk, which brought it to 274.58 kB. The lower cap keeps that gain.
// 2026-12-23: 280 -> 285 kB for practical shopping stories. Keep the existing
// startup path and compare fresh and offline launches on a phone viewport.
// 2026-12-25: 285 -> 320 kB, room the author asked for. The painted ground, the new sea and
// the speed guard need 2 kB more in the first download (287 kB measured). The extras
// for the eye (charm.js) load after the scene, on Medium and High only. Low loads lamps.js.
const INDEX_JS_GZIP_BUDGET_KB = 320;   // decimal kB (÷1000), matches Vite's report
// 2026-12-12: 1370 -> 1400 KiB for four seasonal voxel games, stories in
// Dutch and English, hints, villagers and the star tree. Keep every activity
// available offline and the first-load cap unchanged. The toys stay in villages.
// 2026-12-13: 1400 -> 1420 KiB for seasonal weather, the village
// supermarket and bakery fixes (1414 KiB total). No new media or fonts.
// Leave the first-load JS limit at 300 kB.
// Seven illustrated bilingual expeditions, graded activities and their
// local guide ship offline. The new scene must stay off the initial load.
// Four walkable challenge islands, garden accounts, dressing room and six
// secondary maths activities are available after installation, even offline.
// The offline wardrobe adds ~25 KiB of procedural gear, fitting room
// controls and per-player checkout to the lazy map. No extra media.
// Operatie Plons adds two on-demand files for the linked-raft game and
// class photo. Cache them for offline school use. Keep the 300 kB entry cap.
// Bouwbaai includes the reusable voxel plans, mobile editor and local
// simulation. All 32 neighbourhoods use the same two offline files.
// The east bridge, interactive buildings and three village trips reuse the
// existing models. 20 KiB of extra offline space, same entry limit.
// Lantern Coast adds a lazy editor and a shared 2D/3D terrain recipe.
// Measured +19 KiB offline, including the two new files. No extra assets.
// Harbour market adds offline route animation, traffic and trade in both
// languages. Keep those in the map and coast chunks and the entry at 300.
// Linked buildings, districts and gardens add about 12 KiB to the offline
// map and editors. The 300 kB entry cap and asset list stay the same.
// 1699.70 KiB measured with the dynamic regional score (+10.54 KiB).
// Keep the synth and themes off the critical path and in the installed game.
// The seventh voice adds ~35 KiB of lazy puzzles, pixel art and the
// complete JarenJS path table. The first-load cap stays unchanged.
// Three illustrated Dutch books, the linked graph, ten practice skills and
// the family report add ~78 KiB offline. Keep the 300 kB entry limit.
// Each of the nine libraries uses a separate offline pack.
// Bavaria adds 33 KiB of original German books and puzzles plus the reader
// picker and journal. Cache these for first use offline. Keep entry <= 300 kB.
// Russia adds ~41 KiB of compressed text plus the Cyrillic keyboard and
// reader labels. Preserve the entry limit and include all five packs offline.
// The compressed German and Russian interfaces include the entire island,
// including procedural activities. Both must remain usable without a network.
// Three additional UI and course pairs add ~120 KiB after sharing the
// activity key column across five locales. Keep the 300 kB startup limit.
// 2026-12-16: 2176 -> 2200 KiB for the beach band: seven songs, a composer, a mixer and
// its instruments, all calculated on the device. One lazy file, no audio media.
// 2026-12-16: 2200 -> 2250 KiB for Music Beach: seven houses outside and inside, a game in
// each and its texts in five more languages. The rooms and games are one lazy file.
// 2026-12-16: 2250 -> 2320 KiB for the games of the Crab Club: four new ones, a studio, a book of
// rhythms, five more songs, five animals on the beach and 140 texts in five more languages.
// 2026-12-16: 2320 -> 2340 KiB for the island clock: the map as a dial, four landmarks, the star
// wheels, the thirteenth hour and 39 texts in five more languages. The clock is one lazy file.
// 2026-12-19: 2340 -> 2360 KiB for Help under "For parents": six answers in seven languages
// (15 KiB), the card, and the recorder of the last steps in a file of its own that is only
// loaded after a parent turned it on. None of it is part of the first download.
// 2026-12-23: 2360 -> 2380 KiB for the illustrated shopping stories in all languages.
// 2026-12-23: 2380 -> 2400 KiB for the receipt and lazy island tales. Paired
// cold/offline starts and shopping interactions checked against v1.23.21.
// Memory Grove walks and recall now load with the island panels. Five
// paired checks vs v1.23.24 are recorded in ARCHITECTURE.md.
// Concert and studio prize receipts and retry controls. See the five paired startup
// and interaction checks against v1.23.27 in ARCHITECTURE.md.
// Build Bay saved wishes and partner prizes. Five local Chrome pairs
// against v1.23.28 are recorded in ARCHITECTURE.md.
// Village prize retries and direct planting. Five paired local checks
// against v1.23.29 are recorded in ARCHITECTURE.md.
// Lantern Coast and harbour rewards. Five paired local checks against
// v1.23.30 are recorded in ARCHITECTURE.md.
// Sun Pier forest inspection and recovery for outdated saves.
// Ferry, picnic and lantern save retries and planting. Six local phone
// comparisons with v1.23.34 are recorded in ARCHITECTURE.md.
// Music Beach and Crab Club save retries and exact seed selection.
// Paired comparisons with v1.23.35 are in ARCHITECTURE.md.
// Mimi’s Check saves placement with its prize and opens the earned seed.
// See ARCHITECTURE.md for the v1.23.36 timing comparison.
// Island Clock practice, garden receipts and retries. For the paired
// comparison with v1.23.38 see ARCHITECTURE.md.
// Planting from the harbour lessons and returning to the same receipt.
// See ARCHITECTURE.md for the v1.23.40 comparison.
// 2026-12-25: 2426 -> 2700 KiB, room the author asked for. This look measures 2445 KiB:
// everything is calculated on the device, no pictures were added.
// 2026-12-26: 2700 -> 2800 KiB for the life on the islands (houses, lanterns, smoke, boats, things
// that answer a finger): 2698 KiB in 1.24.16, and all of it is code, no pictures or sound files.
// 2026-12-27: 2800 -> 2900 KiB for the cake, the sandcastle, the water of the villages and the ice
// rink: 2803 KiB. It is fetched in the background after the first visit; the first load stays as it was.
// 2026-12-28: 2900 -> 3000 KiB for the evening light, the sea behind the pages, the reading room and the
// chase behind the title: 2901 KiB, again only code. The chase is fetched after the buttons are there.
const PRECACHE_BUDGET_KIB = 3000;      // binary KiB (÷1024), matches workbox's report

const DIST = 'dist';
const ASSETS = join(DIST, 'assets');

const fail = (msg) => { console.error(`  ✗ ${msg}`); return false; };
const pass = (msg) => { console.log(`  ✓ ${msg}`); return true; };

if (!existsSync(ASSETS)) {
  console.error('check-budget: no dist/assets — run `vite build` first.');
  process.exit(1);
}

const assets = readdirSync(ASSETS);
const indexHtml = existsSync(join(DIST, 'index.html')) ? readFileSync(join(DIST, 'index.html'), 'utf8') : '';
const findAsset = (re) => {
  const name = assets.find((f) => re.test(f));
  return name ? join(ASSETS, name) : null;
};

const checks = [];

// 1. First-load JS: the `index` entry chunk's gzip size — a HARD cap.
const indexJs = findAsset(/^index-.*\.js$/);
const threeJs = findAsset(/^three-.*\.js$/);
if (!indexJs) {
  checks.push(fail('no index-*.js entry chunk found in dist/assets'));
} else if (!threeJs || !indexHtml.includes('/three-') || /from"\.\/|import"\.\//.test(readFileSync(threeJs, 'utf8'))) {
  // With the game in its name, or in its imports, every update would fetch it again.
  checks.push(fail('three.js needs a file of its own, asked for by the page, that imports nothing'));
} else {
  const messages = findAsset(/^messages-.*\.bin$/);
  const shaders = findAsset(/^glsl-.*\.bin$/);
  const sequences = findAsset(/^sequences-.*\.bin$/);
  const packed = [messages, shaders, sequences].reduce((sum, file) => sum + statSync(file).size, 0);
  const gzipKb = (gzipSync(readFileSync(indexJs)).length + gzipSync(readFileSync(threeJs)).length + packed) / 1000;
  const label = `first-load JS + shaders + base messages + curriculum: ${gzipKb.toFixed(2)} kB gzip (budget ${INDEX_JS_GZIP_BUDGET_KB} kB)`;
  checks.push(gzipKb <= INDEX_JS_GZIP_BUDGET_KB ? pass(label) : fail(label));
}

// 2a. No always-loaded webfont in the shipped CSS. A lazy font is registered via the
//     FontFace API in JS (src/a11y.js), never @font-face'd into the always-loaded CSS,
//     so a woff2 url() here means a font went back to always-loaded.
const indexCss = findAsset(/^index-.*\.css$/);
if (!indexCss) {
  checks.push(fail('no index-*.css found in dist/assets'));
} else if (readFileSync(indexCss, 'utf8').includes('.woff2')) {
  checks.push(fail('always-loaded CSS references a .woff2 — fonts must stay lazy'));
} else {
  checks.push(pass('no always-loaded webfont in CSS'));
}

// Parse the list of files that vite-plugin-pwa writes into src/update/sw.js. It is JSON
// without nested arrays, so the first ']' closes it.
const swPath = join(DIST, 'sw.js');
let precache = null;
if (existsSync(swPath)) {
  const sw = readFileSync(swPath, 'utf8');
  const open = sw.search(/\[\{"(url|revision)":/);
  const close = open === -1 ? -1 : sw.indexOf(']', open);
  if (open !== -1 && close !== -1) {
    try {
      precache = JSON.parse(sw.slice(open, close + 1));
    } catch { /* fall through to the failure below */ }
  }
}

if (!precache) {
  checks.push(fail('could not parse the precache manifest from dist/sw.js'));
} else {
  // 2b. No webfont in the precache (kept out via the glob in vite.config.js).
  const fonts = precache.filter((e) => /\.woff2?$/.test(e.url));
  checks.push(fonts.length === 0
    ? pass('no webfont in PWA precache')
    : fail(`webfont(s) in precache: ${fonts.map((e) => e.url).join(', ')}`));

  // 3. A conflicting pair of revisions stops Workbox from installing.
  const seen = new Set();
  let bytes = 0;
  for (const { url, revision } of precache) {
    if (seen.has(url)) {
      checks.push(fail('duplicate precache entry ' + url));
      continue;
    }
    seen.add(url);
    const f = join(DIST, url);
    if (!existsSync(f)) checks.push(fail('missing cached file ' + url));
    else {
      bytes += statSync(f).size;
      if (url.endsWith('.png') && createHash('md5').update(readFileSync(f)).digest('hex') !== revision) {
        checks.push(fail('stale icon revision ' + url));
      }
    }
  }
  for (const name of readdirSync(DIST).filter((n) => n.endsWith('.png'))) {
    // The two large ones are for the phone, which asks for them once, while it installs online.
    const large = /^pwa-.*512\.png$/.test(name);
    if (seen.has(name) === large) checks.push(fail((large ? 'large icon in the offline package ' : 'missing cached icon ') + name));
  }
  const fallback = assets.find(f => /^fflate\.module-.*\.js$/.test(f));
  checks.push(fallback && seen.has('assets/' + fallback) && !indexHtml.includes(fallback)
    ? pass('Fallback language decoder is available offline and loaded only if needed')
    : fail('Missing or eager fallback language decoder'));
  for (const name of libraries) {
    const pack = assets.filter(f => f.startsWith(name + '-'));
    checks.push(['.bin', '.js'].every(ext => pack.some(f => f.endsWith(ext)))
      && pack.every(f => seen.has('assets/' + f)) && !indexHtml.includes('/' + name + '-')
      ? pass(name + ' course data loads on demand and works offline')
      : fail(name + ' curriculum requires a cached reader and data'));
  }
  for (const lang of ['nl', 'en', 'de', 'ru', 'es', 'pt', 'fr']) {
    const file = assets.find(f => f.startsWith('voyage-' + lang + '-') && f.endsWith('.bin'));
    checks.push(file && seen.has('assets/' + file) && !indexHtml.includes(file)
      ? pass(lang + ' Star Sea data available offline') : fail('Missing or eager Star Sea pack ' + lang));
  }
  for (const name of ['glsl', 'sequences', 'messages', 'narration', 'ui-keys', 'ui-de', 'ui-ru', 'ui-es', 'ui-pt', 'ui-fr']) {
    const file = assets.find(f => f.startsWith(name + '-') && f.endsWith('.bin'));
    checks.push(file && seen.has('assets/' + file)
      ? pass(name + ' interface available offline') : fail('Missing interface ' + name));
  }
  const library = assets.find(f => /^library-.*\.js$/.test(f));
  checks.push(library && seen.has('assets/' + library) && !indexHtml.includes(library)
    ? pass('Independent bookshelf opens on demand and works offline')
    : fail('Missing or eager independent bookshelf'));
  const language = assets.filter(f => /^language-.*\.(js|css)$/.test(f));
  checks.push(language.some(f => f.endsWith('.js')) && language.some(f => f.endsWith('.css'))
    && language.every(f => seen.has('assets/' + f)) && !indexHtml.includes('/language-')
    ? pass('Language books and practice stay lazy and available offline')
    : fail('Language books need an offline, on-demand script and stylesheet'));
  const chorus = assets.filter(f => /^chorus-.*\.(js|css)$/.test(f));
  checks.push(chorus.some(f => f.endsWith('.js')) && chorus.some(f => f.endsWith('.css'))
    && chorus.every(f => seen.has('assets/' + f)) && !indexHtml.includes('/chorus-')
    ? pass('the seventh voice stays lazy and available offline')
    : fail('the seventh voice must load on demand, even offline'));
  const score = assets.find(f => /^score-.*\.js$/.test(f));
  checks.push(score && seen.has('assets/' + score) && !indexHtml.includes('/score-')
    ? pass('regional score stays lazy and available offline')
    : fail('regional score must load on demand, even offline'));
  const beach = assets.filter(f => /^beach-.*\.js$/.test(f));
  checks.push(beach.length === 1 && seen.has('assets/' + beach[0]) && !indexHtml.includes('/beach-')
    ? pass('beach band stays lazy and available offline')
    : fail('the beach band must load on demand, even offline'));
  const rooms = assets.filter(f => /^houses-.*\.(js|css)$/.test(f));
  checks.push(rooms.length === 2 && rooms.every(f => seen.has('assets/' + f)) && !indexHtml.includes('/houses-')
    ? pass('houses of Music Beach stay lazy and available offline')
    : fail('the houses must load on demand, even offline'));
  const dial = assets.filter(f => /^clock-.*\.(js|css)$/.test(f));
  checks.push(dial.length === 2 && dial.every(f => seen.has('assets/' + f)) && !indexHtml.includes('/clock-')
    ? pass('the island clock stays lazy and available offline')
    : fail('the island clock must load on demand, even offline'));
  // Chunk names change with the imports, so look for text that only these contain.
  for (const [name, text] of [['screen renderer', 'jaren-widget'], ['island panels', 'gems-wonder-card']]) {
    const files = assets.filter(f => f.endsWith('.js') && readFileSync(join(ASSETS, f), 'utf8').includes(text));
    checks.push(files.length === 1 && seen.has('assets/' + files[0]) && !files[0].startsWith('index-') && !indexHtml.includes(files[0])
      ? pass(name + ' stays lazy and available offline')
      : fail(name + ' must be one on-demand file, even offline: ' + files));
  }
  const farm = assets.filter(f => /^farm-.*\.(js|css)$/.test(f));
  checks.push(farm.some(f => f.endsWith('.js')) && farm.every(f => seen.has('assets/' + f)) && !indexHtml.includes('/farm-')
    ? pass('the farm stays lazy and available offline')
    : fail('The farm needs an offline, on-demand script'));
  const splash = assets.filter(f => /^splash-.*\.(js|css)$/.test(f));
  checks.push(splash.some(f => f.endsWith('.js')) && splash.some(f => f.endsWith('.css'))
    && splash.every(f => seen.has('assets/' + f)) && !indexHtml.includes('/splash-')
    ? pass('Operatie Plons stays lazy and available offline')
    : fail('Operatie Plons needs an offline, on-demand script and stylesheet'));
  const chase = assets.filter(f => /^chase-.*\.js$/.test(f));
  checks.push(chase.length === 1 && seen.has('assets/' + chase[0]) && !indexHtml.includes('/chase-')
    ? pass('the chase behind the title stays lazy and available offline')
    : fail('the chase behind the title needs an offline, on-demand script'));
  const town = assets.filter(f => /^town-.*\.(js|css)$/.test(f));
  checks.push(town.some(f => f.endsWith('.js')) && town.some(f => f.endsWith('.css'))
    && town.every(f => seen.has('assets/' + f)) && !indexHtml.includes('/town-')
    ? pass('Bouwbaai stays lazy and available offline')
    : fail('Bouwbaai needs an offline, on-demand script and stylesheet'));
  const shore = assets.filter(f => /^shore-.*\.(js|css)$/.test(f));
  checks.push(shore.some(f => f.endsWith('.js')) && shore.some(f => f.endsWith('.css'))
    && shore.every(f => seen.has('assets/' + f)) && !indexHtml.includes('/shore-')
    ? pass('Lantern Coast stays lazy and available offline')
    : fail('Lantern Coast needs an offline, on-demand script and stylesheet'));
  const kib = bytes / 1024;
  const label = `PWA precache: ${precache.length} entries / ${kib.toFixed(2)} KiB (budget ${PRECACHE_BUDGET_KIB} KiB)`;
  checks.push(kib <= PRECACHE_BUDGET_KIB ? pass(label) : fail(label));
}

// 4. The bakery sim stays lazy: it has its own `business-*` chunk (not folded into
//    `index`) and the entry never static-imports it (Vite would module-preload a
//    static import into index.html). Either regression is what this budget guards.
const businessChunk = assets.find((f) => /^business-.*\.js$/.test(f));
if (!businessChunk) {
  checks.push(fail('no business-*.js chunk — the bakery sim folded back into index'));
} else if (indexHtml.includes('business-')) {
  checks.push(fail('index.html preloads the business chunk — it is no longer lazy'));
} else {
  checks.push(pass('bakery business chunk stays lazy'));
}

// 4b. The music stage stays lazy too: its own `stage-*` chunk (heavy scene + controller),
//     never folded into `index` nor static-imported from the entry. Its pure engine/data
//     ARE eager (state.js heals stage state), like the business engine — mirrors guard #4.
const stageChunk = assets.find((f) => /^stage-.*\.js$/.test(f));
if (!stageChunk) {
  checks.push(fail('no stage-*.js chunk — the music-stage sim folded back into index'));
} else if (indexHtml.includes('stage-')) {
  checks.push(fail('index.html preloads the stage chunk — it is no longer lazy'));
} else {
  checks.push(pass('music stage chunk stays lazy'));
}

// 4c. The story cutscenes stay lazy too: their own `cutscene-*` chunk (director +
//     dialog overlay + scene scripts + diorama place), reached only via the dynamic
//     `import('./cutscene.js')` in playCutscene(). The DOM story cards stay eager as
//     the fallback, so a missing chunk never blocks the story. Mirrors guard #4.
const cutsceneChunk = assets.find((f) => /^cutscene-.*\.js$/.test(f));
if (!cutsceneChunk) {
  checks.push(fail('no cutscene-*.js chunk — the story cutscenes folded back into index'));
} else if (indexHtml.includes('cutscene-')) {
  checks.push(fail('index.html preloads the cutscene chunk — it is no longer lazy'));
} else {
  checks.push(pass('story cutscene chunk stays lazy'));
}

// Only the saved lanterns belong to the initial island. The activities
// should be available offline without being loaded by the welcome screen.
for (const name of ['ferry', 'workshop', 'villages', 'chamberflow', 'charm', 'lamps']) {
  if (!assets.some((f) => f.startsWith(name + '-') && f.endsWith('.js')) || indexHtml.includes(name + '-')) {
    checks.push(fail(name + ' must stay lazy'));
  } else checks.push(pass(name + ' scene stays lazy'));
}

// 5. Selective bloom / DoF post-processing stays lazy: world.js reaches it only via a
//    dynamic `import('./postfx.js')`, so the three.js postprocessing addons land in
//    their own `postfx-*` chunk and NEVER in the first-load `index` (nor get
//    module-preloaded from the entry). High-tier-only magic must not tax kids on slow
//    Wi-Fi. Mirrors the bakery business-chunk guard above. The chunk only exists once
//    the bloom path is built; absence is a regression, not an exemption.
const postfxChunk = assets.find((f) => /^postfx-.*\.js$/.test(f));
if (!postfxChunk) {
  checks.push(fail('no postfx-*.js chunk — the bloom/DoF post-processing folded back into index'));
} else if (indexHtml.includes('postfx-')) {
  checks.push(fail('index.html preloads the postfx chunk — bloom/DoF is no longer lazy'));
} else if (indexJs && /UnrealBloomPass|EffectComposer/.test(readFileSync(indexJs, 'utf8'))) {
  checks.push(fail('index chunk contains post-processing code — it must stay in postfx-*'));
} else {
  checks.push(pass('bloom/DoF postfx chunk stays lazy'));
}

// The makers of all sums and the rules of the shops load with a lesson or a shop. One import
// of mathengine.js or business/engine.js on the title or the island brings 20 kB back.
if (indexJs) {
  const code = readFileSync(indexJs, 'utf8'), early = ['off_by_table', 'bright_sign'].filter(word => code.includes(word));
  checks.push(early.length ? fail(`index chunk contains lesson or shop rules (${early}), see src/mathengine.js`)
    : pass('sums and shop rules stay out of the first load'));
}

const expedition = assets.find(f => /^expeditions-.*\.js$/.test(f));
if (!expedition || indexHtml.includes('expeditions-')) checks.push(fail('expeditions must stay lazy'));
else checks.push(pass('seven island expeditions stay lazy'));
if (!readdirSync(join(DIST, 'assets')).some(n => /^map-.*\.js$/.test(n)) || indexHtml.includes('/map-')) {
  checks.push(fail('archipelago must load on play'));
} else checks.push(pass('archipelago loads on play'));

if (checks.includes(false)) {
  console.error('\ncheck-budget: FAIL — first-load budget exceeded (see ✗ above).');
  process.exit(1);
}
console.log('\ncheck-budget: OK — within first-load budget.');
