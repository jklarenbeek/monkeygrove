// Each row names a prompt, two alternatives and the correct choice. Keep
// evidence per question, including when a player leaves after seeing a clue.
export function investigation(id, cases) {
  const next = records => cases.findIndex(([key,,, answer]) => records?.[key]?.answer !== answer);

  function start(p) {
    const index = next(p.flags[id]);
    return { index: Math.max(0, index), replay: index < 0, hint: index >= 0 && !!p.flags[id]?.[cases[index][0]] };
  }

  function answer(p, game, key, pick, save, pay) {
    const flags = p.flags, records = flags[id], i = game.index;
    const row = cases[i];
    if (!row || row[0] !== key || ![row[1],row[2],'hint'].includes(pick)
      || (game.replay ? next(records) !== -1 : next(records) !== i)) return;
    const correct = pick === row[3];
    if (!game.replay) {
      const prior = records?.[key];
      const first = prior?.first ?? (pick === 'hint' ? null : pick);
      const record = { first, helped: !!prior || !correct, answer: correct ? pick : null };
      // Preserve the actual split on a budget task, including a failed first try.
      if (game.plan) {
        record.plan = game.plan;
        record.firstPlan = prior?.firstPlan ?? (pick === 'hint' ? null : game.plan);
      }
      p.flags = { ...flags, [id]: { ...records, [key]: record } };
      const last = next(p.flags[id]) < 0;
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
  return { id, cases, start, answer };
}
