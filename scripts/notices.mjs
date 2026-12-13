import { readFileSync } from 'node:fs';

// Include the same notices in the standalone file and on GitHub Pages.
export function gameNotices() {
  const sources = ['LICENSE', 'node_modules/three/LICENSE', 'assets/fflate.LICENSE', 'src/yijing/LICENSE',
    'src/grove/vendor/core.LICENSE', 'src/grove/vendor/context.LICENSE',
    'src/grove/vendor/memory.LICENSE', 'assets/fonts/README.md'];
  return sources.map((path) => path + '\n' + readFileSync(path, 'utf8')).join('\n\n');
}
