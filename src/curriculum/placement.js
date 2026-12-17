import { getPack, listObjectives } from './index.js';
import { SKILLS } from '../math/config.js';
import { LADDER_STEPS } from './ladder.js';

const DEFAULT_PACK = 'NL_PO';

// Two success targets (docs/04 §2): deliberately-effortful active practice at the
// frontier (~65%), and affirming confirmation for placement / compaction / spaced
// review (~85-90%). A confirmation that fails a third of the time reads as punishment.
export const PRACTICE_TARGET = 0.65;
export const CONFIRM_TARGET = 0.87;

const BAND_SIZE = 8;

function parseAge(age) {
  if (age == null) return null;
  if (typeof age === 'string' && age.trim() === '') return null;
  const n = Number(age);
  return Number.isFinite(n) ? n : null;
}

function parseYmd(value) {
  if (!value) return null;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return {
      y: value.getFullYear(),
      m: value.getMonth() + 1,
      d: value.getDate(),
    };
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return { y, m, d };
}

function ymdString(value) {
  const parsed = parseYmd(value);
  if (!parsed) return null;
  return `${String(parsed.y).padStart(4, '0')}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
}

function todayString() {
  return ymdString(new Date());
}

export function ageOnDate(birthDate, onDate = todayString()) {
  const birth = parseYmd(birthDate);
  const today = parseYmd(onDate);
  if (!birth || !today) return null;
  let age = today.y - birth.y;
  if (today.m < birth.m || (today.m === birth.m && today.d < birth.d)) age -= 1;
  return age >= 0 ? age : null;
}

function elapsedYearsSince(startDate, onDate = todayString()) {
  const start = parseYmd(startDate);
  const today = parseYmd(onDate);
  if (!start || !today) return 0;
  let years = today.y - start.y;
  if (today.m < start.m || (today.m === start.m && today.d < start.d)) years -= 1;
  return Math.max(0, years);
}

export function estimateStageFromAge(packId = DEFAULT_PACK, age = null) {
  const pack = getPack(packId);
  const n = parseAge(age);
  if (n == null) return null;
  const match = pack.stages.find((s) => n >= s.minAge && n < s.maxAge);
  if (match) return match.id;
  if (n < pack.stages[0].minAge) return pack.stages[0].id;
  return pack.stages[pack.stages.length - 1].id;
}

export function currentCurriculumAge(curriculum = {}, onDate = todayString()) {
  if (curriculum.birthDate) return ageOnDate(curriculum.birthDate, onDate);
  const ageAtStart = parseAge(curriculum.ageAtStart);
  if (ageAtStart == null) return null;
  if (!curriculum.ageCapturedOn) return ageAtStart;
  return ageAtStart + elapsedYearsSince(curriculum.ageCapturedOn, onDate);
}

export function createCurriculumState({
  packId = DEFAULT_PACK,
  age = null,
  birthDate = null,
  today = null,
} = {}) {
  const pack = getPack(packId);
  const resolvedPackId = pack.id || DEFAULT_PACK;
  const normalizedToday = today ? ymdString(today) : null;
  const normalizedBirthDate = ymdString(birthDate);
  const ageAtStart = normalizedBirthDate
    ? ageOnDate(normalizedBirthDate, normalizedToday || todayString())
    : parseAge(age);
  const shouldCaptureAge = normalizedBirthDate || (ageAtStart != null && normalizedToday);
  const ageCapturedOn = shouldCaptureAge
    ? (normalizedToday || todayString())
    : null;
  const estimatedStage = estimateStageFromAge(resolvedPackId, ageAtStart);
  return {
    packId: resolvedPackId,
    ageAtStart,
    birthDate: normalizedBirthDate,
    ageCapturedOn,
    estimatedStage,
    confirmedStage: estimatedStage,
    stageSource: 'auto',
    lastPromotionCheck: null,
    lastPromotion: null,
    placementBand: 'unknown',
    strictness: 'soft',
    warmup: { completed: false, results: [], skillIds: [] },
    // Mimi's Check (docs/05): the child-said school group (a better exposure
    // prior than age — ~1 in 4 Dutch children is not in the groep their birth
    // date predicts), and the last completed adaptive placement probe.
    groep: null,
    groepCapturedOn: null,
    groepSource: null,
    checkup: emptyCheckup(),
    checkupDraft: null,
  };
}

function emptyCheckup() {
  return {
    completed: false, on: null, mode: null,
    frontier: null, allClear: false, targetBand: null, ceilingBand: null,
    bands: {}, notFluent: [], supported: [], misconceptions: [],
    itemsAsked: 0, flags: {},
  };
}

// Probe positions name different skills in different systems. Archive just the
// placement, never a copy of the player's ratings or another nested archive.
export function retargetCurriculumPack(curriculum = {}, packId = DEFAULT_PACK, on = todayString()) {
  const pack = getPack(packId);
  if (pack.id === curriculum.packId) return curriculum;
  const previous = getPack(curriculum.packId);
  const fields = ['groep', 'groepCapturedOn', 'groepSource', 'confirmedStage', 'stageSource',
    'placementBand', 'warmup', 'checkup', 'checkupDraft'];
  const snapshot = Object.fromEntries(fields.map(k => [k, curriculum[k]]));
  const placements = { ...curriculum.placements, [previous.id]: snapshot };
  const saved = placements[pack.id];
  delete placements[pack.id];
  const base = createCurriculumState({
    packId: pack.id, age: currentCurriculumAge(curriculum, on), birthDate: curriculum.birthDate, today: on,
  });
  // Map a stated school year by the starting age of the old class. This
  // matters for NZ, where the game's first slot is Year 1 at age five.
  const old = previous.stages.find(s => s.order === curriculum.groep);
  const mapped = old && estimateStageFromAge(pack.id, old.minAge);
  const next = {
    ...curriculum, ...base, placements,
    strictness: curriculum.strictness || base.strictness,
    ageAtStart: curriculum.ageAtStart ?? base.ageAtStart,
    ageCapturedOn: curriculum.ageCapturedOn ?? base.ageCapturedOn,
    groep: stageOrder(pack, mapped),
    groepCapturedOn: curriculum.groepCapturedOn ?? null,
    groepSource: curriculum.groepSource ?? null,
    ...saved,
  };
  if (next.stageSource !== 'parent') next.confirmedStage = base.estimatedStage;
  return next;
}

function resetProbe(curriculum) {
  return { ...curriculum, placementBand: 'unknown', checkup: emptyCheckup(), checkupDraft: null,
    warmup: { completed: false, results: [], skillIds: [] } };
}

function validStageId(pack, stageId) {
  return pack.stages.some((stage) => stage.id === stageId);
}

export function refreshCurriculumForDate(curriculum = {}, onDate = todayString()) {
  const pack = getPack(curriculum.packId || DEFAULT_PACK);
  const checkedOn = ymdString(onDate) || todayString();
  const currentAge = currentCurriculumAge(curriculum, checkedOn);
  const suggestedStage = estimateStageFromAge(pack.id, currentAge);
  const previousEstimated = validStageId(pack, curriculum.estimatedStage)
    ? curriculum.estimatedStage
    : null;
  const previousOrder = stageOrder(pack, previousEstimated);
  const suggestedOrder = stageOrder(pack, suggestedStage);
  const advanced = suggestedOrder != null && (previousOrder == null || suggestedOrder > previousOrder);
  const estimatedStage = advanced ? suggestedStage : (previousEstimated || suggestedStage);
  const inferredParentOverride = curriculum.confirmedStage
    && curriculum.estimatedStage
    && curriculum.confirmedStage !== curriculum.estimatedStage;
  const stageSource = curriculum.stageSource || (inferredParentOverride ? 'parent' : 'auto');
  const confirmedValid = validStageId(pack, curriculum.confirmedStage);
  const confirmedStage = stageSource === 'parent' && confirmedValid
    ? curriculum.confirmedStage
    : estimatedStage;
  const promotion = stageSource === 'auto' && advanced && previousEstimated
    ? { fromStage: previousEstimated, toStage: estimatedStage, on: checkedOn }
    : null;

  return {
    ...curriculum,
    packId: pack.id,
    birthDate: ymdString(curriculum.birthDate),
    estimatedStage,
    confirmedStage,
    stageSource: stageSource === 'parent' && confirmedValid ? 'parent' : 'auto',
    lastPromotionCheck: checkedOn,
    lastPromotion: promotion || curriculum.lastPromotion || null,
    warmup: promotion
      ? { completed: false, results: [], skillIds: [] }
      : (curriculum.warmup || { completed: false, results: [], skillIds: [] }),
  };
}

// ---------- Mimi's Check: groep prior, target bands, result (docs/05) ----------

// The child-said school group. Groep measures curriculum *exposure* directly;
// age only predicts it — and mispredicts it for the zittenblijvers and
// herfstkinderen this game cares most about (docs/05 §2.3).
export function setCurriculumGroep(curriculum = {}, groep, { on = todayString() } = {}) {
  const pack = getPack(curriculum.packId || DEFAULT_PACK);
  const n = Number(groep);
  const valid = Number.isInteger(n) && n >= 1 && n <= pack.stages.length;
  return {
    ...((curriculum.groep ?? null) !== (valid ? n : null) && curriculum.stageSource !== 'parent'
      ? resetProbe(curriculum) : curriculum),
    groep: valid ? n : null,
    groepCapturedOn: valid ? (ymdString(on) || todayString()) : null,
    groepSource: valid ? 'child' : null,
  };
}

function groepOrder(pack, groep) {
  return pack.stages.some((s) => s.order === groep) ? groep : null;
}

// A parent-dashboard edit (birthday / pack / stage / strictness) applied as one
// pure patch. Retargeting the pack remaps the stage; a birthday change re-runs
// the date refresh; confirming a stage that matches the estimate stays 'auto'
// so the automatic floor keeps promoting, while a real override is 'parent'
// and stays in control until the parent changes it again.
export function applyParentPatch(curriculum = {}, patch = {}, { on = todayString() } = {}) {
  const { birthDate, packId, ...rest } = patch;
  let base = packId && packId !== curriculum?.packId
    ? retargetCurriculumPack(curriculum, packId, on)
    : curriculum;
  if (birthDate !== undefined) {
    base = refreshCurriculumForDate({ ...base, birthDate: birthDate || null }, on);
  }
  if (patch.confirmedStage !== undefined) {
    if (!validStageId(getPack(base.packId), patch.confirmedStage)) return base;
    if (patch.confirmedStage !== schoolStage(base)) base = resetProbe(base);
    const auto = base.groep ? 'grade_' + base.groep : base.estimatedStage;
    rest.stageSource = patch.confirmedStage === auto ? 'auto' : 'parent';
    if (rest.stageSource === 'auto') rest.confirmedStage = base.estimatedStage;
  }
  return { ...base, ...rest };
}

// Where a check should aim: parent override > child-said groep > age estimate.
// Bands are ladder bands (grade − 1, clamped to the probeable 1..7 — band 0 is
// observational). `kleuter` marks the never-probe rule (docs/05 §2.5): groep 1-2,
// or age ≤ 5 with no groep, plays instead of testing.
export function checkupTarget(curriculum = {}) {
  const pack = getPack(curriculum.packId || DEFAULT_PACK);
  const parentStage = curriculum.stageSource === 'parent' ? curriculum.confirmedStage : null;
  const groep = groepOrder(pack, curriculum.groep);
  const stageOrderOf = parentStage ? stageOrder(pack, parentStage)
    : groep ?? stageOrder(pack, curriculum.confirmedStage || curriculum.estimatedStage);
  const age = currentCurriculumAge(curriculum);
  const ageOrder = stageOrder(pack, estimateStageFromAge(pack.id, age));
  // No prior at all (unsure trail, no groep, no age): start mid-primary and let
  // the staircase walk both ways — better than defaulting to either end.
  const order = stageOrderOf ?? ageOrder ?? 4;
  return {
    ...(pack.locale ? { packId: pack.id } : {}),
    targetBand: Math.max(1, Math.min(7, order - 1)),
    ageBand: ageOrder != null ? ageOrder - 1 : null,
    kleuter: parentStage ? order <= 2 : (groep != null && groep <= 2) || (groep == null && age != null && age <= 5),
  };
}

// Store a finished check. mode 'probe' carries a measured frontier; 'kleuter'
// and 'skipped' just mark the check handled so onboarding never re-forces it
// (Mimi's offers remain the recalibration path). Marks the legacy warmup
// complete too, so pre-checkup saves and the old flow agree.
export function applyCheckupResult(curriculum = {}, result = null, { on = todayString(), mode = 'probe' } = {}) {
  const day = ymdString(on) || todayString();
  const legacyWarmup = {
    ...(curriculum.warmup || {}),
    completed: true,
    results: curriculum.warmup?.results || [],
    skillIds: curriculum.warmup?.skillIds || [],
  };
  if (mode !== 'probe' || !result) {
    return {
      ...curriculum,
      checkupDraft: null,
      checkup: { ...emptyCheckup(), completed: true, on: day, mode: mode === 'probe' ? 'skipped' : mode },
      warmup: legacyWarmup,
    };
  }
  const frontierBand = result.frontier == null ? null : result.frontier >> 3;
  const placementBand = frontierBand == null || frontierBand > result.targetBand ? 'ahead'
    : frontierBand === result.targetBand ? 'on_track' : 'below';
  return {
    ...curriculum,
    placementBand,
    checkupDraft: null,
    checkup: {
      completed: true,
      on: day,
      mode,
      frontier: result.frontier ?? null,
      allClear: !!result.allClear,
      targetBand: result.targetBand ?? null,
      ceilingBand: result.ceilingBand ?? null,
      bands: result.bands || {},
      notFluent: result.notFluent || [],
      supported: result.supported || [],
      misconceptions: result.misconceptions || [],
      itemsAsked: result.itemsAsked ?? 0,
      flags: result.flags || {},
    },
    warmup: legacyWarmup,
  };
}

// The Dutch-native readout (docs/05 §2.3): the frontier translated to a
// functioneringsniveau — M = midden, E = eind of the frontier's grade,
// independent of the enrolled groep. Solid to the ceiling reads as E{grade}+.
export function functioneringsniveau(curriculum = null) {
  const ck = curriculum?.checkup;
  if (!ck?.completed || ck.mode !== 'probe') return null;
  if (ck.frontier == null) {
    const grade = (ck.ceilingBand ?? 7) + 1;
    // A short legacy check cannot support a top-end estimate.
    if (grade === 8 && (!ck.allClear || ck.itemsAsked < 13)) return null;
    return { label: `E${grade}+`, grade, top: true };
  }
  const grade = (ck.frontier >> 3) + 1;
  const half = (ck.frontier & 7) < 4 ? 'M' : 'E';
  return { label: `${half}${grade}`, grade, top: false };
}

export function scoreWarmup(results = []) {
  const answered = results.filter((r) => typeof r.correct === 'boolean');
  const correct = answered.filter((r) => r.correct).length;
  const rate = answered.length ? correct / answered.length : 0;
  const band = rate >= 0.85 ? 'ahead' : rate < 0.5 ? 'below' : 'on_track';
  return { band, correct, total: answered.length, rate };
}

function stageOrder(pack, stageId) {
  return pack.stages.find((s) => s.id === stageId)?.order ?? null;
}

function resolveLowerBoundOrder(pack, curriculum) {
  const estimated = stageOrder(pack, curriculum.estimatedStage);
  const confirmed = stageOrder(pack, curriculum.confirmedStage);
  const parentOverride = curriculum.stageSource === 'parent'
    || curriculum.confirmedStage !== curriculum.estimatedStage;
  if (confirmed != null && (estimated == null || parentOverride)) {
    return confirmed;
  }
  // The child-said groep beats the age estimate (docs/05 §3.2): a zittenblijver
  // who picked groep 4 gets a groep-4 floor, not the age-derived one.
  return groepOrder(pack, curriculum.groep) ?? estimated ?? confirmed;
}

// Shared school stage for shops, music, expeditions and the parent selector.
// Choosing a school group never requires disclosing a date of birth.
export function schoolStage(curriculum = {}) {
  const pack = getPack(curriculum?.packId || DEFAULT_PACK);
  const order = resolveLowerBoundOrder(pack, curriculum || {});
  return pack.stages.find(s => s.order === order)?.id || null;
}

// The school year as a number, for the level of a text or an explanation.
export const schoolYear = curriculum =>
  curriculum?.groep || Number(schoolStage(curriculum)?.split('_').at(-1)) || 6;

export function curriculumStage(curriculum) {
  return schoolStage(curriculum) || 'grade_4';
}

function objectivesForWindow(pack, allowed) {
  return listObjectives(pack.id, { status: 'playable' }).flatMap(o => {
    const stage = (o.practice || [o.stage]).find(id => allowed.has(stageOrder(pack, id)));
    if (!stage) return [];
    return stage === o.stage ? o : { ...o, stage };
  });
}

export function eligibleObjectives(curriculum = null) {
  if (!curriculum?.packId) return [];
  const pack = getPack(curriculum.packId);

  // A measured placement (docs/05 §3.7) beats the stage heuristics: the practice
  // window hugs the frontier — it may sit BELOW the age/groep floor (that is the
  // point for the struggling tail; story access never shrinks, only practice
  // moves) — and the ceiling stays hard at groep + 2 stages.
  const ck = curriculum.checkup;
  if (ck?.completed && ck.mode === 'probe') {
    const ceil = Math.min(pack.stages.length, (ck.ceilingBand ?? 7) + 1);
    const frontierStage = ck.frontier == null
      ? ceil
      : Math.max(1, Math.min(ceil, (ck.frontier >> 3) + 1));
    const loStage = ck.frontier == null ? Math.max(1, ceil - 1) : frontierStage;
    const hiStage = ck.frontier == null ? ceil : Math.min(ceil, frontierStage + 1);
    const allowed = new Set(curriculum.strictness === 'strict'
      ? [frontierStage]
      : Array.from({ length: hiStage - loStage + 1 }, (_, i) => loStage + i));
    return objectivesForWindow(pack, allowed);
  }

  const lowerBound = resolveLowerBoundOrder(pack, curriculum);
  if (!lowerBound) return listObjectives(pack.id, { status: 'playable' });

  const bandShift = curriculum.placementBand === 'ahead' ? 1
    : curriculum.placementBand === 'below' ? -1 : 0;
  const center = Math.min(pack.stages.length, Math.max(lowerBound, lowerBound + bandShift));
  const stageWindow = curriculum.strictness === 'strict'
    ? [center]
    : Array.from({ length: (center + 1) - lowerBound + 1 }, (_, i) => lowerBound + i);
  const allowed = new Set(stageWindow.filter((n) => n >= 1 && n <= pack.stages.length));

  return objectivesForWindow(pack, allowed);
}

export function eligibleSkillIds(curriculum = null) {
  return [...new Set(eligibleObjectives(curriculum).flatMap((o) => o.gameSkills || []))];
}

// ---------- placement + compaction over the 64-step ladder (docs/04 §4) ----------
// One ladder for everyone; placement sets the entry, compaction handles everything
// below it. A late starter lives the whole story but practises only at their real edge.

// The top ladder step of a stage's band — the age-Target ceiling. grade_N -> band N-1
// -> steps (N-1)*8 .. N*8-1; the target is the top of that band.
export function targetStepForStage(packId = DEFAULT_PACK, stageId = null) {
  const pack = getPack(packId);
  const order = stageOrder(pack, stageId);
  if (!order) return LADDER_STEPS.length - 1;
  return Math.min(LADDER_STEPS.length - 1, order * BAND_SIZE - 1);
}

function skillStatesFromReport(report) {
  const out = {};
  for (const world of Object.values(report?.worlds || {})) {
    for (const s of world?.skills || []) out[s.id] = s;
  }
  for (const s of report?.business?.skills || []) out[s.id] = s;
  return out;
}

// A step is "solid" when its engine skill reads mastered (the report is decay-adjusted,
// so this means *recently* solid). Observational / cold-start steps carry no Elo gate
// and are solid by definition — they sequence the story, they never block it.
function stepSolid(step, skills) {
  if (!step.legacyGroup) return true;
  return !!skills[step.legacyGroup]?.mastered;
}

// Walk DOWN from the age-Target step to the frontier — the highest step at/below target
// that is not yet solid. Below the frontier, solid steps are `compacted` (cleared by a
// single breeze at the confirm target); genuine gaps stay `active` (real ~65% practice).
// Steps between the frontier and the target are visible `goal`s; above target is `locked`
// future. This is the grade-8-starter answer: identical ladder, different entry.
export function stepForPack(id, packId) {
  const step = LADDER_STEPS[id];
  const skills = getPack(packId).stages[id >> 3]?.skills;
  if (!skills) return step;
  const legacyGroup = skills[id & 7] ?? null;
  return { id, band: id >> 3, legacyGroup, world: SKILLS[legacyGroup]?.world || 'hub' };
}

export function placeOnLadder(report, { targetStep = LADDER_STEPS.length - 1, packId } = {}) {
  const skills = skillStatesFromReport(report);
  const ceiling = Math.max(0, Math.min(targetStep, LADDER_STEPS.length - 1));
  let frontier = null;
  for (let id = ceiling; id >= 0; id--) {
    if (!stepSolid(stepForPack(id, packId), skills)) { frontier = id; break; }
  }
  const perStep = {};
  for (const step of LADDER_STEPS) {
    if (step.id > ceiling) perStep[step.id] = 'locked';
    else if (frontier === null) perStep[step.id] = 'compacted'; // solid all the way to the ceiling
    else if (step.id > frontier) perStep[step.id] = 'goal';
    else if (step.id === frontier) perStep[step.id] = 'active';
    else perStep[step.id] = stepSolid(stepForPack(step.id, packId), skills) ? 'compacted' : 'active';
  }
  return placementLists({ frontier, targetStep: ceiling, perStep });
}

function placementLists(p) {
  return {
    ...p,
    compacted: LADDER_STEPS.filter((s) => p.perStep[s.id] === 'compacted').map((s) => s.id),
    practicing: LADDER_STEPS.filter((s) => p.perStep[s.id] === 'active').map((s) => s.id),
  };
}

// Place using the child's confirmed (parent override) or estimated age stage.
export function placeForCurriculum(curriculum = null, report = null) {
  if (!report) return null;
  const stage = schoolStage(curriculum);
  return placeOnLadder(report, {
    packId: curriculum?.packId,
    targetStep: targetStepForStage(curriculum?.packId || DEFAULT_PACK, stage),
  });
}

// Compaction demotion (docs/04 §4.3): a confirmed step that is then missed becomes real
// practice and the frontier drops to it — a genuine gap, surfaced cheaply. Access never
// shrinks; only pace and entry move.
export function demoteStep(placement, stepId) {
  if (!placement || !(stepId in placement.perStep)) return placement;
  const perStep = { ...placement.perStep, [stepId]: 'active' };
  const frontier = placement.frontier === null ? stepId : Math.min(placement.frontier, stepId);
  return placementLists({ ...placement, frontier, perStep });
}

export function applyWarmupResult(curriculum, results, opts = {}) {
  const completed = opts.completed ?? true;
  const skillIds = Array.isArray(opts.skillIds)
    ? opts.skillIds.slice(0, 8)
    : Array.isArray(curriculum?.warmup?.skillIds) ? curriculum.warmup.skillIds.slice(0, 8) : [];
  const scored = results.length ? scoreWarmup(results) : curriculum?.warmup?.scored;
  return {
    ...curriculum,
    placementBand: scored?.band ?? curriculum?.placementBand ?? 'unknown',
    warmup: {
      ...curriculum?.warmup,
      completed,
      results: results.slice(-8),
      skillIds,
      ...(scored ? { scored } : {}),
    },
  };
}
