import { chartFor, extend } from './hex.js';
import { readGrove } from '../atlas/grove.js';
import { bridgeOf } from '../atlas/dial.js';
import { at } from '../atlas/origin.js';
import { villages } from '../villages/atlas.js';
import { area, limit, west, east, row, col, neighbours, readTown, survey } from './plan.js';

// Build Bay lies at three on the island clock. Its west flag always meets the bridge from home.
// Alternating rows and columns are public footpaths, even in a full district.
export const pier = bridgeOf('town').to;
export const quay = bridgeOf('town').from;
export const board = { x: pier.x, z: pier.z - 1 };
export function address(index, i) {
  return { x: pier.x + 1 + 2 * col(i), z: pier.z + 2 * (row(i) - row(west(index))) };
}

export function district(p) {
  if (!Array.isArray(p?.town?.districts) || !p.town.districts.length) return null;
  const { districts, current: index } = readTown(p.town);
  const tiles = districts[index];
  if (!Array.isArray(p.town.districts[index]) || p.town.districts[index].length !== area) return null;
  const info = survey(tiles, index);
  const stops = tiles.flatMap((t, i) => {
    if (!info.connected.has(i)) return [];
    const path = neighbours(i).map(j => info.roads.get(j)).filter(Boolean).sort((a, b) => a.length - b.length)[0];
    return [{ id: t.id, i, path }];
  });
  const shore = chartFor(p, index, tiles);
  return { index, tiles, info, stops, source: p.town, coasts: p.coasts,
    coast: shore.moves.length || shore.lit ? shore : null };
}

export function join(rows, d) {
  if (!d) return rows;
  const top = address(d.index, 0).z - 1;
  return extend(rows.map((line, z) => {
    const cells = [...line.padEnd(pier.x + 12, '#')];
    if (z >= top && z <= top + 10) cells.fill('L', pier.x, pier.x + 11);
    if (z === pier.z) cells.fill('V', quay.x + 1, pier.x);
    return cells.join('');
  }), d.coast);
}

const houses = ['home', 'tree', 'flat'];
const green = ['garden', 'wood', 'park'];
const leisure = ['pool', 'spa', 'shower', 'wheel'];
const find = (d, ids) => ids.map(id => d.stops.find(stop => stop.id === id)).find(Boolean);

export function linksAt(tiles, i, index) {
  const links = neighbours(i).filter(j => tiles[j]?.id === 'road').map(j => j - i);
  if (i === west(index)) links.push(-1);
  if (i === east(index)) links.push(1);
  if (!links.length) links.push(-1, 1);
  return links;
}

export function working(tiles, info, i) {
  const id = tiles[i].id;
  if (id === 'wind') return true;
  if (!info.connected.has(i)) return false;
  if (id === 'shop') return info.sales.has(i);
  if (id === 'factory' || leisure.includes(id)) return info.power >= info.used;
  return true;
}

// The village partners can visit even while their larger order needs work.
export function destination(d, who, now = {}, outing = false) {
  const shelter = find(d, ['porch', ...houses]);
  if (now.shelter || now.weather === 'rain') return shelter;
  const ice = d.stops.find(s => d.info.sales.has(s.i));
  const fun = d.info.power >= d.info.used && find(d, now.season === 'winter' ?
    ['spa', 'wheel', 'shower', 'pool'] : leisure);
  const grove = find(d, green);
  if (outing) {
    const play = d.stops.filter(s => leisure.includes(s.id) && d.info.power >= d.info.used ||
      s.id === 'porch' || s.id === 'fountain');
    if (play.length) return play[who % play.length];
  }
  const usual = [find(d, houses), grove, ice][who];
  return usual || fun || find(d, ['fountain', 'porch']) || grove || ice || shelter;
}

// Travel up the real promenade and only along the survey's road network.
// The last half-step is the pavement between the street and the front door.
export function journey(d, who, stop) {
  const { id, x, z } = villages[who];
  const points = [{ x, z }];
  // From the village over the bridge, south of the tree and on to the pier.
  const square = at(1, 6), tree = at(30, 8), rim = at(-7, 6);
  const corners = [{ x, z: z + 1 }, ...(id === 'bloom' ? [] : [{ x: rim.x, z: z + 1 }]), rim, square,
    { x: square.x, z: tree.z }, tree, { x: tree.x, z: pier.z }, pier];
  for (const to of corners) {
    for (let p = points.at(-1); p.x !== to.x || p.z !== to.z; p = points.at(-1)) {
      points.push(p.x === to.x ? { x: p.x, z: p.z + Math.sign(to.z - p.z) } : { x: p.x + Math.sign(to.x - p.x), z: p.z });
    }
  }
  if (stop) {
    for (const i of stop.path) points.push(address(d.index, i));
    const road = points.at(-1), door = address(d.index, stop.i);
    points.push({ x: (road.x + door.x) / 2, z: (road.z + door.z) / 2 });
  }
  return points;
}

// Travelling changes only the chosen district. No checkout or unlock runs.
export function chooseDistrict(p, previous, index, save) {
  if (!previous || p.town !== previous || !Number.isInteger(index) || index < 0 || index >= limit ||
      !Array.isArray(previous.districts?.[index])) return false;
  if (previous.current === index) return true;
  p.town = { ...previous, current: index };
  try {
    if (save()) return true;
  } catch { /* Leave the old crossing available on storage failure. */ }
  p.town = previous;
  return false;
}

export function earned(p, index) {
  const flags = p.townOrders?.[index];
  return Array.isArray(p.townOrders) && Number.isInteger(flags) && flags >= 0 && flags <= 7 ? flags : 0;
}

export function contract(d, who) {
  const { info, index } = d;
  const ready = [
    !!info.route && info.people >= 6,
    info.green >= 5 && !!find(d, green),
    info.visitors >= 2,
  ][who];
  const count = who === 2 ? 2 : 2 + (index + who) % 2;
  const unit = who === 2 ? 3 + index % 2 : 2;
  const cost = [1, 2, 2][who];
  return { ready, count, unit, cost, total: count * unit, profit: count * unit - cost };
}

// One receipt per partner and district, independent of changes to the plan.
// Recompute the quote at the point of sale. Exported designs convey no receipts.
export function settle(p, previous, who, answer, save) {
  if (!p || p.town !== previous || !Number.isInteger(who) || !villages[who]) return false;
  const d = district(p);
  if (!d || earned(p, d.index) & (1 << who)) return false;
  const { ready, profit } = contract(d, who);
  if (!ready || answer !== profit || !Number.isSafeInteger(p.bananas) || p.bananas < 0 ||
      !Number.isSafeInteger(p.bananas + profit)) return false;
  const before = { ...p };
  p.townOrders = Array.from({ length: Math.min(limit, p.town.districts.length) }, (_, i) => earned(p, i));
  p.townOrders[d.index] |= 1 << who;
  p.bananas += profit;
  if (who === 1) {
    p.groveLand = readGrove(p.groveLand);
    p.groveLand.water++;
  }
  try {
    if (save()) return true;
  } catch { /* Restore the three affected fields below. */ }
  for (const key of ['bananas', 'townOrders', 'groveLand']) {
    if (Object.hasOwn(before, key)) p[key] = before[key];
    else delete p[key];
  }
  return false;
}
