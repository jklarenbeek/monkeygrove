import { readFileSync } from 'node:fs';

// Include the same notices in the standalone file and on GitHub Pages.
export function gameNotices() {
  const sources = ['LICENSE', 'node_modules/three/LICENSE', 'assets/fflate.LICENSE', 'src/yijing/LICENSE',
    'node_modules/@jarenjs/core/LICENSE', 'assets/fonts/README.md'];
  // The renderer has the same licence as the core, but its package has no file.
  const title = path => path.includes('@jarenjs/core') ? path + ' (@jarenjs/core and @jarenjs/view)' : path;
  return sources.map((path) => title(path) + '\n' + readFileSync(path, 'utf8')).join('\n\n');
}
