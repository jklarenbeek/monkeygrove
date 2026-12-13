// Data shared with the parent summary. No written input or dates are stored.
export const jobs = {
  architect: ['Eilandarchitect', 'Island architect'],
  trade: ['Handelsreis', 'Trade voyage'],
  hotel: ['Dorpshotel', 'Village hotel'],
  restaurant: ['Restaurantchef', 'Restaurant manager'],
  weather: ['Weerstation', 'Weather station'],
  detective: ['Speurbureau', 'Detective agency'],
  bridge: ['Bruggenbouw', 'Bridge engineer'],
};
export const domains = {
  number: ['Getallen', 'Numbers'], ratio: ['Verhoudingen', 'Ratios'],
  measure: ['Meten en meetkunde', 'Measurement and geometry'], data: ['Verbanden', 'Data and patterns'],
};
export const phases = ['read', 'plan', 'solve', 'reason'];
export const roles = Object.keys(jobs);
const valid = n => Number.isSafeInteger(n) && n >= 0 && n < 1e7;
const keyOf = (role, grade, hard) => role + grade + (hard ? 'S' : 'F');

export function readBook(raw) {
  const clean = { rows: {}, bookmarks: {}, weights: Array(12).fill(10) };
  if (!raw?.rows) return clean;
  for (const role of roles) for (const grade of [6, 7, 8]) for (const hard of [false, true]) {
    for (const suffix of ['', '2']) {
      const key = keyOf(role, grade, hard) + suffix;
      const r = raw.rows[key];
      if (!r || !valid(r.done) || !valid(r.solo) || r.solo > r.done || !Object.hasOwn(domains, r.domain)) continue;
      const support = phases.map((_, i) => valid(r.support?.[i]) ? Math.min(r.done, r.support[i]) : 0);
      clean.rows[key] = { role, grade, hard, domain: r.domain, solo: r.solo, done: r.done,
        lastSolo: r.lastSolo === true, turn: valid(r.turn) ? r.turn : 0, support };
      if (r.done) clean.last = key;
    }
  }
  if (typeof raw.last === 'string' && Object.hasOwn(clean.rows, raw.last)) clean.last = raw.last;
  if (Array.isArray(raw.weights) && raw.weights.length === 12
    && raw.weights.every(n => valid(n) && n <= 20)) clean.weights = [...raw.weights];
  const restore = d => {
    if (d && roles.includes(d.role) && [6, 7, 8].includes(d.grade) && typeof d.hard === 'boolean'
      && valid(d.index) && d.index < 12 && valid(d.help) && d.help < 16
      && d.round === roundFor(clean, d.role, d.grade, d.hard)) {
      return { role: d.role, grade: d.grade, hard: d.hard, index: d.index, help: d.help, round: d.round };
    }
  };
  for (const rawMark of Object.values(raw.bookmarks || {}).slice(0, 42)) {
    const d = restore(rawMark);
    if (d) clean.bookmarks[keyOf(d.role, d.grade, d.hard)] = d;
  }
  clean.draft = restore(raw.draft);
  return clean;
}

export function openCase(book, role, grade, hard) {
  const d = book.draft;
  if (d) book.bookmarks[keyOf(d.role, d.grade, d.hard)] = d;
  const key = keyOf(role, grade, hard);
  book.draft = book.bookmarks[key] || { role, grade, hard, round: roundFor(book, role, grade, hard), index: 0, help: 0 };
  delete book.bookmarks[key];
  return book.draft;
}

export function roundFor(book, role, grade, hard) {
  const key = keyOf(role, grade, hard);
  return (book.rows[key]?.done || 0) + (book.rows[key + '2']?.done || 0);
}

export function lights(book, grade) {
  return roles.filter(id => roundFor(book, id, grade, false) || roundFor(book, id, grade, true));
}

export function suggestion(book, grade) {
  const done = lights(book, grade);
  // Start with Olli's party, then vary the work and return to weak areas.
  const order = ['restaurant', ...roles.filter(id => id !== 'restaurant')];
  const fresh = order.find(id => !done.includes(id));
  if (fresh) return fresh;
  const count = id => roundFor(book, id, grade, false) + roundFor(book, id, grade, true);
  return order.filter(id => id !== book.rows[book.last]?.role).sort((a, b) => count(a) - count(b))[0];
}

export function stretchFor(book, role, grade, advanced = false) {
  const rows = Object.values(book.rows).filter(r => r.role === role && r.grade === grade);
  return rows.sort((a, b) => b.turn - a.turn)[0]?.lastSolo ?? advanced;
}

export function complete(book, mission) {
  const { role, grade, stretch: hard, domain, round } = mission;
  const d = book.draft, key = keyOf(role, grade, hard) + (round % 2 ? '2' : '');
  if (!d || d.role !== role || d.grade !== grade || d.hard !== hard || d.round !== round || roundFor(book, role, grade, hard) !== round
    || d.index !== mission.stages.length) return false;
  const prev = book.rows[key];
  book.rows[key] = { role, grade, hard, domain, done: (prev?.done || 0) + 1,
    turn: roundFor(book, role, grade, true) + roundFor(book, role, grade, false) + 1,
    lastSolo: !d.help, solo: (prev?.solo || 0) + Number(!d.help),
    support: phases.map((_, i) => (prev?.support[i] || 0) + Number(!!(d.help & (1 << i)))) };
  delete book.draft;
  book.last = key;
  return true;
}
