// The production build embeds UI messages and caches the course files.
// Older browsers can read both using the small decoder bundled with Three.
export async function readPack(response) {
  if (!response.ok) throw new Error('Missing language data');
  if (typeof DecompressionStream === 'function') {
    const bytes = response.body.pipeThrough(new DecompressionStream('gzip'));
    return new Response(bytes).json();
  }
  const { gunzipSync } = await import('three/addons/libs/fflate.module.js');
  const bytes = gunzipSync(new Uint8Array(await response.arrayBuffer()));
  return JSON.parse(new TextDecoder().decode(bytes));
}

// The page itself asks for the first packs while the game is still on its way (vite.config.js).
// Every answer is good for one time. When it went wrong, the game asks again.
export async function unpack(url) {
  const { groveAhead: ahead = {} } = globalThis, { pathname } = new URL(url), early = ahead[pathname];
  delete ahead[pathname];
  const answer = await early?.catch(() => null);
  return readPack(answer?.ok ? answer : await fetch(url));
}
