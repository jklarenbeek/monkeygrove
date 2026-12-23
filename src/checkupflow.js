// Mimi's Check flow (docs/05): the adaptive placement & recalibration session,
// extracted from main.js. This drives the screens and the pure probe state
// machine (curriculum/checkup.js); the Game shell only routes the entry points
// (startCheckupThenHub / startCheckupFromHub). No 3D scene is involved — the
// whole flow is DOM screens over whatever place is currently standing.
import { nextProblem, recordCalibration } from './mathengine.js';
import {
  applyCheckupResult, checkupTarget, setCurriculumGroep, CONFIRM_TARGET,
  refreshCurriculumForDate, stepForPack,
} from './curriculum/placement.js';
import {
  createCheckup, checkupNext, checkupRecord, checkupAbort, checkupResult,
} from './curriculum/checkup.js';
import { showChangedCheck, showCheckup } from './screens/checkup.js';
import { WORLD_EMOJI } from './screens/core.js';
import { activeProfile, persist, persistNow, todayString } from './state.js';
import { gardenPrize } from './atlas/grove.js';
import { prizeText } from './atlas/seedprize.js';
import { Rng } from './rng.js';

// Onboarding forces a check exactly once; a completed check (or a legacy
// completed warm-up) is never re-forced — recalibration goes through Mimi's
// offers in the hub instead.
export function needsCheckup(profile) {
  const cur = profile?.curriculum;
  if (cur?.checkup?.completed || cur?.warmup?.completed) return false;
  return !!profile?.flags?.needsPlacementWarmup || cur?.ageAtStart != null;
}

// One check session: groep (always re-asked on a fresh run — it's one tap and
// September changes it), birthday (once, optional), then the probe loop driven
// by the pure state machine. Every answer persists into a resumable draft;
// Elo calibration is batched at settle so a rushed streak or an unscored
// bookend never writes ratings (docs/05 §3.4).
export function runCheckup(game, { onDone }) {
  const { profile, flowToken } = game;
  const current = () => {
    if (game.flowToken !== flowToken || game.profile !== profile) return false;
    if (activeProfile() === profile) return true;
    showChangedCheck();
    return false;
  };
  let machine = null;
  let settled = false;
  const settleOnce = (fn) => {
    if (settled) return;
    settled = true;
    fn?.();
  };

  const screen = showCheckup({
    packId: profile.curriculum.packId,
    onSkip: () => settleOnce(() => {
      // Skipped at the setup pages: mark the check handled (Mimi keeps
      // offering later), exactly like the old warm-up skip.
      profile.curriculum = applyCheckupResult(profile.curriculum, null, { mode: 'skipped' });
      if (profile.flags) profile.flags.needsPlacementWarmup = false;
      persist();
      onDone();
    }),
    onStop: () => {
      if (!machine || settled) return;
      checkupAbort(machine);
      settleOnce(() => settleCheckup(game, machine, screen, onDone, current));
    },
  });

  const stepLoop = () => {
    if (settled || !current()) return;
    const req = checkupNext(machine);
    if (req.type !== 'item') {
      settleOnce(() => settleCheckup(game, machine, screen, onDone, current));
      return;
    }
    const problem = nextProblem(profile.math, {
      skill: req.skillId,
      curriculum: profile.curriculum,
      kind: 'fetch',
      probe: { order: (req.stepId >> 3) + 1, targetSuccess: CONFIRM_TARGET, scaffold: req.scaffold ?? undefined,
        // A scored upper check needs representative numbers, not the
        // generator's lowest tier. Keep the warm-up and supported retry easy.
        upper: machine.targetBand >= 5 && req.stepId >= 40 && !req.unscored && req.scaffold !== 0 },
      rng: new Rng(`checkup:${profile.id}:${machine.runId}:${machine.answers.length}:${req.stepId}`),
      now: Date.now(),
    });
    const count = machine.answers.filter((a) => !a.unscored).length;
    screen.presentItem(problem, { count }, ({ correct, ms, tag }) => {
      if (settled || !current()) return;
      checkupRecord(machine, { correct, ms, tag, difficulty: problem.difficulty });
      profile.curriculum = { ...profile.curriculum, checkupDraft: { ...structuredClone(machine), on: todayString() } };
      persist();
      setTimeout(stepLoop, 600); // let the praise flash land before the next card
    });
  };

  const beginProbe = () => {
    if (settled) return;
    const { targetBand, ageBand, kleuter } = checkupTarget(profile.curriculum);
    // Groep 1-2 / age ≤ 5 is never probed (docs/05 §2.5) — Mimi just plays.
    const c = profile.curriculum;
    if (!c.groep && c.ageAtStart == null && !c.birthDate && c.stageSource !== 'parent' && !c.checkupDraft) {
      settleOnce(onDone);
      return;
    }
    if (kleuter) {
      screen.showKleuter(() => settleOnce(() => {
        profile.curriculum = applyCheckupResult(profile.curriculum, null, { mode: 'kleuter' });
        if (profile.flags) profile.flags.needsPlacementWarmup = false;
        persist();
        onDone();
      }));
      return;
    }
    const draft = profile.curriculum.checkupDraft;
    const packId = profile.curriculum.packId;
    machine = draft?.v === 1 && draft.targetBand === targetBand && (draft.packId || 'NL_PO') === packId
      ? { ...structuredClone(draft), flags: { ...draft.flags, quit: false } }
      : Object.assign(createCheckup({ targetBand, ageBand, packId }), { runId: Date.now().toString(36) });
    stepLoop();
  };

  const askBirthdayThen = () => {
    if (settled) return;
    if (profile.curriculum.birthDate || profile.curriculum.checkup?.completed) {
      beginProbe();
      return;
    }
    screen.askBirthday({
      onPick: (ymd) => {
        if (ymd) {
          profile.curriculum = refreshCurriculumForDate({ ...profile.curriculum, birthDate: ymd }, todayString());
          persist();
        }
        beginProbe();
      },
    });
  };

  // A pending draft resumes straight into the probe; a fresh run re-asks groep.
  if (profile.curriculum.checkupDraft?.v === 1) {
    beginProbe();
    return;
  }
  screen.askGroep({
    onPick: (groep) => {
      profile.curriculum = setCurriculumGroep(profile.curriculum, groep, { on: todayString() });
      persist();
      askBirthdayThen();
    },
  });
}

// Conclude a check: batch the Elo calibration from the accepted evidence, then
// either apply the measured placement (complete) or keep the draft (interrupted).
function settleCheckup(game, machine, screen, onDone, current) {
  if (!current()) return;
  const profile = game.profile;
  const result = checkupResult(machine);
  const now = Date.now();
  const math = structuredClone(profile.math);
  for (const a of machine.answers.slice(machine.calibratedUpTo || 0)) {
    if (a.unscored || a.rushed || a.difficulty == null) continue;
    recordCalibration(
      math,
      { skillId: a.skillId, difficulty: a.difficulty, answer: null, meta: {} },
      { correct: a.correct, ms: a.ms ?? 0 },
      { now },
    );
  }

  // A pause on the last unscored card still leaves that card to play.
  if (!result.complete || result.flags.quit || result.flags.rushed) {
    profile.math = math;
    profile.curriculum = {
      ...profile.curriculum,
      checkupDraft: result.flags.rushed ? null : { ...machine, calibratedUpTo: machine.answers.length, on: todayString() },
    };
    persist();
    onDone();
    return;
  }

  // Freeze the evidence once. A retry never trains the same items again.
  const curriculum = applyCheckupResult(profile.curriculum, result, { mode: 'probe' });
  const world = result.frontier != null ? stepForPack(result.frontier, machine.packId)?.world : null;
  const worldEmoji = { ...WORLD_EMOJI, business: '🥐', hub: '🌴' }[world] || '🌈';
  let paid = false;
  const save = () => {
    if (paid || !current()) return;
    const before = { ...profile };
    profile.math = math;
    profile.curriculum = curriculum;
    profile.flags = { ...profile.flags, needsPlacementWarmup: false, checkupRequested: false };
    const reward = gardenPrize(profile, 10);
    if (!persistNow()) {
      Object.assign(profile, before);
      if (!Object.hasOwn(before, 'groveLand')) delete profile.groveLand;
      screen.showDone({ retry: save }, onDone);
      return;
    }
    paid = true;
    game.refreshHudCounts();
    screen.showDone({ receipt: prizeText(reward), worldEmoji, plant: () => {
      if (!current()) return;
      game.gardenAfterHub = { profile, seed: reward.seed + 1 };
      onDone();
    } }, onDone);
  };
  save();
}
