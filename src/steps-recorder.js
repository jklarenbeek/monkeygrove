// The recorder behind steps.js, in a chunk of its own. It gets no way to send anything.
import { createRecorder } from '@jarenjs/core/recorder';
import { version } from '../package.json';

export function makeRecorder(key, names) {
  let storage;
  try {
    storage = globalThis.localStorage;
  } catch { /* a browser that forbids storage keeps the steps until the page closes */ }
  return createRecorder({ product: 'monkeygrove', version, names, storage, key });
}
