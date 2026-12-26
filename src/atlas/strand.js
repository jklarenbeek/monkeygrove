// Music Beach lies at six on the island clock. A long bridge leads to a boardwalk with seven houses.
// Every house has its own tune of the beach band.
import { reducedMotion } from '../a11y.js';
import { sculptor } from '../grove/sculptor.js';
import { makeTextSprite } from '../entities.js';
import { readBeach } from '../houses/ledger.js';
import { facade } from './facades.js';
import { busker, settleBuskers } from './buskers.js';
import { bridgeOf } from './dial.js';
import { say } from './paper.js';

const { from, to: end } = bridgeOf('strand');
export const bridge = { x: from.x, edge: from.z, to: end.z };
// `x`, `z` is the cell in front of the door. The order is the order in the save.
export const houses = [
  { id: 'crab', x: 37, z: 68, icon: '🦀', name: ['Krabbenclub', 'Crab Club'], hello: ['Welkom in de club! Wat gaan we doen?', 'Welcome to the club! What shall we do?'] },
  { id: 'mango', x: 22, z: 62, icon: '🥭', name: ['Mangomarkt', 'Mango Market'], hello: ['Help je mij fruit wegen?', 'Will you help me weigh fruit?'] },
  { id: 'goat', x: 27, z: 62, icon: '🎺', name: ['Carnavalshuis', 'Carnival House'], hello: ['De optocht begint! Wie komt er na wie?', 'The parade is starting! Who comes after whom?'] },
  { id: 'hammock', x: 32, z: 62, icon: '🌴', name: ['Hangmathuis', 'Hammock House'], hello: ['Rustig aan. Wij zoeken kaarten die bij elkaar horen.', 'Take it easy. We are looking for cards that belong together.'] },
  { id: 'pier', x: 42, z: 62, icon: '🌙', name: ['Sterrenhuis', 'Star House'], hello: ['In de sterren zit een plaatje verstopt.', 'There is a picture hidden in the stars.'] },
  { id: 'boats', x: 47, z: 62, icon: '⛵', name: ['Botenhuis', 'Boat House'], hello: ['Mijn zeil is nog maar half klaar!', 'My sail is only half finished!'] },
  { id: 'coconut', x: 52, z: 62, icon: '🥥', name: ['Kokosbar', 'Coconut Bar'], hello: ['Schenk jij de drankjes in?', 'Will you pour the drinks?'] },
];
const spans = [[34, 40], [23, 51], [20, 54], [19, 55], [19, 55], [19, 55], [19, 55], [19, 55], [19, 55], [19, 55], [19, 55], [20, 54], [22, 52], [27, 47]];
const plants = [[20, 60, 2.5], [54, 60, 2.3], [25, 59, 1.1], [30, 59, 1.2], [44, 59, 1.1], [49, 59, 1.2], [20, 67, 1.3], [54, 67, 2.6], [28, 69, 2.4], [46, 69, 2.2]];
// Boards lie here: [x, z, how long, how deep].
const decks = [[20, 63, 35, 2], [36, 57, 3, 6], [35, 68, 5, 1], ...[22, 27, 32, 42, 47, 52].map(x => [x - 1, 62, 3, 1])];
const heights = { crab: 4.95, mango: 4.2, goat: 3.95, hammock: 3.4, pier: 4.75, boats: 4.35, coconut: 4.4 };
const club = { x: [35, 39], z: [65, 67] };

export function strand(rows) {
  const grid = rows.map(row => [...row]);
  spans.forEach(([a, b], j) => grid[bridge.to + j].fill(',', a, b + 1));
  // Like the paths of the home island, these cells stay clear of grass.
  for (const [x, z, long, deep] of decks) for (let i = 0; i < deep; i++) grid[z + i].fill('L', x, x + long);
  return grid.map(row => row.join(''));
}

// The band follows the explorer along the boardwalk, house by house. On the sand the animals play, and
// in front of the club you hear the beat that was kept there.
export function tune({ x, z }) {
  if (z <= bridge.edge || (z < bridge.to && x !== bridge.x)) return null;
  if (z < bridge.to) return 'beach:crab';
  const friend = busker({ x, z });
  if (friend) return 'beach:' + friend.id;
  if (Math.abs(x - bridge.x) < 3) return 'beach:club';
  const near = houses.slice(1).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  return 'beach:' + near.id;
}

const footprint = h => {
  const [x0, x1] = h.id === 'crab' ? club.x : [h.x - 1, h.x + 1],
    [z0, z1] = h.id === 'crab' ? club.z : [h.z - 2, h.z - 1];
  const cells = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) cells.push({ x, z });
  return { cells, x: (x0 + x1) / 2, z: (z0 + z1) / 2 };
};

function label(place, h, stars) {
  const at = footprint(h),
    p = place.worldPos(Math.round(at.x), Math.round(at.z));
  let sprite;
  const draw = () => {
    if (sprite) {
      place.group.remove(sprite);
      sprite.material.map?.dispose();
      sprite.material.dispose();
    }
    sprite = makeTextSprite(`${h.icon} ${say(...h.name)}${stars ? ' ★' : ''}`, { scale: 1.02, bg: '#fff7de', fontSize: 42 });
    sprite.position.set(p.x, heights[h.id], p.z);
    place.group.add(sprite);
  };
  draw();
  return draw;
}

function boardwalk(place, art) {
  const b = art.batch(place.group),
    lamp = art.batch(place.group, true);
  const plank = [0xd99a5b, 0xcb8a4d, 0xe0a869, 0xc98649];
  const deck = (x, z, long, deep) => {
    const p = place.worldPos(x, z);
    for (let i = 0; i < long * 2; i++) b.box(plank[(i * 7 + z) % 4], p.x - 0.25 + i * 0.5, 0.02, p.z + (deep - 1) / 2, 0.47, 0.07, deep - 0.06);
  };
  for (const d of decks) deck(...d);
  for (const h of houses) {
    const p = place.worldPos(h.x, h.z);
    b.box(0xb5474f, p.x, 0.05, p.z, 0.86, 0.06, 0.6);
    b.box(0xffd76a, p.x, 0.065, p.z, 0.66, 0.06, 0.4);
  }
  // Lanterns on posts, with a garland of lights that hangs in between.
  const tints = [0xffe27a, 0xff8fa3, 0x8fe3ff, 0xb9f27c];
  for (let x = 20; x <= 52; x += 4) {
    const p = place.worldPos(x, 64),
      z = p.z + 0.56;
    b.box(0x7d492a, p.x, 0.85, z, 0.1, 1.7, 0.1);
    lamp.box(0xffdf74, p.x, 1.72, z, 0.2, 0.24, 0.2);
    b.box(0x9b5632, p.x, 1.89, z, 0.3, 0.08, 0.3);
    if (x < 52 && (x < 33 || x > 39))
      for (let i = 1; i < 8; i++) lamp.box(tints[i % 4], p.x + i * 0.5, 1.62 - 0.42 * Math.sin((Math.PI * i) / 8), z, 0.1, 0.12, 0.1);
  }
  b.finish();
  lamp.finish();
}

// Parasols, towels, surfboards, a sand castle and boats to look at.
function playground(place, art) {
  const b = art.batch(place.group);
  const solid = (x, z) => {
    place.cellAt(x, z).walk = false;
    place.addGroundShadow(x, z, { radius: 0.6 });
    return place.worldPos(x, z);
  };
  for (const [x, z, colour] of [[23, 67, 0xf54c63], [30, 67, 0x2aa7c9], [44, 67, 0xffa62b], [51, 67, 0x9161da]]) {
    const p = solid(x, z);
    b.box(0xfff4dc, p.x, 0.75, p.z, 0.07, 1.5, 0.07);
    for (let i = 0; i < 4; i++) b.box(i % 2 ? 0xfffaf0 : colour, p.x, 1.36 + i * 0.1, p.z, 1.6 - i * 0.42, 0.11, 1.6 - i * 0.42);
    b.box(colour, p.x + 1, 0.03, p.z + 0.2, 0.62, 0.05, 1.3);
    b.box(0xfffaf0, p.x + 1, 0.05, p.z + 0.2, 0.62, 0.05, 0.16);
  }
  for (const [x, colour] of [[33, 0xff6f61], [34, 0x35c2b0]]) {
    const p = solid(x, 69);
    b.box(colour, p.x, 0.7, p.z, 0.4, 1.3, 0.09);
    b.box(colour, p.x, 1.42, p.z, 0.24, 0.18, 0.09);
    b.box(0xfffaf0, p.x, 0.7, p.z + 0.05, 0.08, 1.2, 0.03);
  }
  for (const [x, z, high] of plants) {
    const p = solid(x, z);
    art.prop(place.group, high > 2 ? 'palm' : 'palmSmall', p.x, 0, p.z, high, x).foliage = null; // always summer here
  }
  const castle = solid(40, 69);
  for (const [dx, dz, h] of [[-0.28, -0.28, 0.5], [0.28, -0.28, 0.62], [-0.28, 0.28, 0.42], [0.28, 0.28, 0.5]]) b.box(0xf0c983, castle.x + dx, h / 2, castle.z + dz, 0.26, h, 0.26);
  b.box(0xe6bb72, castle.x, 0.16, castle.z, 0.62, 0.32, 0.62);
  b.box(0xf54c63, castle.x + 0.36, 0.78, castle.z - 0.28, 0.2, 0.12, 0.04);
  b.finish();
  // Sailing boats on the open sea.
  const calm = reducedMotion();
  [[24, 0xf54c63], [32, 0xffb52b], [50, 0x2aa7c9]].forEach(([x, colour], i) => {
    const p = place.worldPos(x, 71),
      boat = art.group(place.group, p.x, -0.2, p.z + 1 + i * 0.6),
      s = art.batch(boat);
    s.box(0x8a4b2d, 0, 0, 0, 1.2, 0.22, 0.46);
    s.box(0xfffaf0, 0, 0.13, 0, 1.3, 0.07, 0.54);
    s.box(0x7d492a, 0, 0.75, 0, 0.06, 1.2, 0.06);
    for (let k = 0; k < 6; k++) s.box(k % 2 ? 0xfffaf0 : colour, 0.36 - k * 0.05, 0.36 + k * 0.17, 0, 0.64 - k * 0.1, 0.17, 0.05);
    s.finish();
    let t = i * 2;
    (place.moored ||= []).push({ x: p.x, z: p.z + 1 + i * 0.6, wide: 2.9 }); // boats.js sails round them
    if (!calm)
      place.addEntity({
        update(dt) {
          t += dt / 1000;
          boat.position.y = -0.2 + Math.sin(t * 1.3) * 0.05;
          boat.rotation.z = Math.sin(t) * 0.06;
          boat.position.x = p.x + Math.sin(t * 0.17) * 2.2;
        },
      });
  });
}

export function settleStrand(place, profile) {
  if (!place.cellAt(bridge.x, bridge.to)) return;
  const art = sculptor(),
    { plays } = readBeach(profile.beach);
  boardwalk(place, art);
  playground(place, art);
  settleBuskers(place, art);
  houses.forEach((h, i) => {
    const at = footprint(h),
      p = place.worldPos(at.cells[0].x, at.cells[0].z);
    const group = art.group(place.group, p.x + at.x - at.cells[0].x, 0, p.z + at.z - at.cells[0].z);
    facade(art, group, h.id, place);
    const door = at.cells.find(c => c.x === h.x && c.z === h.z - 1);
    for (const c of at.cells) {
      place.cellAt(c.x, c.z).walk = false;
      place.landmarks.set(c.x + ',' + c.z, { ...c, kind: 'house', id: h.id });
    }
    place.registerPickable(group, door, { anchorY: 1, magnet: 26 });
    place.dockLabels.push(label(place, h, plays[i]));
  });
}
