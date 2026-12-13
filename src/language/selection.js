import { effectiveRating, acc, offsetForSuccess, scaffoldFor } from '../math/rating.js';
import { ids } from './state.js';

function priority(state, key, now) {
  const skill = state.skills[key];
  const recent = state.log.slice(-3).filter(a => a.skill === key).length;
  return (skill.n ? 2 - acc(skill.hist) : 2.4) * 600 / effectiveRating(state, key, now) / (1 + recent * 3);
}

export function selectProblem(region, items, state, { grade = region.years[0], skill, rng, now = 0 } = {}) {
  const tier = region.years.indexOf(grade);
  if (!rng || tier < 0 || state.course !== region.id) throw new RangeError('Invalid course, year or random stream');
  if (items.some(q => q.course && q.course !== region.id)) throw new RangeError('Mixed courses');
  const keys = ids.filter(k => (!skill || k === skill) && items.some(p => p.skillId === k));
  if (!keys.length) throw new RangeError('No matching items');
  const weights = keys.map(k => priority(state, k, now));
  let draw = rng.float() * weights.reduce((n, w) => n + w, 0);
  const key = keys.find((_, i) => (draw -= weights[i]) < 0) || keys.at(-1);
  const rating = effectiveRating(state, key, now);
  const target = rating - offsetForSuccess(.65) + tier * 105;
  const recent = state.log.filter(a => a.skill === key).slice(-8).reverse();
  function cost(p) {
    const i = recent.findIndex(a => a.id === p.id);
    return Math.abs(p.difficulty - target) + (i < 0 ? 0 : i === 0 ? 400 : 12 * (8 - i));
  }
  const pool = rng.shuffle(items.filter(p => p.skillId === key));
  // Sample nearby cards too. A new child should meet different verbs
  // even when several questions are almost equally challenging.
  const best = Math.min(...pool.map(cost));
  const q = pool.find(p => cost(p) <= best + 28);
  return { ...q, course: region.id, scaffold: scaffoldFor(rating), grade };
}
