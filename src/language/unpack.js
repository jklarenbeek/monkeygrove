// Offline production asset, revisioned alongside the rest of the game.
export async function unpack(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Missing course data');
  const bytes = response.body.pipeThrough(new DecompressionStream('gzip'));
  return new Response(bytes).json();
}
