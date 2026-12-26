// The page asks for the first packs before the game runs. The game must take that answer,
// once, and must not depend on it.
import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { unpack } from '../src/language/unpack.js';

const url = 'https://example.org/monkeygrove/assets/messages-1.bin', path = '/monkeygrove/assets/messages-1.bin';
const pack = value => new Response(gzipSync(JSON.stringify(value)));
afterEach(() => { vi.unstubAllGlobals(); delete globalThis.groveAhead; });

test('an answer that is on its way is used once, without a second request', async () => {
  const fetch = vi.fn(async () => pack('again'));
  vi.stubGlobal('fetch', fetch);
  globalThis.groveAhead = { [path]: Promise.resolve(pack('early')) };
  assert.equal(await unpack(url), 'early');
  assert.equal(fetch.mock.calls.length, 0);
  assert.equal(await unpack(url), 'again');
});

test('a request that failed or was refused is made again, and nothing is needed in advance', async () => {
  const fetch = vi.fn(async () => pack('late'));
  vi.stubGlobal('fetch', fetch);
  globalThis.groveAhead = { [path]: Promise.reject(new Error('offline')) };
  assert.equal(await unpack(url), 'late');
  globalThis.groveAhead = { [path]: Promise.resolve(new Response('', { status: 503 })) };
  assert.equal(await unpack(url), 'late');
  delete globalThis.groveAhead;
  assert.equal(await unpack(url), 'late');
  assert.equal(fetch.mock.calls.length, 3);
});
