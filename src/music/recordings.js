// Exact scores, not audio or hashes. Never evict an old receipt and pay it
// twice. The album can still be edited and played when the collection is full.
const capacity = 128;
export function recordings(list, limit) {
  return Array.isArray(list) ? [...new Set(list.slice(0, capacity).filter(n =>
    Number.isInteger(n) && n > 0 && n < limit))] : [];
}

export function original(record, previous, score, base) {
  const pack = values => values.reduce((n, v) => n * base + v + (base === 6 ? 1 : 0), 0);
  const known = new Set(record.recordings);
  if (previous && known.size < capacity) known.add(pack(previous));
  const code = pack(score);
  const fresh = known.size < capacity && !known.has(code);
  if (fresh) known.add(code);
  record.recordings = [...known];
  return fresh;
}
