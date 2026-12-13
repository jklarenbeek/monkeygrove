import { readFileSync } from 'node:fs';

// Use the same controls as the game. The browser suite owns resource loading.
const html = readFileSync('index.html', 'utf8');
const body = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)[1]
  .replace(/<script\b[\s\S]*?<\/script>/gi, '');

export function mountGameShell() {
  document.body.innerHTML = body;
}
