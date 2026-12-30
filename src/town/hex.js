import { readTown, area, limit, lot } from './plan.js';
import { nextSeed, readGrove } from '../atlas/grove.js';
import { bridgeOf } from '../atlas/dial.js';

const pier = bridgeOf('town').to;
// The first plank of the little bridge to the coast, just east of the town.
export const crossing = { x: pier.x + 11, z: pier.z };

// Point-up hexagons. Sides run clockwise from east. Only addresses and turns
// cross the save boundary. Both worlds derive the same six shores from them.
export const directions = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
export const hexes = [];
for (let r = -2; r <= 2; r++) {
  for (let q = -2; q <= 2; q++) {
    if (Math.abs(q + r) <= 2) hexes.push({ q, r });
  }
}
export const around = hexes.map(({ q, r }) => directions.map(([x, y]) =>
  hexes.findIndex(h => h.q === q + x && h.r === r + y)));

// g = grass, r = road, w = water, v = village. The little viaduct carries
// its road over the stream. A gap with no legal piece gets its own fitted meadow.
export const patterns = ['rggrgg', 'wgwggg', 'vgrggg', 'gggggg', 'rgrggg', 'rwgrwg'];
export const target = { r: 2, w: 1, v: 1, g: 2 };
export const turn = (sides, n) => sides.slice(6 - n) + sides.slice(0, 6 - n);
// The spring, two road exits and village gate all face available sites.
// Completing the land always satisfies the lamp, even in a meadow town.
const fixed = { 7: 'rggrgg', 8: 'rggrgg', 9: 'rrvrgw' };

export function shores(board, i) {
  return around[i].map((j, k) => board[j]?.[(k + 3) % 6]);
}

// No isolated islands. A second neighbour can veto a first match.
export function fits(board, i, sides) {
  if (!hexes[i] || board[i]) return false;
  const border = shores(board, i);
  return border.some(Boolean) && border.every((edge, k) => !edge || sides[k] === edge);
}

// A piece can lie here, and its own road or river goes on in the land beside it.
export function joins(board, i, id, n) {
  const sides = turn(patterns[id], n), line = 'rw--rw'[id];
  return fits(board, i, sides) && shores(board, i).some((edge, k) => edge === line && sides[k] === line);
}

export function infill(board, i) {
  if (!hexes[i] || board[i]) return;
  const border = shores(board, i);
  if (!border.some(Boolean)) return;
  for (const piece of patterns) {
    for (let n = 0; n < 6; n++) if (fits(board, i, turn(piece, n))) return;
  }
  // Don't cap the village stream when a tight gap still has an outlet.
  if (border.filter(side => side === 'w').length === 1) {
    const outlet = border.findIndex((side, k) => !side && around[i][k] >= 0);
    if (outlet >= 0) border[outlet] = 'w';
  }
  return border.map(side => side || 'g').join('');
}

// Stay on one network, even on a bridge. First visits are shortest paths.
// Only the two original road tiles are ineligible as a child's destination.
export function route(board, edge) {
  const paths = [[9]], seen = new Set([9]);
  for (const path of paths) {
    const i = path.at(-1);
    around[i].forEach((j, k) => {
      if (seen.has(j) || board[i][k] !== edge || board[j]?.[(k + 3) % 6] !== edge) return;
      seen.add(j);
      paths.push([...path, j]);
    });
  }
  return paths.findLast(path => !fixed[path.at(-1)]) || [9];
}

export function stream(board) {
  return route(board, 'w');
}

function place(board, move) {
  if (!Array.isArray(move) || !Number.isInteger(move[0]) ||
      !Number.isInteger(move[1]) || !Number.isInteger(move[2])) return;
  const [i, id, n] = move;
  const fromLot = id === 2 && move.length === 4 && Number.isInteger(move[3]) && move[3] >= 0 && move[3] < area;
  if ((!fromLot && move.length !== 3) || n < 0 || n >= 6) return;
  const sides = id === patterns.length && !n ? infill(board, i) : patterns[id] && turn(patterns[id], n);
  if (!sides || !fits(board, i, sides)) return false;
  board[i] = sides;
  return true;
}

// Stop at the first unreadable turn rather than moving later land to a new
// address. A gift receipt survives undo, even after the last tile is gone.
export function coast(raw, tiles) {
  const board = Object.assign(Array(hexes.length).fill(null), fixed);
  const moves = [], stock = { r: 0, w: 0, v: 0, g: 0 };
  if (raw?.v === 1 && Array.isArray(raw.moves)) {
    for (const move of raw.moves.slice(0, 16)) {
      if (!place(board, move)) break;
      moves.push(move);
      for (const side of shores(board, move[0])) if (side) stock[side]++;
    }
  }
  const lit = raw?.v === 1 && raw.lit === true;
  const river = stream(board), end = river.at(-1);
  // A stream surrounded on all sides forms a pond. Finishing the island
  // lets the family swim there too, without making a child tear down land.
  const pond = river.length === 2 && !around[end].some((j, k) => j >= 0 && !board[j] && board[end][k] === 'w');
  const swim = river.length >= 3 || pond && board.every(Boolean);
  // Only the child's own land can host a live address. One place per
  // address in this district. Never infer ownership from a coastal save.
  const links = [];
  if (Array.isArray(raw?.links)) {
    for (const pair of raw.links.slice(0, moves.length)) {
      if (!Array.isArray(pair) || pair.length !== 2) continue;
      const [cell, ref] = pair;
      if (!moves.some(m => m[0] === cell) || links.some(([i, r]) => i === cell || r === ref)) continue;
      if (ref === 'garden' || ref === 'district' ||
          (Number.isInteger(ref) && ref >= 0 && ref < area && (!tiles || tiles[ref]))) links.push([cell, ref]);
    }
  }
  return { board, moves, links, stock, lit, river, pond, swim, ready: Object.keys(target).every(k => stock[k] >= target[k]) };
}

export function chartFor(p, index, tiles) {
  const raw = Array.isArray(p.coasts) && p.coasts[index];
  return coast(raw, tiles || (raw?.links && (readTown(p.town).districts[index] || [])));
}

// The player's own street supplies the buildings, including paint and style.
// Changes follow the street without copying or granting any bought plans.
export function villageLots(tiles) {
  return tiles.flatMap((t, i) => ['home', 'tree', 'shop', 'flat', 'porch'].includes(t?.id) ? [i] : []);
}

export function landmark(tiles, board, i, moves = []) {
  if (i === 7) return;
  if (i === 8 || board[i] === 'gggggg') return tiles.find(t => t?.id === 'wood') || lot('wood');
  if (board[i]?.includes('v')) {
    const homes = villageLots(tiles);
    const address = moves.find(m => m[0] === i)?.[3];
    return tiles[homes.includes(address) ? address : homes[0]] || lot('home');
  }
}

// Pick a legal base for a personal tile. A meadow leaves space for a
// garden. A street or stream that reaches this spot always takes priority.
export function foundation(board, cell, road = false) {
  if (!hexes[cell] || board[cell] || !around[cell].some(j => board[j])) return;
  for (const id of road ? [0,4,5,3,2,1] : [3,0,4,2,1,5]) {
    for (let n = 0; n < 6; n++) {
      if (fits(board, cell, turn(patterns[id], n))) return [cell, id, n];
    }
  }
  return [cell, patterns.length, 0];
}

// A personal tile can use unclaimed land, including on a completed
// board, or extend the coast. A missing entry cannot be selected.
export function sitesFor({ board, moves, links }, road) {
  const sites = new Map();
  board.forEach((sides, i) => {
    if (sides) {
      if (moves.some(m => m[0] === i) && !links.some(([j]) => j === i)) sites.set(i, { sides });
    } else {
      const move = foundation(board, i, road);
      if (!move) return;
      const [, id, n] = move;
      sites.set(i, { move, sides: id === patterns.length ? infill(board, i) : turn(patterns[id], n) });
    }
  });
  return sites;
}

// The beacon and each paid order earn one seed and one can. The can
// already given for lighting the beacon or helping Pip is part of this gift.
export function gardenDelivery(p) {
  const book = p.groveLand = readGrove(p.groveLand);
  const water = book.water < 1e8 ? 1 : 0;
  book.water += water;
  return { seed: nextSeed(book), water };
}

// A link on existing land changes no edges or receipts. When extending
// the coast, save both the new ground and its address in the same write.
export function saveCoast(p, previous, source, move, persist, site) {
  if (!p || p.town !== previous || p.coasts !== source) return false;
  const town = readTown(previous), i = town.current;
  const { moves, links, lit } = chartFor(p, i, town.districts[i]);
  const next = { v: 1, moves, lit };
  if (move === null) {
    if (!moves.length || site) return false;
    moves.pop();
  } else if (move !== undefined) moves.push(move);
  else if (!site) return false;
  if (site) {
    const { cell, ref } = site;
    if (!moves.some(m => m?.[0] === cell) || (move && cell !== move[0])) return false;
    const occupied = links.some(([j]) => j === cell);
    if (ref === null && (!occupied || move)) return false;
    if (ref !== null && occupied) return false;
    next.links = links.filter(([j, r]) => j !== cell && r !== ref);
    if (ref !== null) next.links.push([cell, ref]);
  } else next.links = links.filter(([cell]) => moves.some(m => m[0] === cell));
  const state = coast(next, town.districts[i]);
  if (state.moves.length !== moves.length || state.links.length !== next.links.length ||
      (move?.length === 4 && !villageLots(town.districts[i]).includes(move[3]))) return false;
  if (!next.links.length) delete next.links;
  const before = { ...p };
  if (!previous) p.town = town;
  p.coasts = Array.isArray(source) ? source.slice(0, limit) : [];
  p.coasts[i] = next;
  const won = move && state.ready && !lit;
  if (won) next.lit = true;
  const prize = won ? gardenDelivery(p) : null;
  try {
    if (persist(prize)) return true;
  } catch { /* Restore land, starter district and delivery as one change. */ }
  for (const key of ['town', 'coasts', 'groveLand']) {
    if (Object.hasOwn(before, key)) p[key] = before[key];
    else delete p[key];
  }
  return false;
}

// A 6 by 6⅔ hex grid keeps every hex centre on a real footstep.
// 'X' reserves custom floor cells. Their surface is drawn by the landscape itself.
export function centre(i) {
  const { q, r } = hexes[i];
  return { x: pier.x + 29 + 6 * q + 3 * r, z: pier.z + 5 * r };
}

export function extend(rows, state) {
  if (!state) return rows;
  const grid = rows.map(row => [...row.padEnd(pier.x + 46, '#')]);
  grid[pier.z].fill('V', crossing.x, crossing.x + 3);
  state.board.forEach((sides, i) => {
    if (!sides) return;
    const c = centre(i);
    for (let dz = -3; dz <= 3; dz++) {
      for (let dx = -3; dx <= 3; dx++) {
        if (5 * Math.abs(dx) + 9 * Math.abs(dz) <= 30) grid[c.z + dz][c.x + dx] = 'X';
      }
    }
  });
  return grid.map(row => row.join(''));
}
