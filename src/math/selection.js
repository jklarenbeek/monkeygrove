// Skill selection and problem assembly — the adaptive core. Picks which skill to
// serve (focus / echo / prereq / mastered-review), targets a difficulty ~108 Elo
// under the effective rating (≈65% expected success), and hands off to the domain
// generators. nextProblem is the engine's main entry point.
import {
  SKILLS, LADDER, WORLDS, COLD_N, TARGET_OFFSET, MASTERY_RATING, DECAY_GRACE_DAYS,
} from './config.js';
import {
  isMastered, effectiveRating, lastPracticed, daysSincePractice, offsetForSuccess, scaffoldFor,
} from './rating.js';
import { freshProblem, readyForStretch } from './variety.js';
import { getPack } from '../curriculum/index.js';
import { eligibleObjectives } from '../curriculum/placement.js';
import { schoolOptions } from './school.js';
import { GEN } from './generators/index.js';

// ---------- kind capability ----------

import { FIELD } from './generators/field.js';

const NATURAL_KIND = {
  ...Object.fromEntries(Object.keys(FIELD).map(skill => [skill, 'fetch'])),
  frac_decimal: 'fetch', frac_addsub: 'fetch', signed_order: 'fetch',
  dec_compare: 'fetch', dec_addsub: 'fetch', dec_muldiv: 'fetch', frac_dec_pct: 'fetch',
  percent_of: 'fetch', percent_adv: 'fetch', scale: 'fetch',
  counting: 'fetch', number_bonds: 'fetch', big_numbers: 'fetch',
  add_20: 'fetch', sub_20: 'fetch', missing_addend: 'fetch', add_100: 'fetch', sub_100: 'fetch',
  tables_a: 'fetch', tables_b: 'fetch', tables_c: 'fetch', tables_mix: 'fetch', mult_2digit: 'fetch',
  div_facts: 'fetch', share: 'share', div_remainder: 'share', missing_factor: 'fetch',
  frac_magnitude: 'numberline', frac_compare: 'fetch', frac_equiv: 'fetch', frac_of_n: 'fetch',
};

const KINDS_SUPPORTED = {
  ...Object.fromEntries(Object.keys(FIELD).map(skill => [skill, ['fetch']])),
  frac_decimal: ['fetch'], frac_addsub: ['fetch'], signed_order: ['fetch'],
  dec_compare: ['fetch'], dec_addsub: ['fetch'], dec_muldiv: ['fetch'], frac_dec_pct: ['fetch'],
  percent_of: ['fetch'], percent_adv: ['fetch'], scale: ['fetch'],
  counting: ['fetch'], number_bonds: ['fetch'], big_numbers: ['fetch'],
  add_20: ['fetch'], sub_20: ['fetch'], missing_addend: ['fetch'], add_100: ['fetch'], sub_100: ['fetch'],
  tables_a: ['fetch', 'array'], tables_b: ['fetch', 'array'], tables_c: ['fetch', 'array'],
  // mult_2digit arrays (cols 12-99) can never fit the 10×8 soil patch — fetch
  // only, with the partial-products panel as its visual model
  tables_mix: ['fetch', 'array'], mult_2digit: ['fetch'],
  div_facts: ['fetch', 'share'], share: ['share', 'fetch'],
  div_remainder: ['share', 'fetch'], missing_factor: ['fetch', 'share'],
  frac_magnitude: ['numberline'], frac_compare: ['fetch'], frac_equiv: ['fetch'], frac_of_n: ['fetch'],
};

// Whether a skill can generate the given interaction kind. Mimi's Check uses
// this to probe only skills the DOM overlay can present (fetch): frac_magnitude
// is numberline-only — its 3D vine lives in the chambers, not in an overlay.
export function skillSupportsKind(skillId, kind) {
  return KINDS_SUPPORTED[skillId]?.includes(kind) ?? false;
}

// ---------- fact targeting (docs/06 §4.5, Memory Grove) ----------
// A specific times-table fact can be re-served on demand ('7x8' → 7 × 8): the
// Echo Doors use this to bring a wobbly *anchored* fact back around. We route it
// to the table skill that naturally owns the larger factor (so the Elo nudge
// lands on the right skill), and hand the exact factors to that generator.

const TABLE_FACT_SKILLS = new Set(['tables_a', 'tables_b', 'tables_c', 'tables_mix']);

export function parseFact(fact) {
  const m = /^(\d+)x(\d+)$/.exec(String(fact || ''));
  if (!m) return null;
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (a < 1 || a > 10 || b < 1 || b > 10) return null;
  return { a, b };
}

// The table skill that owns a fact: by its larger factor's band, so 7×8 → tables_c
// (the 7/8/9 table), 3×6 → tables_b, 2×5 → tables_a; anything else → tables_mix.
function factSkillFor(a, b) {
  const m = Math.max(a, b);
  if (m === 7 || m === 8 || m === 9) return 'tables_c';
  if (m === 3 || m === 4 || m === 6) return 'tables_b';
  if (m === 2 || m === 5 || m === 10) return 'tables_a';
  return 'tables_mix';
}

function chooseKind(skillId, s, forced, rng) {
  const supported = KINDS_SUPPORTED[skillId];
  if (forced) return supported.includes(forced) ? forced : NATURAL_KIND[skillId];
  const natural = NATURAL_KIND[skillId];
  const { world } = SKILLS[skillId];
  if (s.n >= COLD_N && natural === 'fetch') {
    if (world === 'garden' && supported.includes('array') && rng.chance(0.35)) return 'array';
    if (world === 'stump' && supported.includes('share') && rng.chance(0.35)) return 'share';
  }
  return natural;
}

// ---------- selection ----------

function allowedSetForWorld(allowedSkills, world) {
  if (!Array.isArray(allowedSkills) || !allowedSkills.length) return null;
  const set = new Set(allowedSkills.filter((id) => SKILLS[id]?.world === world));
  return set.size ? set : null;
}

function allowedWorlds(allowedSkills) {
  if (!Array.isArray(allowedSkills) || !allowedSkills.length) return null;
  const worlds = [...new Set(allowedSkills.map((id) => SKILLS[id]?.world).filter(Boolean))];
  return worlds.length ? worlds : null;
}

// The practice window holds two school years. These are the skills of the first of
// them: the child's own year or, after a check-up, the measured one.
function ownYear(goals, pack) {
  const year = goal => pack.stages.find(s => s.id === goal.stage)?.order;
  const first = Math.min(...goals.map(year));
  return goals.length ? new Set(goals.filter(o => year(o) === first).flatMap(o => o.gameSkills)) : null;
}

// Linear prereqs => the first unmastered skill in a world has its prereqs met.
// School systems teach in another order than the ladder: the own year goes first.
function focusSkill(math, world, allowedSkills = null, now = 0, own = null) {
  const allowed = allowedSetForWorld(allowedSkills, world);
  const ids = LADDER[world].filter((id) => !allowed || allowed.has(id));
  if (own) ids.sort((a, b) => own.has(b) - own.has(a));
  for (const id of ids) if (!isMastered(math.skills[id], effectiveRating(math, id, now))) return id;
  // Once all eligible skills are solid, rotate review away from the latest.
  return ids.sort((a, b) => lastPracticed(math, a) - lastPracticed(math, b))[0] ?? LADDER[world][0];
}

// Weakest stale skill: lowest *effective* (decay-adjusted) rating among practiced
// skills; ties (within a hair) go to the least recently practiced. Because the
// rating decays, a skill mastered long ago and left to fade sinks back to the
// bottom and becomes Echo-eligible again.
function echoSkill(math, allowedSkills = null, now = 0) {
  const allowed = Array.isArray(allowedSkills) && allowedSkills.length ? new Set(allowedSkills) : null;
  const practiced = Object.keys(SKILLS).filter((id) => math.skills[id].n > 0);
  const candidates = allowed ? practiced.filter((id) => allowed.has(id)) : practiced;
  if (!candidates.length) return null;
  const eff = {};
  for (const id of candidates) eff[id] = effectiveRating(math, id, now);
  candidates.sort((p, q) => {
    const dr = eff[p] - eff[q];
    if (Math.abs(dr) > 1) return dr;
    return lastPracticed(math, p) - lastPracticed(math, q);
  });
  return candidates[0];
}

function targetDifficulty(s, rng, baseRating = s.r) {
  let t = baseRating - TARGET_OFFSET;
  if (s.n < COLD_N) {
    t -= (COLD_N - s.n) * 25; // cold start: open gently
    let streak = 0;
    for (let i = s.hist.length - 1; i >= 0 && s.hist[i] === 1; i--) streak++;
    t += streak * 45; // ...but ramp fast on consecutive wins
  }
  return t + (rng.float() - 0.5) * 80;
}

function recentFractionMagnitude(math, limit = 2) {
  const out = [];
  for (let i = math.log.length - 1; i >= 0 && out.length < limit; i--) {
    const e = math.log[i];
    if (e.skill === 'frac_magnitude' && e.item && Number.isFinite(e.value)) out.push(e);
  }
  return out;
}

function fractionSpreadScore(problem, recent, s) {
  const key = `${problem.meta.n}/${problem.meta.d}`;
  let score = 0;
  if (recent[0]?.item === key) score += 12;
  else if (recent.some((e) => e.item === key)) score += 7;
  if (recent.some((e) => Math.abs(e.value - problem.answer) < 1e-9)) score += 6;
  // After the very first half, prefer the neighboring quarter landmarks when
  // possible so one chamber does not ask for the exact middle over and over.
  if (s.n > 0 && s.n < 4 && problem.meta.d === 2) score += 3;
  return score;
}

function spreadFractionMagnitude(initial, math, draw, s) {
  const recent = recentFractionMagnitude(math);
  if (!recent.length) return initial;
  let best = initial;
  let bestScore = fractionSpreadScore(best, recent, s);
  for (let i = 0; i < 12 && bestScore > 0; i++) {
    const candidate = draw();
    const score = fractionSpreadScore(candidate, recent, s);
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

// Visiting skills have their own ratings but no separate island gate.
// Host one in every three ordinary questions, rotating the least recently
// attempted eligible skill. Never interrupt a built sharing/number-line board,
// an unplaced explorer, a placement probe, an echo, a duel or a targeted fact.
// They come from the child's own year only: nothing here says that the child is
// ready for the next one.
function visitingSkill(math, opts, own) {
  const allowed = opts.allowedSkills;
  if (!opts.world || !allowed?.length || allowed.length >= Object.keys(SKILLS).length
    || (opts.kind && opts.kind !== 'fetch')) return null;
  const pool = allowed.filter(id => SKILLS[id]?.world === 'business' && (!own || own.has(id)));
  if (!pool.length) return null;
  const recent = math.log.filter(row => row.exercise != null && allowed.includes(row.skill));
  if (recent.length < 2 || recent.slice(-2).some(row => SKILLS[row.skill].world === 'business')) return null;
  // Three questions share a board. If every third draw opens a room, a
  // visiting fetch can otherwise occupy every chance to build a number line.
  if (!opts.kind && opts.world === 'vines' && allowed.includes('frac_magnitude')
    && !recent.slice(-6).some(row => row.skill === 'frac_magnitude')) return null;
  const last = id => recent.findLastIndex(row => row.skill === id);
  return pool.sort((a, b) => last(a) - last(b))[0];
}

// opts: { world?, kind?, echo?, rng?, skill?, now? } — skill is an extension used
// by tests and duels to force a specific skill; the core game never passes it.
// now (the caller's clock) drives the lazy forgetting decay; omit it (free-play
// without a clock, duels) and selection/difficulty fall back to stored ratings.
export function nextProblem(math, opts = {}) {
  const rng = opts.rng;
  if (!rng) throw new Error('nextProblem requires opts.rng — the engine sources no entropy of its own.');
  const now = opts.now ?? 0;
  const curriculum = opts.curriculum;
  const pack = getPack(curriculum?.packId);
  const goals = curriculum && !opts.probe ? eligibleObjectives(curriculum) : [];
  if (goals.length && !opts.allowedSkills) {
    const pool = [...new Set(goals.flatMap(o => o.gameSkills))];
    // An existing number line / plot / set of baskets can only host its
    // own interaction. Never send incompatible maths to a constructed board.
    const compatible = opts.kind && pool.filter(id => skillSupportsKind(id, opts.kind));
    opts = { ...opts, allowedSkills: compatible?.length ? compatible : pool };
  }
  // A targeted fact (docs/06 §4.5) overrides skill selection but never a hard
  // opts.skill (tests/duels): route the fact to the table skill that owns it and
  // hand the exact factors to that generator below.
  let targetFact = opts.skill ? null : parseFact(opts.targetFact);
  if (targetFact && curriculum?.strictness === 'strict' && opts.allowedSkills?.length
    && !opts.allowedSkills.includes(factSkillFor(targetFact.a, targetFact.b))) targetFact = null;
  let skillId;
  const own = ownYear(goals, pack);
  const visit = !opts.skill && !opts.echo && !targetFact && !opts.probe && visitingSkill(math, opts, own);
  if (opts.skill && SKILLS[opts.skill]) {
    skillId = opts.skill;
  } else if (targetFact) {
    skillId = factSkillFor(targetFact.a, targetFact.b);
  } else if (visit) {
    skillId = visit;
  } else if (opts.echo) {
    const worlds = allowedWorlds(opts.allowedSkills);
    skillId = echoSkill(math, opts.allowedSkills, now) ?? focusSkill(math,
      worlds ? rng.pick(worlds) : opts.world ?? rng.pick(WORLDS), opts.allowedSkills, now, own);
  } else {
    const wantedWorld = opts.world && WORLDS.includes(opts.world) ? opts.world : rng.pick(WORLDS);
    const allowedInWantedWorld = allowedSetForWorld(opts.allowedSkills, wantedWorld);
    const constrainedWorlds = allowedWorlds(opts.allowedSkills);
    const world = allowedInWantedWorld || !constrainedWorlds
      ? wantedWorld
      : rng.pick(constrainedWorlds);
    const focus = focusSkill(math, world, opts.allowedSkills, now, own);
    const allowed = allowedSetForWorld(opts.allowedSkills, world);
    const roll = rng.float();
    if (roll < 0.7) {
      skillId = focus;
    } else if (roll < 0.9) {
      const prev = LADDER[world][SKILLS[focus].order - 1] ?? focus;
      skillId = (!allowed || allowed.has(prev)) && (!own?.has(focus) || own.has(prev)) ? prev : focus;
    } else {
      const mastered = Object.keys(SKILLS).filter((id) => id !== focus
        && isMastered(math.skills[id], effectiveRating(math, id, now))
        && (!allowed || allowed.has(id)));
      skillId = mastered.length ? rng.pick(mastered) : focus;
    }
  }
  const s = math.skills[skillId];
  // Serve the rusty learner gentler problems: scaffold and difficulty track the
  // *effective* rating, so a returning child eases back in instead of being met
  // at the wall they last touched two months ago.
  const effR = effectiveRating(math, skillId, now);
  // Confirm probes (opts.probe — Mimi's Check, docs/05 §3.3): difficulty anchors to
  // the SKILL's mastery bar, not the child's current rating, so the item asks "is
  // this step solid?" at the confirm target (~87% for a master) instead of adapting
  // to ability. probe.scaffold overrides for the ERWD drop-a-representation retry.
  const probe = opts.probe || null;
  const probeTarget = probe
    ? (probe.upper ? 950 : MASTERY_RATING - offsetForSuccess(probe.targetSuccess ?? 0.87))
    : 0;
  const scaffold = probe
    ? (probe.scaffold ?? scaffoldFor(probeTarget))
    : scaffoldFor(effR);
  const kind = chooseKind(skillId, s, opts.kind, rng);
  let target = probe
    ? probeTarget + (rng.float() - 0.5) * 40
    : targetDifficulty(s, rng, effR);
  // Three different recent, unassisted solves earn a harder example within
  // the same eligible skill. Leave the Elo update and mastery gates untouched.
  if (!probe && !opts.skill && !opts.echo && !targetFact && readyForStretch(math.log, skillId)
    && daysSincePractice(math, skillId, now) <= DECAY_GRACE_DAYS) {
    target = Math.max(target, effR);
  }
  const stage = goals.find(o => o.gameSkills.includes(skillId))?.stage;
  const order = probe?.order ?? pack.stages.find(s => s.id === stage)?.order;
  const draw = () => {
    const rules = targetFact && TABLE_FACT_SKILLS.has(skillId)
      ? { fact: [targetFact.a, targetFact.b] }
      : order ? schoolOptions(pack, order, skillId, rng, probe) : null;
    // 12 × 12 exceeds both the planting plot and the sharing mat.
    if (rules?.extended && (kind === 'array' || kind === 'share') && opts.kind) {
      return GEN[skillId](target, rng, kind, scaffold);
    }
    return GEN[skillId](target, rng, rules?.extended ? 'fetch' : kind, scaffold, rules);
  };
  let inner = draw();
  if (skillId === 'frac_magnitude') {
    inner = spreadFractionMagnitude(inner, math, draw, s);
  } else if (!probe && !targetFact) {
    inner = freshProblem(math.log, inner, draw);
  }
  const id = `${skillId}-${Math.floor(rng.float() * 0xffffffff).toString(36)}${Math.floor(rng.float() * 0xffffffff).toString(36)}`;
  return {
    id,
    skillId,
    world: SKILLS[skillId].world === 'business' && !opts.skill
      ? (WORLDS.includes(opts.world) ? opts.world : 'tide') : SKILLS[skillId].world,
    kind: inner.kind,
    equation: inner.equation,
    prompt: inner.prompt,
    answer: inner.answer,
    accept: inner.accept ?? null,
    choices: inner.choices ?? null,
    model: inner.model,
    scaffold,
    difficulty: inner.difficulty,
    explain: inner.explain,
    meta: inner.meta,
  };
}
