import { gunzipSync } from 'node:zlib';

// Keep the WASM wrapper's process handlers out of development and preview.
// Both types of language assets still use the same standard gzip decoder.
export async function packJSON(name, values) {
  const { gzipAsync } = await import('@gfx/zopfli');
  const bytes = Buffer.from(JSON.stringify(values));
  const source = Buffer.from(await gzipAsync(bytes, { numiterations: 5 }));
  if (!gunzipSync(source).equals(bytes)) throw new Error('Bad language pack ' + name);
  return source;
}
