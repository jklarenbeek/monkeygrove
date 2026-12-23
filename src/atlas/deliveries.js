// Fictional coins. Every extra month includes both wages and food.
export function deliveryPlan(wait, storm, quiet) {
  const saved = 8, income = 10, food = 4, price = 12;
  const surplus = income - food;
  const first = saved + surplus;
  const reserve = wait ? 4 : 0;
  const available = first - reserve;
  const months = wait ? 2 : 1;
  const cash = saved + months * surplus - price;
  const repair = storm ? 4 : 0;
  const short = Math.max(0, repair - cash);
  const expected = 3, orders = quiet ? 0 : expected;
  const upkeep = 2, extra = orders * 2;
  const result = extra - upkeep, forecast = expected * 2 - upkeep;
  return { saved, income, food, price, first, surplus, reserve, available, months, cash, repair, short,
    orders, upkeep, extra, result, forecast, left: short ? null : cash - repair + result };
}

// Only the first successful explanation pays. Simulation choices never touch
// the child's property, wallet or shop tills.
export function finishRide(p, game, answer, reward) {
  const { wait, storm, quiet, helped } = game;
  if (game.step !== 'work' || ![wait, storm, quiet, helped].every(v => typeof v === 'boolean')) return false;
  const { left } = deliveryPlan(wait, storm, quiet);
  if (left === null || answer !== left) return false;
  return finishDelivery(p, game, 'bike', { wait, storm, quiet, helped }, reward);
}

export function finishDelivery(p, game, key, record, reward) {
  if (!p.flags?.[key]) {
    const before = { ...p };
    p.flags = { ...p.flags, [key]: record };
    try {
      game.prize = reward(p, 2);
    } catch { /* Restore the original references below. */ }
    if (!game.prize) {
      for (const key of ['flags', 'bananas', 'groveLand']) {
        if (Object.hasOwn(before, key)) p[key] = before[key];
        else delete p[key];
      }
      return false;
    }
  }
  game.step = 'done';
  return true;
}
