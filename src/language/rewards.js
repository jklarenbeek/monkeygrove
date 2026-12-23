import { gardenPrize } from '../atlas/grove.js';

// The course owns the bookmark and restores the old library on failure.
// Apply the wallet and garden in the same write, including the gift at an
// ending. Reopening an answer or changing an ending isn't a new reading.
export function saveReading(course, profile, source, index, update, save) {
  let bananas = 0, complete = false, prize;
  const previous = profile.groveLand, balance = profile.bananas;
  const result = course.commit(profile, source, (data, graph) => {
    const d = index < 0 ? data.practice : data.books[index];
    const pending = d && (d.at === 4 || d.at === 6) && (!d.last || d.reread);
    const unanswered = d && !d.solved;
    const value = update(data, graph);
    if (value?.correct && unanswered && d.solved) {
      bananas = 1;
      if (index < 0) {
        const q = course.current(data, index);
        complete = !q.sources || q.step + 1 === (q.total ?? course.harbour.length);
      }
    } else if (index >= 0 && pending && d.at === 7) complete = true;
    return value;
  }, () => {
    if (bananas || complete) prize = gardenPrize(profile, bananas, complete);
    return save();
  });
  if (!result && prize) {
    profile.bananas = balance;
    if (previous === undefined) delete profile.groveLand;
    else profile.groveLand = previous;
  }
  return result && { result, prize };
}
