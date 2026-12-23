// Chrome writes PNGs with several separately framed IDAT chunks. Repack
// only the compressed stream in dist, preserving scanlines and metadata.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32, inflateSync } from 'node:zlib';

export async function packIcons(dir) {
  const { zlibAsync } = await import('@gfx/zopfli');
  for (const name of readdirSync(dir).filter((n) => /^(pwa-[\w-]+|apple-touch-icon)\.png$/.test(n))) {
    const file = join(dir, name);
    const input = readFileSync(file);
    const data = [];
    let start, end;
    for (let i = 8; i < input.length;) {
      const next = i + input.readUInt32BE(i) + 12;
      if (input.toString('ascii', i + 4, i + 8) === 'IDAT') {
        start ??= i;
        data.push(input.subarray(i + 8, next - 4));
        end = next;
      }
      i = next;
    }
    if (!data.length) continue;
    const decoded = inflateSync(Buffer.concat(data));
    const stream = Buffer.from(await zlibAsync(decoded, { numiterations: 5 }));
    if (stream.length + 12 >= end - start || !inflateSync(stream).equals(decoded)) continue;
    const chunk = Buffer.alloc(stream.length + 12);
    chunk.writeUInt32BE(stream.length);
    chunk.write('IDAT', 4);
    stream.copy(chunk, 8);
    chunk.writeUInt32BE(crc32(chunk.subarray(4, -4)), stream.length + 8);
    writeFileSync(file, Buffer.concat([input.subarray(0, start), chunk, input.subarray(end)]));
  }
}
