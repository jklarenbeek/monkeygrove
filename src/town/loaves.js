// Practice coins and loaves never enter the freight ledger. The dock
// experiments keep costs fixed. Only the oven changes production costs.
export function deal(rule = 'open', bearPrice = 2) {
  const price = rule === 'lock' || rule === 'pact' ? 4 : 2;
  return { rule, sold: [0, 0], prices: [rule === 'oven' && bearPrice === 1 ? 1 : price, price] };
}

export function bill({ rule, sold, prices }) {
  const locked = rule === 'lock', solo = rule === 'late';
  const fed = sold[0] + sold[1];
  const stalls = sold.map((n, i) => ({
    owner: locked ? 0 : i, price: prices[i], left: solo && i ? 0 : 2 - n,
  }));
  const receipts = (locked || solo ? [0] : [0, 1]).map(i => {
    const shared = rule === 'oven' || (rule === 'club' && !i);
    const paid = locked ? 4 : shared ? 1 : 2;
    const sales = (locked ? fed : sold[i]) * prices[i];
    return { sales, paid, gain: sales - paid };
  });
  const cash = 10 - receipts.reduce((sum, r) => sum + r.sales, 0);
  const stuck = stalls.some(s => s.left) && stalls.every(s => !s.left || s.price > cash);
  return { fed, cash, stalls, receipts, stuck };
}

export function buy(round, i) {
  const { cash, stalls } = bill(round);
  if (!stalls[i]?.left || cash < stalls[i].price) return false;
  round.sold[i]++;
  return true;
}

const lessons = {
  lock: ['blocked', 'one', 'picnicLock'],
  pact: ['agreed', 'both', 'picnicPact'],
  oven: ['tool', 'oven', 'picnicOven'],
};

// Keep each first rescue and its prize together, including on a full disk.
export function rescue(profile, game, answer, pay) {
  if (!game.before || game.done || bill(game.round).fed !== 4) return;
  const lesson = game.round.rule === 'oven' ? 'oven' : game.before.rule;
  if (!lessons[lesson] || (lesson !== 'oven' && (game.round.rule !== 'open' || !bill(game.before).stuck))) return;
  const [correct, hint, key] = lessons[lesson];
  if (answer !== correct) {
    game.helped = true;
    game.hint = hint;
    return;
  }
  const flags = profile.flags;
  if (!flags[key]) {
    flags[key] = game.helped ? 'help' : 'solo';
    game.prize = pay(profile, 2);
    if (!game.prize) {
      delete flags[key];
      game.error = true;
      return;
    }
  }
  game.done = true;
  delete game.hint;
  game.error = false;
  return true;
}
