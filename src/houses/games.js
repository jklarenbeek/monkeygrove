// The puzzles of the houses on Music Beach, without any screen. `deal[id](rng, level)` makes one
// that can always be solved. `level` runs from 0, the youngest groups, to 3, the oldest.
const distinct = (n, make) => {
  const found = new Set();
  while (found.size < n) found.add(make());
  return [...found];
};
const sum = list => list.reduce((a, b) => a + b, 0);

// Mango: find the fruit that weighs exactly as much as the crate. At level 3 in grams, for a whole number of kilos.
function mango(rng, level) {
  const [least, most, step, parts, count] = [[1, 4, 1, 2, 4], [2, 9, 1, 3, 6], [5, 40, 1, 3, 6], [2, 28, 25, 3, 6]][level];
  const fresh = () => rng.int(least, most) * step;
  let fruit = distinct(count, fresh),
    goal = sum(fruit.slice(0, parts));
  while (level === 3 && (goal !== 1000 || fruit.length !== count)) {
    const two = distinct(2, fresh);
    fruit = [...new Set([...two, 1000 - sum(two), ...distinct(3, fresh)])];
    goal = fruit[2] >= 50 ? sum(fruit.slice(0, 3)) : 0;
  }
  return { goal, fruit: rng.shuffle(fruit.map((weight, i) => ({ weight, part: i < parts }))), grams: level === 3 };
}

// Goat: a row that goes on in the same way. Costumes for the youngest, then numbers.
const units = [
  ['AB', 'AAB', 'ABB'],
  ['ABC', 'AABB', 'ABAC', 'ABBC'],
];
function goat(rng, level) {
  if (level < 2) {
    const unit = rng.pick(units[level]),
      faces = rng.shuffle([0, 1, 2, 3]);
    const at = i => faces[unit.charCodeAt(i % unit.length) - 65],
      long = unit.length * 2 + rng.int(0, unit.length - 1);
    return {
      faces: true,
      unit: unit.length,
      row: Array.from({ length: long }, (_, i) => at(i)),
      answer: at(long),
      options: rng.shuffle(faces.slice(0, new Set(unit).size + 1)),
    };
  }
  const row = [],
    steps = [];
  const kind = level === 2 ? 'add' : rng.pick(['times', 'two', 'grow']);
  const a = rng.int(2, level === 2 ? 12 : 9),
    b = -rng.int(1, a - 1),
    down = kind === 'add' && rng.chance(0.4);
  let n = kind === 'times' ? rng.int(1, 5) : down ? a * 6 + rng.int(0, 9) : rng.int(1, 20);
  const factor = rng.pick([2, 3]);
  for (let i = 0; i < 6; i++) {
    row.push(n);
    if (i === 5) break;
    if (kind === 'times') {
      steps.push('× ' + factor);
      n *= factor;
      continue;
    }
    const step = kind === 'add' ? (down ? -a : a) : kind === 'two' ? (i % 2 ? b : a) : a + i;
    steps.push((step < 0 ? '− ' : '+ ') + Math.abs(step));
    n += step;
  }
  const answer = row.pop(),
    last = row.at(-1),
    wrong = [answer + 1, answer - 1, last + (last - row.at(-2)), answer + 10, last + 1].filter(x => x >= 0 && x !== answer);
  return { faces: false, row, steps, answer, options: rng.shuffle([answer, ...[...new Set(wrong)].slice(0, 3)]) };
}

// Hammock: turn over two cards that belong together.
const fractions = [['1/2', 50], ['1/4', 25], ['3/4', 75], ['1/5', 20], ['1/10', 10], ['2/5', 40], ['4/5', 80], ['3/10', 30]];
function hammock(rng, level) {
  let pairs;
  if (level === 0) pairs = rng.shuffle([1, 2, 3, 4, 5, 6]).slice(0, 4).map(n => [{ text: String(n) }, { dots: n }]);
  else if (level === 1) pairs = [1, 2, 3, 4, 5].map(n => [{ text: String(n) }, { text: String(10 - n) }]);
  else if (level === 2) {
    const seen = new Set();
    pairs = [];
    while (pairs.length < 6) {
      const a = rng.int(3, 9),
        b = rng.int(3, 9);
      if (seen.has(a * b)) continue;
      seen.add(a * b);
      pairs.push([{ text: a + ' × ' + b }, { text: String(a * b) }]);
    }
  } else pairs = rng.shuffle(fractions).slice(0, 6).map(([f, p]) => [{ text: f }, { text: p + '%' }]);
  return { cards: rng.shuffle(pairs.flatMap((two, pair) => two.map(face => ({ ...face, pair })))) };
}

// Pier: the stars of a picture, numbered in steps. Some stars do not belong to it.
// The line runs past the points in order. `join` closes it, from the first to the last unless it says otherwise.
export const pictures = [
  { icon: '⛵', name: ['een zeilboot', 'a sailing boat'], at: [[48, 8], [76, 46], [48, 46], [48, 63], [87, 63], [71, 85], [27, 85], [11, 63]], join: [[0, 2], [7, 3]] },
  { icon: '🐟', name: ['een vis', 'a fish'], at: [[12, 46], [32, 24], [55, 26], [72, 44], [90, 26], [90, 70], [72, 60], [54, 74], [30, 70]] },
  { icon: '🏠', name: ['een huis', 'a house'], at: [[50, 8], [86, 36], [74, 50], [74, 86], [58, 86], [58, 62], [41, 62], [41, 86], [22, 86], [22, 50], [12, 36]] },
  { icon: '👑', name: ['een kroon', 'a crown'], at: [[14, 24], [32, 50], [50, 14], [68, 50], [86, 24], [80, 80], [50, 84], [20, 80]] },
  { icon: '🪁', name: ['een vlieger', 'a kite'], at: [[26, 32], [52, 6], [78, 32], [52, 60], [40, 74], [58, 82], [44, 95]], join: [[0, 3]] },
  { icon: '❤️', name: ['een hart', 'a heart'], at: [[50, 30], [66, 13], [85, 24], [85, 47], [50, 86], [15, 47], [15, 24], [34, 13]] },
];
const strays = [[8, 8], [92, 8], [8, 92], [93, 92], [8, 60], [94, 54], [28, 8]];
function pier(rng, level) {
  const picture = rng.pick(pictures),
    step = rng.pick([[1], [2, 5, 10], [3, 4, 6, 8], [7, 9, 12, 15, 25]][level]);
  const first = level === 3 && rng.chance(0.4) ? rng.int(1, step - 1) : step;
  const stars = picture.at.map(([x, y], i) => ({ x, y, n: first + step * i }));
  const last = stars.at(-1).n;
  const free = rng.shuffle(strays.filter(([x, y]) => stars.every(s => Math.hypot(s.x - x, s.y - y) > 17)));
  if (level)
    for (const [x, y] of free.slice(0, 2)) {
      let n;
      do n = rng.int(2, last);
      while (stars.some(s => s.n === n));
      stars.push({ x, y, n });
    }
  return { picture, step, first, length: picture.at.length, stars };
}

// Boats: colour the second half of the sail as a mirror image, or at level 3 turned half way round.
export const twin = (i, wide, high, turn) => {
  const x = i % wide,
    y = Math.floor(i / wide);
  return (turn ? high - 1 - y : y) * wide + wide - 1 - x;
};
function boats(rng, level) {
  const wide = level ? 3 : 2,
    high = level ? 4 : 3,
    colours = [1, 2, 3, 3][level],
    turn = level === 3;
  const cells = Array(wide * high).fill(0);
  const many = [3, 5, 7, 6][level];
  rng.shuffle([...cells.keys()]).slice(0, many).forEach((i, k) => (cells[i] = 1 + (k % colours)));
  const goal = cells.map((_, i) => cells[twin(i, wide, high, turn)]);
  return { wide, high, colours, turn, cells, goal };
}

// Coconut: pour the glass exactly as full as the order says. Everything is counted in `whole` equal parts.
function coconut(rng, level) {
  const [whole, scoops, goals] = [
    [5, [1], [3, 4, 5]],
    [10, [2, 3, 5], [4, 6, 7, 8, 9, 10]],
    [8, [1, 2, 4], [3, 5, 6, 7]],
    [12, [2, 3, 4, 6], [5, 7, 8, 9, 10, 11]],
  ][level];
  return { whole, scoops, goal: rng.pick(goals), plain: level < 2 };
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export const fraction = (a, b) => (a % b ? a / gcd(a, b) + '/' + b / gcd(a, b) : String(a / b));

// Crab Club: which house does this song belong to?
const crab = songs => (rng, level) => {
  const options = rng.shuffle(songs).slice(0, 3 + (level > 1));
  return { answer: rng.pick(options), options };
};

export const deal = { mango, goat, hammock, pier, boats, coconut, crab: crab(['mango', 'goat', 'hammock', 'pier', 'boats', 'coconut']) };
export const rounds = { mango: 3, goat: 3, hammock: 1, pier: 1, boats: 2, coconut: 3, crab: 3 };
