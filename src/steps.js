// What happened last on this device, as names from a short list written by hand. A
// parent can turn this on under "For parents"; until then nothing is kept, nothing
// is written, and the code that keeps it is not even loaded. Nothing is ever sent:
// the steps stay in this browser, and turning the switch off removes them.
//
// A step is a name of the list below and one of five results. Never build a name
// from a save, a profile or an addition: the list is what keeps such a thing out.
export const STEPS_KEY = 'monkeygrove.steps';

const WORLDS = { tide: 'world.tide', garden: 'world.garden', stump: 'world.stump', vines: 'world.vines' };
const PLACES = {
  island: 'place.island', expeditions: 'place.expeditions', villages: 'place.villages', workshop: 'place.workshop',
  ferry: 'place.ferry', houses: 'place.houses', business: 'place.business', stage: 'place.stage',
};
export const STEP_NAMES = [...Object.values(WORLDS), ...Object.values(PLACES)];

let recorder = null, pending = null;

function stored() {
  try {
    return globalThis.localStorage?.getItem(STEPS_KEY) != null;
  } catch {
    return false;
  }
}

// The recorder lives in a chunk of its own. A page that never had the switch on never loads it. The
// installed game does keep a copy for playing without a connection, as of every other file.
function load() {
  pending ||= import('./steps-recorder.js').then(mod => (recorder = mod.makeRecorder(STEPS_KEY, STEP_NAMES)), () => {
    pending = null;
    return null;
  });
  return pending;
}

/** At the start of the game: picks up a switch that a parent turned on before. */
export const startSteps = () => (stored() ? load() : Promise.resolve(null));

/** Whether a parent turned the switch on. */
export const stepsOn = () => !!recorder?.allowed().steps;

/** The switch of a parent. Off removes the steps and the entry in the browser. */
export async function allowSteps(on) {
  if (!on && !recorder && !stored()) return false;
  const made = await load();
  return !!made?.allow({ steps: on === true, counts: false }).steps;
}

/** Forgets the steps and keeps the switch as it is, as when an explorer is removed. */
export function forgetSteps() {
  if (!stepsOn()) return;
  recorder.allow({ steps: false, counts: false });
  recorder.allow({ steps: true, counts: false });
}

/** The latest steps as one message, for a parent who chooses to hand them to a help desk. Null without steps. */
export const stepsMessage = () => recorder?.steps() ?? null;
/** The latest steps, oldest first, as `[name, result, seconds since the step before]`. */
export const lastSteps = () => stepsMessage()?.steps ?? [];

const note = (name, result) => { if (name) recorder?.record(name, result); };
/** A world of puzzles: `started`, `helped` after a hint, `finished` after a solved chamber. */
export const worldStep = (id, result) => note(Object.hasOwn(WORLDS, id) && WORLDS[id], result);
/** A place of the island that a child walked into. */
export const placeStep = id => note(Object.hasOwn(PLACES, id) && PLACES[id], 'started');
