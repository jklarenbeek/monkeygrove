import { BufferGeometry, Color, Float32BufferAttribute, Mesh } from 'three';
import { voxelMaterial } from '../voxel.js';
import { corners, landscape } from './hex-art.js';

// All of the flat paint, coast and stone faces share a single draw. `middle` gives the cell of a piece.
export function surface(place, board, middle) {
  let pos = [], colours = [];
  const tint = new Color();
  function face(colour, origin, points) {
    tint.set(colour);
    for (let j = 1; j + 1 < points.length; j++) {
      for (const k of [0, j + 1, j]) {
        const [x, y, z] = points[k];
        pos.push(origin.x + x, y, origin.z + z);
        colours.push(tint.r, tint.g, tint.b);
      }
    }
  }
  const paint = season => board.forEach((sides, i) => {
    if (!sides) return;
    const c = middle(i), p = place.worldPos(c.x, c.z);
    const layer = (colour, h, polygon) => face(colour, p, polygon.map(([x, z]) => [x, h, z]));
    landscape(sides, layer, season);
    corners.forEach(([x, z], k) => {
      const [u, v] = corners[(k + 1) % 6];
      face('#c77f48', p, [[x,-.08,z], [x,-.6,z], [u,-.6,v], [u,-.08,v]]);
    });
  });
  paint('summer');
  const geo = new BufferGeometry();
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new Float32BufferAttribute(colours, 3));
  geo.computeVertexNormals();
  const mesh = new Mesh(geo, voxelMaterial());
  // Another season: the same faces in the same order, in other colours.
  mesh.wear = season => {
    pos = []; colours = [];
    paint(season);
    geo.attributes.color.array.set(colours);
    geo.attributes.color.needsUpdate = true;
  };
  place.group.add(mesh);
}
