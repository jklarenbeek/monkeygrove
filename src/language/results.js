import { countDay } from '../history.js';
import { LOG_MAX, HIST_MAX } from '../math/config.js';
import { clamp, effectiveRating, expectedFor, isMastered, acc } from '../math/rating.js';
import { ids } from './state.js';

// Only first-try, independent answers count toward mastery. A corrected
// item still earns partial credit and can lead to easier practice.
export function recordResult(state, q, { correct, usedHint = false }, { now = 0 } = {}) {
  if (q.course !== state.course) throw new RangeError('Result belongs to another course');
  const skill = state.skills[q.skillId];
  const r = effectiveRating(state, q.skillId, now);
  const solo = !!correct && !usedHint;
  const score = solo ? 1 : correct ? .15 : 0;
  skill.r = clamp(r + (skill.n < 20 ? 40 : 24) * (score - expectedFor(r, q.difficulty)), 250, 1250);
  skill.n = Math.min(999999, skill.n + 1);
  if (solo) skill.solo = Math.min(skill.n, skill.solo + 1);
  skill.hist.push(Number(solo));
  if (skill.hist.length > HIST_MAX) skill.hist.shift();
  countDay(state, now, solo);
  state.log.push({ t: now, skill: q.skillId, id: q.id, grade: q.grade, solo });
  if (state.log.length > LOG_MAX) state.log.shift();
  return { solo, rating: skill.r };
}

export function masteryReport(state, { now = 0 } = {}) {
  return Object.fromEntries(ids.map(id => {
    const s = state.skills[id], r = effectiveRating(state, id, now);
    return [id, { n: s.n, solo: s.solo, rating: r, acc10: acc(s.hist), mastered: isMastered(s, r) }];
  }));
}
