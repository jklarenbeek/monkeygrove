// What a profile keeps of the music stage. The game needs this on every start, the rounds
// (engine.js) and their data only on the stage.
export function createStageState() {
  return { progress: {}, level: {}, seen: [], currentDay: 1 };
}

export function ensureStageState(profile) {
  if (!profile.stage || typeof profile.stage !== 'object' || Array.isArray(profile.stage)) {
    profile.stage = createStageState();
  }
  const ref = createStageState();
  for (const [key, value] of Object.entries(ref)) {
    if (profile.stage[key] === undefined) profile.stage[key] = structuredClone(value);
  }
  if (typeof profile.stage.progress !== 'object' || profile.stage.progress === null) profile.stage.progress = {};
  if (typeof profile.stage.level !== 'object' || profile.stage.level === null) profile.stage.level = {};
  if (!Array.isArray(profile.stage.seen)) profile.stage.seen = [];
  return profile.stage;
}
