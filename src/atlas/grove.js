// A flag follows the island the explorer entered, even when a review question
// is borrowed from another world. Plots and the wallet belong to one profile.
export const routes = [
  { id: 'tide', code: 't', x: 8, edge: 26, colour: 0x149ecc, icon: '🌊' },
  { id: 'garden', code: 'g', x: 15, edge: 25, colour: 0x3cba6c, icon: '🌻' },
  { id: 'stump', code: 'u', x: 24, edge: 27, colour: 0xf3704b, icon: '🥥' },
  { id: 'vines', code: 'y', x: 33, edge: 27, colour: 0x9c6ade, icon: '🍇' },
];
export const keys = ['home', ...routes.map(r => r.id)];
export const crops = [
  { icon: '🌷', name: ['Tulpen', 'Tulips'], cost: 0, count: 4, price: 1, colour: 0xf54c83 },
  { icon: '🥕', name: ['Wortels', 'Carrots'], cost: 3, count: 6, price: 2, colour: 0xff853a },
  { icon: '🍓', name: ['Aardbeien', 'Strawberries'], cost: 6, count: 8, price: 3, colour: 0xf53856 },
];
export const builds = [
  { name: ['Tuinhuis', 'Cottage'], icon: '🏡', price: 12 },
  { name: ['Molen', 'Windmill'], icon: '🌾', price: 22 },
  { name: ['Winkeltje', 'Market stall'], icon: '🏪', price: 16 },
];
export const looks = [
  { name: ['Zon', 'Sunshine'], color: 0xffb52b, price: 0 },
  { name: ['Zee', 'Lagoon'], color: 0x19c9d2, price: 4 },
  { name: ['Bes', 'Berry'], color: 0xf44779, price: 4 },
  { name: ['Lila', 'Lilac'], color: 0xab80ff, price: 6 },
];
const safe = (n, max = 1e8) => Number.isSafeInteger(n) && n >= 0 && n <= max ? n : 0;
const selection = (i, owned) => owned & (1 << safe(i, 3)) && i === safe(i, 3) ? i : null;

export function readGrove(raw) {
  const plots = {};
  for (const id of keys) {
    const p = raw?.plots?.[id];
    const flags = safe(p?.flags), owned = safe(p?.owned, 7);
    const crop = safe(p?.crop, crops.length) || 0;
    plots[id] = { flags, owned, house: selection(p?.house, owned),
      crop, watered: !!crop && p?.watered === true, harvests: safe(p?.harvests) };
  }
  const dyes = safe(raw?.dyes, 15) | 1;
  return { plots, dyes, scarf: selection(raw?.scarf, dyes), paint: selection(raw?.paint, dyes),
    shared: safe(raw?.shared), costs: safe(raw?.costs), sales: safe(raw?.sales), water: safe(raw?.water),
    streak: safe(raw?.streak), stars: safe(raw?.stars), solo: safe(raw?.solo), help: raw?.help === true };
}
export function flag(profile, id, solo) {
  if (!id || id === 'home' || !keys.includes(id)) return;
  const book = profile.groveLand = readGrove(profile.groveLand);
  book.water++;
  book.streak = solo ? book.streak + 1 : 0;
  return ++book.plots[id].flags;
}

export function bill(plot, share) {
  const c = crops[plot.crop - 1];
  if (!c || !plot.watered) return null;
  const gift = share ? c.count / 2 : 0;
  const income = (c.count - gift) * c.price;
  return { gift, income, profit: income - c.cost };
}

// All transactions are synchronous. Recheck the current state at payment so a
// stale card can't collect a second harvest or spend another player's bananas.
export function transact(p, id, action, i, answer) {
  if (!keys.includes(id) || !Number.isSafeInteger(i) || i < 0 || !Number.isSafeInteger(p.bananas)) return false;
  const b = readGrove(p.groveLand), plot = b.plots[id];
  if (id !== 'home' && !plot.flags) return false;
  let amount = 0;
  if (action === 'plant' && !plot.crop && crops[i]) {
    amount = -crops[i].cost;
    b.costs -= amount;
    plot.crop = i + 1;
  } else if (action === 'water' && plot.crop && !plot.watered) {
    if (i === 1 && b.water) b.water--;
    else if (i !== 0 || answer !== crops[plot.crop - 1].count * 2) return false;
    plot.watered = true;
  } else if (action === 'sell' && i <= 1) {
    const due = bill(plot, i);
    if (!due || due.profit !== answer) return false;
    b.shared += due.gift;
    b.sales += due.income;
    amount = due.income;
    plot.crop = 0;
    plot.watered = false;
    plot.harvests++;
  } else if (action === 'build' && builds[i]) {
    if (!(plot.owned & (1 << i))) amount = -builds[i].price;
    plot.owned |= 1 << i;
    plot.house = plot.house === i ? null : i;
  } else if (['paint', 'scarf'].includes(action) && looks[i]) {
    if (!(b.dyes & (1 << i))) amount = -looks[i].price;
    b.dyes |= 1 << i;
    b[action] = b[action] === i ? null : i;
  } else return false;
  if (p.bananas + amount < 0) return false;
  p.bananas += amount;
  p.groveLand = b;
  return true;
}

// The original two story bridges and the villages keep their coordinates.
// Four public footbridges leave the southern shore. The former gates are docks.
export function archipelago(rows) {
  const grid = rows.map(row => [...row.replace(/[tguy]/g, 'L')]);
  grid[10][14] = grid[9][14] = 'L';
  while (grid.length < 39) grid.push(Array(rows[0].length).fill('#'));
  for (const [i, { x, edge, code }] of routes.entries()) {
    for (let z = edge; z < 31; z++) grid[z][x] = z === edge ? 'L' : 'V';
    const widths = [[1, 2, 3, 3, 2, 2, 1], [1, 2, 2, 3, 3, 2, 1],
      [1, 3, 3, 3, 3, 2, 1], [1, 2, 3, 3, 3, 2, 0]][i];
    widths.forEach((w, j) => grid[j + 31].fill('.', x - w, x + w + 1));
    for (let z = 31; z <= 35; z++) grid[z][x] = 'L';
    grid[33][x - 1] = 'L';
    grid[34][x + 1] = code;
    grid[34][x - 1] = 'L';
    grid[35][x - 1] = 'L';
    grid[32][x - 2] = 'd';
    grid[35][x + 2] = 'd';
  }
  return grid.map(row => row.join(''));
}
