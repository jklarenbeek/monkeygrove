import { chartFor, landmark } from '../town/hex.js';
import { col, east, encode, readTown, row, starter, west } from '../town/plan.js';
import { berth, beside, cells, meadow, open } from './isle.js';

// The streets of Build Bay and the shores of Lantern Coast move to islands of their own. Nothing in the old
// save is changed or removed here: plans that were bought, prizes, orders and crates stay where they are.
export const own = 5; // the island of your seat and the four around it
const STREET = 0, SHORE = 1;

// The four sides a square plot had. The two others stay grass, so a street joins what it joined before.
const square = (i, k) => {
  const j = beside[i][k];
  return j >= 0 && Math.abs(col(i) - col(j)) + Math.abs(row(i) - row(j)) === 1;
};
export function street(tiles, index) {
  const land = tiles.map((t, i) => {
    if (!t) return null;
    let sides = meadow;
    beside[i].forEach((j, k) => {
      if (square(i, k) && tiles[j] && (t.id === 'road' || tiles[j].id === 'road')) sides = open(sides, k, 'r');
    });
    // The flags at both ends of the bus lane.
    if (t.id === 'road' && i === west(index)) sides = open(sides, 3, 'r');
    if (t.id === 'road' && i === east(index)) sides = open(sides, 0, 'r');
    return { id: t.id, paint: t.paint, style: t.style, sides };
  });
  return { land, from: [STREET, index] };
}

export function shore(chart, tiles, index) {
  const land = Array(cells).fill(null), { board, moves, links } = chart;
  board.forEach((sides, i) => {
    if (!sides) return;
    const ref = links.find(([cell]) => cell === i)?.[1];
    const look = i === 7 ? { id: 'beacon' } : ref === 'garden' ? { id: 'patch' } : ref === 'district' ? { id: 'sign' }
      : ref !== undefined ? tiles[ref] : landmark(tiles, board, i, moves);
    land[berth[i]] = { id: look?.id || 'land', paint: look?.paint ?? 0, style: look?.style ?? 0, sides };
  });
  return { land, from: [SHORE, index] };
}

// Everything a child has built, oldest first, each street before its own shore. A street that opened by
// itself and was never touched is not a build.
export function builds(p) {
  if (!p?.town && !Array.isArray(p?.coasts)) return [];
  const { districts } = readTown(p.town);
  return districts.flatMap((tiles, index) => {
    const chart = chartFor(p, index, tiles), out = [];
    if (encode(tiles) !== encode(starter(index))) out.push(street(tiles, index));
    if (chart.moves.length || chart.lit) out.push(shore(chart, tiles, index));
    return out;
  });
}

// The first five fill the islands. The others wait on the shelf, whole, and can change places with an island.
export function carry(p) {
  const list = builds(p);
  return { isles: Array.from({ length: own }, (_, i) => list[i] || null), shelf: list.slice(own) };
}
