import { neighbours } from './plan.js';

// Everything along the road, each with the shortest way to its door.
export const stopsOf = (tiles, info, near = neighbours) => tiles.flatMap((t, i) => {
  if (!info.connected.has(i)) return [];
  const path = near(i).map(j => info.roads.get(j)).filter(Boolean).sort((a, b) => a.length - b.length)[0];
  return [{ id: t.id, i, path }];
});

const green = ['garden', 'wood', 'park'];
const find = (d, ids) => ids.map(id => d.stops.find(stop => stop.id === id)).find(Boolean);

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
