import { readFileSync } from 'node:fs';

// Include the same notices in the standalone file and on GitHub Pages.
export function gameNotices() {
  const sources = ['LICENSE', 'node_modules/three/LICENSE', 'assets/fflate.LICENSE', 'src/yijing/LICENSE',
    'node_modules/@jarenjs/core/LICENSE', 'assets/fonts/README.md'];
  return sources.map((path) => path + '\n' + readFileSync(path, 'utf8')).join('\n\n');
}
