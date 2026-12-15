import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => readFileSync(new URL('../src/' + path, import.meta.url), 'utf8');

test('developer tools are dynamically loaded only in Vite dev mode', () => {
  const appflow = read('appflow.js'); // owns the settings flow
  for (const source of [read('main.js'), appflow, read('screens/settings.js')]) {
    assert.doesNotMatch(source, /import .*['"]\.{1,2}\/devtools\.js['"]/);
  }
  assert.match(appflow, /if \(import\.meta\.env\.DEV\)/);
  assert.match(appflow, /import\(['"]\.\/devtools\.js['"]\)/);
});

// Everybody downloads Settings, so its source must not contain the tools.
test('the settings screen ships without developer text or controls', () => {
  assert.doesNotMatch(read('screens/settings.js'), /Developer tools|Warmup done|Bakery built|Festival complete|devtools-panel|data-settings-preset/);
});
