// Self-contained local playtest copy. The normal PWA, asset budgets and
// lazy chunks are unchanged. Useful for previewing on a separate device
// without exposing the development server or publishing an unfinished game.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { build } from 'vite';
import { gameNotices } from './notices.mjs';
import assert from 'node:assert/strict';

const { output } = await build({
  configFile: false, publicDir: false, base: './',
  build: {
    write: false, modulePreload: false, cssCodeSplit: false, target: 'es2022',
    assetsInlineLimit: 1024 * 1024, chunkSizeWarningLimit: 2000,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
const js = output.filter((asset) => asset.type === 'chunk');
assert.equal(js.length, 1);
const css = output.find((asset) => asset.fileName.endsWith('.css')).source;
const notices = gameNotices();
const shell = readFileSync('index.html', 'utf8');
const html = shell.replace(/<link rel="(?:apple-touch-icon|icon)".*?>/g, '')
  .replace('<link rel="stylesheet" href="style.css">', () => `<style>${css}</style>`)
  .replace('<script type="module" src="src/main.js"></script>', () =>
    `<script type="module">${js[0].code.replace(/<\/script/gi, '<\\/script')}</script>
    <template id="credits">${notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;')}</template>`);
assert(!html.includes('src/main.js') && !html.includes('href="style.css"'));
mkdirSync('tmp', { recursive: true });
writeFileSync('tmp/Monkey-Grove.html', html);
console.log('Local pilot copy in tmp/Monkey-Grove.html');
