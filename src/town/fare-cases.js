// Each response is a choice of explanation. Keep the first attempt even if
// the player leaves immediately after a clue or an incorrect answer.
export const cases = [
  ['equal', 'match', 'alone', 'alone', '⛵ 3 · ⛵ 3'],
  ['dock', 'bear', 'crews', 'bear', '🐻 🔑 · ⛵⛵'],
  ['entry', 'paint', 'open', 'open', '⛵ 🔒 🚤'],
  ['rider', 'mimi', 'tuk', 'mimi', '🎟️ 5 · 🐒 3 · 🐢 6'],
  ['deal', 'pact', 'alone', 'pact', '✉️ · ⛵ 5 · 🚤 5'],
  ['choice', 'four', 'free', 'free', '⛵ 5 · 🚤 ❔'],
];
const next = records => cases.findIndex(([key,,, answer]) => records?.[key]?.answer !== answer);

export function startFares(p) {
  const index = next(p.flags.fares);
  return { index: Math.max(0, index), replay: index < 0, hint: index >= 0 && !!p.flags.fares?.[cases[index][0]] };
}

export function answerFare(p, game, key, pick, save, pay) {
  const flags = p.flags, records = flags.fares, i = game.index;
  const row = cases[i];
  if (!row || row[0] !== key || ![row[1],row[2],'hint'].includes(pick)
    || (game.replay ? next(records) !== -1 : next(records) !== i)) return;
  const correct = pick === row[3];
  if (!game.replay) {
    const prior = records?.[key];
    const first = prior?.first ?? (pick === 'hint' ? null : pick);
    const record = { first, helped: !!prior || !correct, answer: correct ? pick : null };
    p.flags = { ...flags, fares: { ...records, [key]: record } };
    const last = next(p.flags.fares) < 0;
    const saved = last ? pay(p, 2) : save();
    if (!saved) {
      p.flags = flags;
      game.error = true;
      return;
    }
    if (last) game.prize = saved;
  }
  game.error = false;
  game.hint = !correct;
  if (correct) game.index++;
  return true;
}
