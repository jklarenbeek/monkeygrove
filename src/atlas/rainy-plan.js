// The reserve always contains the unassigned coins. Only the two other
// pockets can be edited. These practice coins never enter the player's purse.
export function budget(key, plan) {
  const trip = key === 'trip';
  const total = trip ? 10 : 12, repair = trip ? 3 : 4;
  const drum = !trip && plan?.drum === true;
  const need = trip ? 'bus' : 'lunch', goal = trip ? 'book' : drum ? 'drum' : 'kite';
  const prices = [trip ? 4 : 3, trip ? 3 : drum ? 5 : 4, repair];
  let { now, later } = plan ?? {};
  if (![now, later].every(n => Number.isInteger(n) && n >= 0) || now + later > total) now = later = 0;
  const spare = total - now - later;
  const amounts = [now, later, spare];
  const fits = amounts.every((n, i) => n >= prices[i]);
  return { total, prices, need, goal, spare, amounts, fits, plan: { now, later, drum } };
}
