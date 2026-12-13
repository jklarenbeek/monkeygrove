import * as T from 'three';
import { paints } from './lanterns.js';

// The shore and the small dock decoration use the same structure. A single
// instanced draw holds both posts, up to four strings and 24 paper lanterns.
export function lanternFrame(leg = 0) {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ toneMapped: false }), 360);
  mesh.material._owned = true;
  const transform = new T.Matrix4(), tint = new T.Color(), gold = new T.Color(0xfff6b6);
  function box(hex, x, y, z, w, h, d) {
    mesh.setMatrixAt(mesh.count, transform.makeScale(w, h, d).setPosition(x, y, z));
    mesh.setColorAt(mesh.count++, tint.set(hex));
  }

  function post(x) {
    // At the inlet one foot is in water and the other on the raised bank.
    const center = 3.17 - leg / 2, height = 6.34 + leg;
    box(0x51304b, x, center, 0, .35, height, .44);
    box(0x975044, x - .04, center, .15, .27, height, .23);
    box(0xd48355, x - .12, center, .28, .096, height, .05);
    for (const y of [.34, 6.26]) {
      box(0x63334c, x, y, 0, .57, .41, .61);
      box(0xffaf54, x, y + .09, 0, .59, .108, .63);
    }
    box(0x28b7b2, x, 6.54, 0, .69, .16, .69);
    box(0x89ecbc, x, 6.68, 0, .45, .13, .45);
    box(0xffcb58, x, 6.81, 0, .18, .16, .18);
  }

  function paper(x, y, hex, lit) {
    const shade = tint.set(hex).multiplyScalar(.52).getHex();
    const light = tint.set(hex).lerp(gold, lit ? .67 : .32).getHex();
    box(0xffcd6a, x, y + .47, .28, .049, .23, .046);
    box(shade, x, y, .28, .7, .82, .56);
    box(shade, x, y, .28, .91, .56, .47);
    box(hex, x, y + .057, .32, .68, .68, .57);
    box(hex, x, y + .055, .34, .89, .48, .53);
    box(light, x, y + .032, .612, .55, .44, .042);
    box(light, x, y + .045, .612, .73, .219, .046);
    box(0xfffada, x - .178, y + .15, .65, .103, .096, .039);
    for (const s of [-1, 1]) box(0x482643, x, y + .41 * s, .32, .49, .113, .53);
    box(0xffcf5a, x, y - .447, .299, .24, .084, .47);
    box(hex, x, y - .544, .28, .096, .16, .11);
  }

  function hang({ rows, each }, paint, lit, onLight, angle = 0) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    mesh.count = 0;
    for (const x of [-4.25, 4.25]) post(x);
    for (let i = 0; i < rows; i++) {
      const y = 3.23 + ((rows - 1) / 2 - i) * 1.43;
      box(0x502747, 0, y + .58, .26, 8.6, .085, .083);
      box(0xffb86e, 0, y + .61, .31, 8.6, .039, .035);
      for (const x of [-4.25, 4.25]) box(0xffc971, x, y + .58, .28, .43, .143, .16);
      for (let j = 0; j < each; j++) {
        const x = (j - (each - 1) / 2) * Math.min(1.67, 8.1 / each);
        // Number the long edge first. A quarter turn keeps each light's
        // colour and traces its path, even though row spacing is tighter.
        const index = i + (rows > each ? each - 1 - j : j);
        const colour = paints[paint][index % 4];
        const px = x * cos - (y - 3.23) * sin * 1.67 / 1.43;
        const py = 3.23 + (y - 3.23) * cos + x * sin * 1.43 / 1.67;
        paper(px, py, colour, lit);
        onLight?.(px, py, colour);
      }
    }
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }
  return { mesh, hang };
}
