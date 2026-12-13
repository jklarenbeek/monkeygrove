// The stated school group is independent of age, mastery or a practice selector.
export const invited = p => p?.curriculum?.groep === 8;
const count = n => Number.isSafeInteger(n) && n > 0 ? n : 0;

export function album(raw) {
  const best = [];
  for (let i = 0; i < 8 && count(raw?.best?.[i]); i++) best.push(raw.best[i]);
  return {
    best, solo: count(raw?.solo) & ((1 << best.length) - 1), helped: raw?.helped === true,
    day: count(raw?.day), dailyBest: count(raw?.dailyBest), dailyHelp: count(raw?.dailyHelp),
    dailySolo: raw?.dailySolo === true,
  };
}

export function recordHelp(p, index, day) {
  const book = album(p.splash);
  if (!invited(p) || index !== book.best.length) return;
  if (index < 8) book.helped = true;
  else if (book.day < day) book.dailyHelp = day;
  p.splash = book;
}

// Only the first photo of each regular act earns bananas. A repeat can improve
// the route length but never rewrite how that first photo was earned.
export function finish(p, index, day, moves) {
  const book = album(p.splash);
  if (!invited(p) || !count(moves) || !Number.isInteger(index) || index < 0 || index > book.best.length) return null;
  let reward = 0;
  if (index === 8) {
    if (day > book.day) {
      book.dailyBest = moves;
      book.day = day;
      book.dailySolo = book.dailyHelp !== day;
    } else if (day === book.day) book.dailyBest = Math.min(book.dailyBest, moves);
  } else if (index === book.best.length) {
    if (!book.helped) book.solo |= 1 << index;
    book.helped = false;
    book.best.push(moves);
    reward = 8;
  } else {
    book.best[index] = Math.min(book.best[index], moves);
  }
  p.splash = book;
  p.bananas += reward;
  return { book, reward };
}
