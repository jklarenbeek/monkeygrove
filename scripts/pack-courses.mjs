import { gzipSync } from 'node:zlib';
import { pack as russian } from '../src/language/russian.js';
import { pack as german } from '../src/language/german.js';
import { pack as dutch } from '../src/language/dutch.js';
import { pack as american } from '../src/language/american.js';
import { pack as english } from '../src/language/english.js';

// Production only. The standalone HTML keeps the same data inline.
// The service worker installs all hashed libraries, the reader opens just one.
export function packCourses() {
  const sources = new Map([['dutch', dutch], ['english', english], ['american', american], ['german', german], ['russian', russian]]);
  return {
    name: 'monkeygrove-courses',
    apply: 'build',
    load(id) {
      const match = id.match(/\/src\/language\/(dutch|english|american|german|russian)\.js$/);
      if (!match) return;
      const name = match[1];
      const source = gzipSync(JSON.stringify(sources.get(name)), { level: 9 });
      const ref = this.emitFile({ type: 'asset', name: name + '.bin', source });
      return `import { unpack } from './unpack.js';
        export const pack = await unpack(import.meta.ROLLUP_FILE_URL_${ref});`;
    },
  };
}
