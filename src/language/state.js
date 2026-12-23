// Only small numeric bookmarks and practice evidence live on a v3 profile.
// No answers, prompts, arbitrary strings, derived paths or free writing.
import { readDays } from '../history.js';
import { NL, NZ, GB, MA, curricula } from './curricula.js';
import { START_RATING, LOG_MAX, HIST_MAX } from '../math/config.js';

export const ids = ['spell', 'verb', 'marks', 'class', 'syntax', 'meaning', 'read', 'source', 'order', 'edit'];
const number = (n, limit, other = 0) => Number.isInteger(n) && n >= 0 && n <= limit ? n : other;

function bookmark(b, grade) {
  return {
    at: number(b?.at, 7), level: grade(b?.level), seed: number(b?.seed, 0xffffffff),
    help: b?.help === true, misses: number(b?.misses, 3), solved: b?.solved === true,
    scaffold: number(b?.scaffold, 2, 1),
  };
}

export function readLanguage(value, region = curricula.find(c => c.id === value?.course) || NL) {
  const grade = n => region.years.includes(n) ? n : 0;
  // Version 1 predates multiple courses. Untagged work always belongs to Dutch.
  const raw = value?.v === 1 && (value.course ?? NL.id) === region.id ? value : {};
  const skills = {};
  for (const id of ids) {
    const s = raw.skills?.[id];
    const n = number(s?.n, 999999);
    const hist = Array.isArray(s?.hist) && n ? s.hist.slice(-Math.min(HIST_MAX, n)).map(k => Number(k === 1)) : [];
    skills[id] = { n, hist, solo: number(s?.solo, n),
      r: n && Number.isFinite(s.r) && s.r >= 250 && s.r <= 1250 ? s.r : START_RATING };
  }
  const log = [];
  if (Array.isArray(raw.log)) for (const a of raw.log.slice(-LOG_MAX)) {
    if (ids.includes(a?.skill) && grade(a.grade)) {
      log.push({ skill: a.skill, t: number(a.t, Number.MAX_SAFE_INTEGER),
        id: number(a.id, 9999), grade: a.grade, solo: a.solo === true });
    }
  }
  const books = [0, 1, 2].map(i => {
    const b = raw.books?.[i];
    const seen = number(b?.seen, 7), last = number(b?.last, 3);
    const d = bookmark(b, grade);
    if (!d.level || !d.seed) return { ...bookmark(null, grade), last: 0, seen: 0 };
    if (!last || !(seen & (1 << (last - 1)))) return { ...d, at: d.at === 7 ? 0 : d.at, last: 0, seen: 0 };
    if (b.reread === true && d.at >= 4 && d.at <= 6) d.reread = true;
    return { ...d, last, seen };
  });
  const a = raw.practice;
  const practice = a && number(a.id, 999, -1) >= 0 && grade(a.level)
    ? { ...bookmark(a, grade), id: a.id, focus: a.focus === true } : null;
  const days = readDays(raw.days);
  return { v: 1, course: region.id, grade: grade(raw.grade), skills, books, log, practice, ...(days.length ? { days } : {}) };
}

export const createLanguageState = region => readLanguage(null, region);

export function readLibrary(value) {
  const courses = {};
  for (const region of curricula) {
    const data = value?.v === 2 ? value.courses?.[region.id] : region === NL ? value : null;
    if (data?.v === 1 && (data.course ?? NL.id) === region.id) courses[region.id] = readLanguage(data, region);
  }
  // Recover old gifts and discard a shared choice that was never earned.
  const gifts = [0, 1, 2].map(i => {
    const latest = Object.values(courses).map(c => c.books[i].last).filter(Boolean);
    const chosen = value?.v === 2 ? value.gifts?.[i] : 0;
    return latest.includes(chosen) ? chosen : latest[0] || 0;
  });
  const library = { v: 2, courses, gifts };
  const id = value?.english;
  if ([GB.id, NZ.id, MA.id].includes(id) && courses[id]) library.english = id;
  return library;
}
