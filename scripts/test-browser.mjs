import { existsSync } from 'node:fs';

// Standalone smoke scripts can still skip on machines without a browser.
// The change gate needs an actual WebGL run.
export function findChrome({
  paths = [process.env.MG_CHROME, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
  required = process.argv.includes('--require-browser'),
} = {}) {
  const chrome = paths.find(p => p && existsSync(p));
  if (!chrome && required) throw new Error('Chrome/Chromium required. Set MG_CHROME to its executable.');
  return chrome;
}
