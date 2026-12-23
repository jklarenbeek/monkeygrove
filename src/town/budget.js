// One practice budget for the harbour. The trip example is fixed, so a
// player can change the rule without also changing who used the service.
export function budget(fees, credit) {
  const reserve = 2, wages = 5, parts = 3;
  const homes = [1, 3].map((trips, i) => {
    const gross = i ? 18 : 12;
    const charge = fees ? trips * 2 : 4;
    const rebate = credit && !i ? 2 : 0;
    const paid = charge - rebate;
    return { gross, trips, charge, rebate, paid, left: gross - paid };
  });
  const fund = reserve + homes[0].paid + homes[1].paid;
  return { homes, reserve, fund, wages, parts, cost: wages + parts, left: fund - wages - parts };
}

export function project(p) {
  const q = p.flags?.quay;
  if (typeof q?.fees === 'boolean' && typeof q.credit === 'boolean' && typeof q.paused === 'boolean') return q;
}

// An optional lift helps both routes, never a disconnected tile. Only a
// future pickup can fill more crates. Existing loads stay where they were.
export function lift(p) {
  return project(p)?.paused === false;
}

// Replace a scenario, never charge a real wallet or award a second prize.
export function fundQuay(p, game, answer, pay, save) {
  if (game.source !== project(p) || game.phase !== 'fund') return false;
  const { fees, credit, helped, source } = game;
  if (typeof fees !== 'boolean' || typeof credit !== 'boolean' || answer !== budget(fees, credit).left) return false;
  const previous = { ...p };
  const plan = { fees, credit, paused: false, helped: source?.helped ?? helped };
  p.flags = { ...p.flags, quay: plan };
  try {
    const prize = source ? null : pay(p, 2);
    if (source ? save() : prize) {
      const before = source && budget(source.fees, source.credit);
      Object.assign(game, { phase: 'built', source: plan, before, prize });
      return true;
    }
  } catch { /* Restore the entire purchase and reward below. */ }
  for (const key of ['flags', 'bananas', 'groveLand']) {
    if (Object.hasOwn(previous, key)) p[key] = previous[key];
    else delete p[key];
  }
  return false;
}

export function switchLift(p, game, save) {
  const q = project(p);
  if (!q || game.source !== q || game.phase !== 'built') return false;
  p.flags.quay = { ...q, paused: !q.paused };
  try {
    if (save()) {
      game.source = p.flags.quay;
      return true;
    }
  } catch { /* Keep the previous setting. */ }
  p.flags.quay = q;
  return false;
}
