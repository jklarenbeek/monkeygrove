// Use local school days. A day has no name, free answer or device ID.
// Archive daily counts independently of the 200-item adaptive buffers.
export const day = date => date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();

export function readDays(rows) {
  const clean = new Map();
  if (Array.isArray(rows)) for (const row of rows.slice(-190)) {
    if (!Array.isArray(row)) continue;
    const [key, count, solo] = row;
    if (Number.isInteger(key) && key >= 20000101 && key <= 21991231 &&
        Number.isInteger(count) && count > 0 && count <= 999999 &&
        Number.isInteger(solo) && solo >= 0 && solo <= count) clean.set(key, [key, count, solo]);
  }
  return [...clean.values()].sort((a, b) => a[0] - b[0]);
}

function add(rows, stamp, solo) {
  if (!Number.isFinite(stamp) || stamp < 946684800000 || stamp > 7258118400000) return;
  const key = day(new Date(stamp));
  const last = rows.find(row => row[0] === key);
  if (!last) rows.push([key, 1, Number(solo)]);
  else {
    last[1]++;
    if (solo) last[2]++;
  }
}

export function evidence(state) {
  const rows = readDays(state?.days);
  if (!rows.length) for (const a of state?.log ?? []) add(rows, a.t, a.solo ?? (!!a.ok && !a.hint));
  return readDays(rows);
}

export function countDay(state, now, solo) {
  if (!now) return;
  const days = evidence(state);
  add(days, now, solo);
  if (days.length) state.days = readDays(days);
}
