import { haul } from './haul.js';
import { BufferGeometry, Color, Float32BufferAttribute, Mesh } from 'three';
import { voxelMaterial } from '../voxel.js';
import { makeCharacter } from '../entities.js';
import { getCreature } from '../models.js';
import { reducedMotion } from '../a11y.js';
import { centre, crossing, landmark } from './hex.js';
import { beacon, corners, landscape } from './hex-art.js';
import { design, siteModel, verge } from './sites.js';
import { rotor } from './rotor.js';
import { closet } from './wear.js';
import { lampWindows } from './models.js';
import { readGrove } from '../atlas/grove.js';

// All of the flat paint, coast and stone faces share a single draw. `middle` gives the cell of a piece.
export function surface(place, board, middle = centre) {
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

function scenery(place, art, cell, tile, { lit, river, swim }, market, ref, scale = 1) {
  const g = art.group(place.group);
  g.position.copy(place.worldPos(cell.x, cell.z));
  if (scale > 1.5) g.position.z -= .35;
  g.scale.setScalar(scale);
  const body = art.batch(g), leaves = closet();
  const b = (x, z, y, w, d, h, c, kind) => {
    leaves.hang(body.box(c, (x + w/2 - 30)/32, (y + h/2)/32, (z + d/2 - 30)/32, w/32, h/32, d/32), kind, c, x + z + y);
    return '';
  };
  if (tile) siteModel(tile, { b, top: (x,z,y,w,d,c) => b(x,z,y,w,d,.3,c) });
  else beacon(lit, b);
  if (tile?.id === 'wheel' || (tile?.id === 'wind' && tile.style !== 1)) {
    const base = art.group(g, -30/32, 0, -30/32);
    base.scale.setScalar(1/32);
    rotor(place, art, base, tile, true);
  }
  if (market) {
    // A striped awning and a counter on the village's own chosen house.
    b(9,49,1,42,10,9,'#b36327');
    b(7,48,10,46,12,2,'#ffb638');
    for (let j = 0; j < 5; j++) {
      b(10 + j*8,51,12,7,8,6,j < 3 ? '#f74d45' : '#67e7ff');
      b(5 + j*10,41,26,10,21,5,j%2 ? '#fff4d8' : '#fa5044');
    }
    for (const x of [8,49]) b(x,54,10,3,3,17,'#7c4835');
  }
  leaves.close(body.finish()).glass = lampWindows;
  if (tile?.id !== 'road') place.cellAt(cell.x, cell.z).walk = false;
  place.addGroundShadow(cell.x, cell.z, { radius: .96, opacity: .21 });
  place.landmarks.set(cell.x + ',' + cell.z, { ...cell, kind: 'hex', market, ref });
  place.registerPickable(g, cell, { anchorY: tile ? .6 : 1.65, magnet: 14 });
  if (tile || !lit) return;
  const light = art.batch(g, true);
  light.box(0xfffb9b, 0, 2.26, 0, .9, .45, .9);
  light.finish().beacon = 2.26; // charm.js turns a beam of light at this height
  // The missing ducklings gather around the lamp when it comes on.
  const ducks = [0,1,2].map(i => {
    const duck = makeCharacter(getCreature('duckling').small, i ? .45 : .62, null, 'creature:duckling:s');
    g.add(duck);
    return duck;
  });
  // The family moves upstream with the child's river. Stay clear of
  // village centres and the bridge deck at either end of the last link.
  const from = centre(river.at(-2) ?? 9), to = centre(river.at(-1));
  let time = 0;
  function waddle(dt) {
    time += dt * .00052;
    ducks.forEach((duck, i) => {
      if (swim) {
        const t = .5 + .13 * Math.sin(time * 2.4) + (i - 1) * .145;
        duck.position.set(from.x - cell.x + t * (to.x - from.x), .04 + .025*Math.sin(time * 8 + i),
          from.z - cell.z + t * (to.z - from.z));
        duck.rotation.y = Math.atan2(to.x - from.x, to.z - from.z) + (Math.cos(time * 2.4) < 0 ? Math.PI : 0);
        return;
      }
      const a = time - i * .61;
      duck.position.set(1.75 * Math.cos(a), .04 + .08 * Math.abs(Math.sin(11*a)), 1.75 * Math.sin(a));
      duck.rotation.y = -a;
    });
  }
  waddle(0);
  if (!reducedMotion()) place.addEntity({ update(dt) { if (!place.routine?.shelter) waddle(dt); } });
}

export function settleHexes(place, art, d, profile) {
  if (!d.coast) return;
  const { board, links } = d.coast;
  const plot = readGrove(profile.groveLand).plots.home;
  surface(place, board);
  haul(place, art, d, profile);
  const b = art.batch(place.group), flowers = closet();
  const grow = (kind, c, ...at) => flowers.hang(b.box(c, ...at), kind, c, at[0] + at[2]);
  const start = place.worldPos(crossing.x + 2, crossing.z);
  b.box(0xb87544, start.x - .72, -.14, start.z, 3.62, .13, 1.18);
  for (let n = -7; n <= 3; n++) b.box(0xf9b55d, start.x + .34*n, -.015, start.z, .31, .05, 1.18);
  board.forEach((sides, i) => {
    if (!sides) return;
    const cell = centre(i);
    const ref = links.find(([j]) => j === i)?.[1];
    if (ref != null) {
      const tile = design(ref, d.tiles, plot), { x, z } = verge(sides);
      const scale = x || z ? .9 : typeof ref === 'string' ? 1.8 : 1.3;
      scenery(place, art, { x: cell.x + x, z: cell.z + z }, tile, d.coast, false, ref, scale);
    } else {
      const tile = landmark(d.tiles, board, i, d.coast.moves);
      if (tile || i === 7) scenery(place, art, cell, tile, d.coast, i === 9);
    }
    const p = place.worldPos(cell.x, cell.z);
    for (const [k, edge] of [...sides].entries()) {
      if (edge !== 'g') continue;
      const [x, z] = corners[k];
      const px = p.x + x * .73, pz = p.z + z * .73;
      grow('hedge', '#429544', px, .1, pz, .12, .23, .12);
      grow('bloom', ['#fe6977', '#ffdb37', '#fffceb'][(i+k)%3], px, .24, pz, .25, .16, .24);
      grow('hedge', '#69be39', px + .19, .035, pz + .12, .18, .15, .16);
    }
  });
  flowers.close(b.finish());
}
