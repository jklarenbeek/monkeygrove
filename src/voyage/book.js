import { routes, echoes, gates } from '../grove/vendor/sea.js';

export function journal(raw) {
  const chapters = gates.map((_, i) => {
    const row = raw?.v === 1 && raw.chapters?.[i];
    const seen = Number.isInteger(row?.seen) ? row.seen & 7 : 0;
    const last = [1, 2, 3].find(n => row?.last === n && seen & (1 << (n - 1))) || 0;
    const step = Number.isInteger(row?.step) && row.step >= 0 && row.step <= 4 ? row.step : 0;
    return { seen: last ? seen : 0, last, step };
  });
  const recent = [...new Set(Array.isArray(raw?.recent) ? raw.recent : [])]
    .filter(i => Number.isInteger(i) && chapters[i]?.last);
  return { v: 1, chapters, recent };
}

// Memory bits are in the same order as the chorus table. Crossings are
// between visits. A borrowed key never writes a gift, tune or concert.
export function passages(raw, memory) {
  const { chapters, recent } = journal(raw);
  const visits = chapters.reduce((n, r, i) => n | (r.last ? 1 << i : 0), 0);
  const row = routes[visits] | (echoes[memory & 255] << 8);
  const islands = chapters.map((chapter, i) => ({
    ...chapter, open: !!(row & (1 << i)), secret: !!(row & (256 << i)),
    required: gates[i].filter(j => !chapters[j].last),
  }));
  return { islands, recent, routes: (row >> 16) & 63, concerts: row >> 22, visits };
}

export function change(raw, island, i, ending = 0) {
  if (!island?.open) return null;
  const book = journal(raw);
  const chapter = book.chapters[i];
  if (!chapter || chapter.step !== island.step) return null;
  if (ending) {
    if (chapter.step !== 4 || ![1, 2, 3].includes(ending) || (ending === 3 && !island.secret)) return null;
    book.recent = [i, ...book.recent.filter(j => j !== i)];
    chapter.last = ending;
    chapter.seen |= 1 << (ending - 1);
    chapter.step = 0;
  } else if (chapter.step < 4) chapter.step++;
  else return null;
  return book;
}
