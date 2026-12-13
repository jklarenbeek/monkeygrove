import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const mainSource = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
// The settings flow (and with it the devtools loader) moved into appflow.js.
const appflowSource = readFileSync(new URL('../src/appflow.js', import.meta.url), 'utf8');
// Screens were split into src/screens/*.js (TODO_16); read the barrel + every family
// module so these structural assertions stay location-agnostic.
const screensSource = [
  readFileSync(new URL('../src/screens.js', import.meta.url), 'utf8'),
  ...readdirSync(new URL('../src/screens/', import.meta.url)).filter((f) => f.endsWith('.js'))
    .map((f) => readFileSync(new URL(`../src/screens/${f}`, import.meta.url), 'utf8')),
].join('\n');

test('developer tools are dynamically loaded only in Vite dev mode', () => {
  assert.doesNotMatch(mainSource, /import .*['"]\.\/devtools\.js['"]/);
  assert.doesNotMatch(appflowSource, /import .*['"]\.\/devtools\.js['"]/);
  assert.match(appflowSource, /if \(import\.meta\.env\.DEV\)/);
  assert.match(appflowSource, /import\(['"]\.\/devtools\.js['"]\)/);
});

test('settings screen gates developer tools behind an explicit reveal button', () => {
  assert.match(screensSource, /export function showSettings\(\{ onClose, onSwitchPlayer, onLangChange, devTools, onEdit, onStory, onCheck \}\)/);
  assert.match(screensSource, /settings-extra-toggle/);
  assert.match(screensSource, /data-settings-preset/);
  assert.match(screensSource, /settings-manual-devtools/);
  assert.match(screensSource, /devTools\?\.onManual\?/);
  assert.doesNotMatch(screensSource, /Developer tools|Warmup done|Bakery built|Festival complete|devtools-panel/);
});
