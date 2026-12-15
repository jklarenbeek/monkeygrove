import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// Screens were split into src/screens/*.js (TODO_16); read the barrel + every family
// module so these structural assertions stay location-agnostic.
const screensSource = [
  readFileSync(new URL('../src/screens.js', import.meta.url), 'utf8'),
  ...readdirSync(new URL('../src/screens/', import.meta.url)).filter((f) => f.endsWith('.js'))
    .map((f) => readFileSync(new URL(`../src/screens/${f}`, import.meta.url), 'utf8')),
].join('\n');
const i18nSource = ['en', 'nl']
  .map((l) => readFileSync(new URL(`../src/i18n/${l}.js`, import.meta.url), 'utf8'))
  .join('\n');
// The parent-facing flows moved out of main.js into appflow.js; the pure patch
// logic lives beside the other curriculum transforms in placement.js.
const appflowSource = readFileSync(new URL('../src/appflow.js', import.meta.url), 'utf8');
const placementSource = readFileSync(new URL('../src/curriculum/placement.js', import.meta.url), 'utf8');

function mockStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
    clear: () => data.clear(),
  };
}

test('parent business reporting is wired and translated', () => {
  assert.match(appflowSource, /businessReport:\s*p\?\.business\s*\?\s*aggregateBusinessReport\(p\)\s*:\s*null/);

  for (const key of [
    'parents.business',
    'business.profit',
  ]) {
    const n = i18nSource.split(`'${key}'`).length - 1;
    assert.ok(n >= 2, `${key} needs EN and NL entries (found ${n})`);
  }
});

test('parent entry asks which child to view before opening results', () => {
  assert.match(appflowSource, /showParentSelect\(/);
  assert.match(appflowSource, /onParents:\s*\(\) => showParentSelect\(game/);
  assert.match(appflowSource, /showParents\(game, profileId = null, onClose/);
  assert.match(appflowSource, /profiles\(\)\.find\(\(profile\) => profile\.id === profileId\)/);
});

test('task 7 i18n keys exist in english and dutch', () => {
  for (const key of [
    'start.details',
    'start.coconuts',
    'parents.choose_child',
    'parents.no_profiles',
    'parents.curriculum',
    'parents.curriculum_pack',
    'parents.stage',
    'parents.coverage',
    'parents.covered',
    'parents.partial',
    'parents.playable',
    'parents.planned',
    'curriculum.country.nl',
    'curriculum.nl_po.title',
    'curriculum.domain.operations',
    'curriculum.nl_po.objective.add_sub_to_20',
    'curriculum.nl_po.objective.tables_2_5_10',
  ]) {
    const n = i18nSource.split(`'${key}'`).length - 1;
    assert.ok(n >= 2, `${key} needs EN and NL entries (found ${n})`);
  }
});

test('a stage set by a parent is kept apart from an automatic one', () => {
  assert.match(appflowSource, /applyParentPatch\(p\.curriculum, patch/);
  assert.match(placementSource, /rest\.stageSource\s*=\s*patch\.confirmedStage === auto\s*\?\s*'auto'\s*:\s*'parent'/);
});

test('a new explorer goes straight to the ferry with no guessed age or setup questions', async () => {
  assert.doesNotMatch(screensSource, /id="new-pack"|id="new-birth-date"|id="wizard-next"/);
  vi.stubGlobal('localStorage', mockStorage());
  vi.stubGlobal('navigator', { language: 'en-US' });
  try {
    const { newExplorer } = await import('../src/screens/intro.js');
    const { setLang, explorerName } = await import('../src/i18n.js');
    const first = newExplorer();
    assert.equal(first.name, 'Explorer 1');
    setLang('nl');
    const second = newExplorer();
    assert.equal(explorerName(first), 'Ontdekker 1');
    assert.equal(second.name, 'Ontdekker 2');
    setLang('de');
    const reader = newExplorer();
    assert.equal(reader.name, 'Entdecker 3');
    assert.equal(reader.lang, 'de');
    setLang('ru');
    assert.equal(explorerName(reader), 'Искатель 3');
    assert.equal(explorerName({ name: 'Lesefuchs 1' }), 'Lesefuchs 1');
    for (const p of [first, second, reader]) {
      assert.equal(p.avatar.pet, 'duckling');
      assert(p.flags.atFerry && p.flags.needsWelcome);
      assert.equal(p.curriculum.ageAtStart, null);
    }
  } finally {
    vi.unstubAllGlobals();
  }
  assert.match(appflowSource, /game\.switchTo\('ferry'\)/);
});
