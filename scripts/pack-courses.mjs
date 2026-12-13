import { gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';

export const libraries = ['dutch', 'english', 'british', 'american', 'german', 'russian', 'spanish', 'portuguese', 'french'];

// Production only. The standalone HTML keeps the same data inline.
// The service worker installs all hashed libraries, the reader opens just one.
export function packCourses() {
  return {
    name: 'monkeygrove-courses',
    apply: 'build',
    async load(id) {
      const match = id.match(/\/src\/language\/([a-z]+)\.js$/);
      if (!match || !libraries.includes(match[1])) return;
      const name = match[1];
      const { pack } = await import(pathToFileURL(id).href);
      const source = gzipSync(JSON.stringify(pack), { level: 9 });
      const ref = this.emitFile({ type: 'asset', name: name + '.bin', source });
      return `import { unpack } from './unpack.js';
        export const pack = await unpack(import.meta.ROLLUP_FILE_URL_${ref});`;
    },
  };
}
