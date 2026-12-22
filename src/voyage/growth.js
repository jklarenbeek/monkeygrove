import { day, evidence } from '../history.js';
import { eligibleSkillIds } from '../curriculum/placement.js';
import { effectiveRating, isMastered } from '../math/rating.js';
import { ids } from '../language/state.js';
import { independentlyMastered } from '../math/results.js';

// Group by Monday or calendar month. Construct each boundary separately
// so daylight saving time and the length of February do not shift dates.
export function periods(state, now, monthly, verified = false) {
  const confirmed = verified ? new Map(evidence(state.verified).map(([k, , n]) => [k, n])) : null;
  const data = evidence(state);
  const date = new Date(now);
  const start = i => new Date(date.getFullYear(), date.getMonth() + (monthly ? i : 0),
    monthly ? 1 : date.getDate() - (date.getDay() + 6) % 7 + i * 7);
  return Array.from({ length: 6 }, (_, index) => {
    const from = start(index - 5), to = start(index - 4);
    let count = 0, solo = 0;
    for (const [k, n, s] of data) {
      if (k < day(from) || k >= day(to) || k > day(date)) continue;
      count += n;
      solo += confirmed ? Math.min(n, confirmed.get(k) || 0) : s;
    }
    return { from, count, solo };
  });
}

export function goals(p, course, now) {
  const language = course.state(p.language);
  const rows = (state, keys, verbal) => keys.map(id => {
    const s = state.skills[id];
    const rating = effectiveRating(state, id, now);
    const size = s.hist.length;
    const correct = s.hist.filter(Boolean).length;
    const kind = !s.n ? 'empty' : (verbal ? isMastered(s, rating) : independentlyMastered(s, rating)) ? 'mastered'
      : size >= 3 && correct / size < .7 ? 'repeat' : 'learning';
    return { id, kind, rating, verbal, n: s.n };
  });
  const math = rows(p.math, eligibleSkillIds(p.curriculum), false);
  return [...math, ...rows(language, ids, true)];
}

export function focus(list) {
  const order = ['repeat', 'learning', 'empty'];
  return list.filter(r => order.includes(r.kind)).sort((a, b) =>
    order.indexOf(a.kind) - order.indexOf(b.kind) || a.rating - b.rating || a.n - b.n)[0];
}
