// Each raft has three columns and four rows. A single move applies to both.
// Entries are the starting square, the three number pads, then any water gaps.
const layouts = [
  [[9, 7, 6, 2], [9, 7, 6, 3]],
  [[9, 3, 7, 5], [10, 3, 4, 8]],
  [[9, 4, 3, 11, 6], [9, 3, 0, 10]],
  [[10, 2, 5, 6, 4], [9, 0, 3, 1, 8]],
  [[10, 7, 11, 2, 5], [10, 2, 5, 4, 1]],
  [[11, 0, 5, 10, 1], [11, 5, 0, 3, 1, 6]],
  [[10, 6, 1, 4, 8, 5], [10, 5, 2, 6, 8, 1]],
  [[9, 7, 3, 0, 8, 1], [9, 2, 1, 7, 8, 3]],
];

const scripts = [
  [[3, 2, 6], [5, 4, 7],
    ['Zet Mimi en Dot op twee getallen die samen 8 zijn.', 'Land Mimi and Dot on two numbers that add up to 8.'],
    ['Begin met 3. Wat moet erbij om 8 te maken?', 'Start with 3. How much more makes 8?'], '3 + 5 = 8'],
  [[6, 5, 8], [12, 9, 14],
    ['Dot heeft dubbel zoveel ijsjes als Mimi. Hoeveel heeft ieder?', 'Dot has twice as many ice creams as Mimi. How many each?'],
    ['Verdubbel elk getal van Mimi. Welk antwoord zie je bij Dot?', 'Double each of Mimi’s numbers. Which result is on Dot’s raft?'], '2 × 6 = 12'],
  [[9, 12, 15], [15, 12, 9],
    ['Samen 24 kaartjes. Dot heeft er 6 meer dan Mimi.', '24 tickets in total. Dot has 6 more than Mimi.'],
    ['Leg de 6 extra kaartjes apart. Deel de rest eerlijk.', 'Set the 6 extra tickets aside. Share the rest equally.'], '9 + 15 = 24 · 15 − 9 = 6'],
  [[24, 20, 32], [18, 6, 19],
    ['Dot betaalt 25% minder dan Mimi. Kies hun prijzen in euro’s.', 'Dot pays 25% less than Mimi. Find their prices in euros.'],
    ['Haal een kwart van Mimi’s prijs af. Dot betaalt de rest.', 'Take a quarter off Mimi’s price. Dot pays the rest.'], '€24 − €6 = €18'],
  [[8, 6, 9], [6, 8, 5],
    ['Een rechthoekig bad van 48 m². Mimi kiest de lange kant, Dot de korte.', 'A rectangular pool covers 48 m². Mimi picks the long side, Dot the short side.'],
    ['Lengte × breedte is 48. Kies voor Mimi het grootste getal van de twee.', 'Length × width is 48. Give Mimi the larger number.'], '8 m × 6 m = 48 m²'],
  [[40, 30, 20], [20, 30, 40],
    ['Samen één uur op het podium. Mimi zingt twee keer zo lang als Dot. Hoeveel minuten elk?', 'One hour on stage between them. Mimi sings twice as long as Dot. How many minutes each?'],
    ['Verdeel 60 minuten in drie delen. Mimi krijgt twee delen.', 'Split 60 minutes into three equal parts. Mimi gets two.'], '40 + 20 = 60 · 40 = 2 × 20'],
  [[24, 21, 15], [18, 15, 26],
    ['Wij drieën hebben gemiddeld 18 punten. Ik heb er 12. Wat scoren Mimi en Dot?', 'The three of us average 18 points. I have 12. What did Mimi and Dot score?'],
    ['Drie keer het gemiddelde is ons totaal. Haal mijn 12 eraf.', 'Triple the average to get our total. Take away my 12.'], '(12 + 24 + 18) ÷ 3 = 18'],
  [[3, 4, 5], [5, 4, 3],
    ['8 voertuigen, 21 wielen. Mimi telt fietsen, Dot telt driewielers.', '8 vehicles, 21 wheels. Mimi counts bikes, Dot counts tricycles.'],
    ['Met 8 fietsen heb je 16 wielen. Elke driewieler voegt één wiel toe.', '8 bikes have 16 wheels. Each tricycle adds one extra wheel.'], '3 × 2 + 5 × 3 = 21'],
];

export const arrows = ['↑', '→', '↓', '←'];

function encore(day) {
  const seed = Math.floor(day / 4);
  const x = 2 + seed % 9, y = 3 + Math.floor(seed / 9) % 8;
  if (day % 4 === 1) {
    const b = x + y;
    return [[x, b, x + 1], [b, x, b - 1],
      [`${x + b} ballonnen. Dot heeft er ${y} meer dan Mimi. Hoeveel heeft ieder?`,
        '{0} balloons. Dot has {1} more than Mimi. How many each?', x + b, y],
      ['Leg de extra ballonnen apart. Halveer de rest.', 'Set the extra balloons aside. Halve the rest.'],
      `${x} + ${b} = ${x + b} · ${b} − ${x} = ${y}`];
  }
  if (day % 4 === 2) {
    return [[4 * x, 3 * x, 5 * x], [3 * x, x, 2 * x],
      [`Mimi betaalt de volle prijs. Dot bespaart €${x} met 25% korting. Wat betalen ze elk?`,
        'Mimi pays full price. Dot saves €{0} with a 25% discount. How much does each pay?', x],
      ['De korting is één kwart. Mimi betaalt vier kwarten, Dot drie.',
        'The saving is one quarter. Mimi pays four quarters, Dot pays three.'],
      `€${4 * x} − €${x} = €${3 * x}`];
  }
  if (day % 4 === 3) {
    const a = x + y;
    return [[a, y, a + 1], [y, a, y - 1],
      [`Het podium is ${a * y} m² met een omtrek van ${2 * (a + y)} m. Mimi kiest de lange zijde, Dot de korte.`,
        'The stage is {0} m² with a perimeter of {1} m. Mimi picks the long side, Dot the short side.', a * y, 2 * (a + y)],
      ['Halveer de omtrek. Dat is de lengte plus de breedte.', 'Half the perimeter is length plus width.'],
      `${a} × ${y} = ${a * y} · 2 × (${a} + ${y}) = ${2 * (a + y)}`];
  }
  const total = 2 * x + 5 * y;
  return [[x, x + 1, x + (seed % 2 ? -1 : 2)], [y, y - 2, y + (seed % 3 ? 1 : -1)],
    [`${x + y} fiches, samen ${total} punten. Mimi telt de fiches van 2, Dot die van 5.`,
      '{0} tokens worth {1} points. Mimi counts the twos, Dot the fives.', x + y, total],
    ['Reken eerst met alleen tweeën. Elke vijf geeft 3 punten extra.',
      'Start with only twos. Each five adds 3 more points.'],
    `${x} × 2 + ${y} × 5 = ${total}`];
}

// The encore reflects whole rafts together, preserving their movement rules.
export function puzzle(index, day) {
  if (!Number.isInteger(index) || index < 0 || index > 8) return null;
  const daily = index === 8;
  const seed = daily ? day : 0;
  if (!Number.isSafeInteger(seed) || seed < 0) return null;
  const [a, b, clue, hint, proof] = daily ? encore(seed) : scripts[index];
  const layout = layouts[daily ? 2 + seed % 6 : index];
  const reflect = i => {
    const x = i % 3, y = Math.floor(i / 3);
    return (seed & 1 ? 2 - x : x) + 3 * (seed & 2 ? 3 - y : y);
  };
  const rafts = layout.map((row, i) => {
    const [start, target, second, third, ...holes] = row.map(reflect);
    const numbers = i ? b : a;
    return { start, target, holes, pads: { [target]: numbers[0], [second]: numbers[1], [third]: numbers[2] } };
  });
  const start = rafts.map(r => r.start);
  const game = { index, day, rafts, start, clue, hint, proof, pair: [a[0], b[0]] };
  game.par = route(game, start).length;
  return game;
}

export function move(game, pos, dir) {
  const next = pos.map((from, i) => {
    const x = from % 3 + [0, 1, 0, -1][dir];
    const y = Math.floor(from / 3) + [-1, 0, 1, 0][dir];
    return x >= 0 && x < 3 && y >= 0 && y < 4 && !game.rafts[i].holes.includes(y * 3 + x)
      ? y * 3 + x : from;
  });
  return next.some((n, i) => n !== pos[i]) ? next : pos;
}

export const hit = (game, pos) => game.rafts.every((r, i) => pos[i] === r.target);

// At most 12 × 12 states. Search from the actual positions so even after a
// detour the next hint still works. Mark a no-op as seen with its parent.
export function route(game, start) {
  const queue = [[start, []]], seen = new Set([start.join()]);
  for (const [pos, path] of queue) {
    if (hit(game, pos)) return path;
    for (let d = 0; d < 4; d++) {
      const next = move(game, pos, d);
      if (seen.has(next.join())) continue;
      seen.add(next.join());
      queue.push([next, [...path, d]]);
    }
  }
  return null;
}
