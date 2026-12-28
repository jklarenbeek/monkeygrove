// Reads an ASCII template into cells and markers. Pure: no THREE, no scene. What only a
// lesson does with a board is in board.js.
import { WILD } from './land.js';

const MARKER_CHARS = 'PAspcDdoBmVMTON tguy lfehkbjzrHQX'.replace(/ /g, '');
export const HEIGHTS = { '.': 0, ',': 0, 1: 1, 2: 2 };

export function parseLayout(rows) {
  const d = rows.length, w = rows[0].length;
  const cells = [];
  const markers = {};
  for (let z = 0; z < d; z++) {
    cells.push([]);
    for (let x = 0; x < w; x++) {
      const ch = rows[z][x] || '#';
      if (ch === '#') { cells[z].push(null); continue; }
      const wild = WILD[ch], h = wild?.h ?? HEIGHTS[ch] ?? 0;
      const cell = { h, walk: ch !== 'H' && ch !== 'Q' && !wild?.tree && !wild?.sight, ch, alt: ch === ',' };
      if (wild) cell.wild = wild;
      cells[z].push(cell);
      if (MARKER_CHARS.includes(ch)) {
        (markers[ch] = markers[ch] || []).push({ x, z });
      }
    }
  }
  return { w, d, cells, markers };
}

// Sandy beach rim (hub): plain ground-level floor that touches open water turns
// to shore sand (','), so the island gets a real coastline — sand at the sea,
// grass inside, stone on the heights — instead of lawn running into the ocean.
// Pure rows -> rows: markers and raised tiles are never touched, and every ','
// stays plain walkable floor, so pathing and scatter eligibility are unchanged.
// Runs AFTER applyIslandRows so the rim follows the coastline as it is right
// now (bridge gaps rim as water until their planks are built).
export function beachRim(rows) {
  const at = (x, z) => rows[z]?.[x] ?? '#';
  return rows.map((row, z) => row.split('').map((ch, x) => {
    if (ch !== '.') return ch;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (at(x + dx, z + dz) === '#') return ',';
    }
    return ch;
  }).join(''));
}
