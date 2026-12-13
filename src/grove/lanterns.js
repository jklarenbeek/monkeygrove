// The only portable data is a solution to a known puzzle. No scene objects,
// labels, progress, suggested tasks or other profile fields cross this boundary.
export const seed = 'lanterns-12-v1';
export const goal = 12;
export const strings = [2, 3, 4];
export const counts = [1, 2, 3, 4, 5, 6];
export const paints = [
  [0xff7954, 0xffc549, 0x4ee4cd, 0xff82b4],
  [0xff5264, 0xffad39, 0xff5264, 0xffad39],
  [0x6aebff, 0xab9aff, 0x5fffc5, 0xff8fce],
];

export function layout(rows, each) {
  return strings.includes(rows) && counts.includes(each) ? { rows, each, total: rows * each } : null;
}

export function turned({ rows, each }) {
  return rows !== each ? layout(each, rows) : null;
}

export function exact(value, keys) {
  return !!value && Object.getPrototypeOf(value) === Object.prototype
    && Reflect.ownKeys(value).length === keys.length
    && keys.every((key) => Object.hasOwn(value, key));
}

export function readDesign(value) {
  if (!exact(value, ['seed', 'rows', 'each', 'paint']) || value.seed !== seed) return null;
  const { rows, each, paint } = value;
  if (layout(rows, each)?.total !== goal || !Number.isInteger(paint) || !paints[paint]) return null;
  return { seed, rows, each, paint };
}

export function keepDesign(profile, value, active, save) {
  const clean = readDesign(value);
  if (!profile || profile !== active() || (value !== null && !clean)) return false;
  const previous = profile.workshop;
  if (clean) profile.workshop = clean;
  else delete profile.workshop;
  if (save()) return true;
  if (previous) profile.workshop = previous;
  else delete profile.workshop;
  return false;
}
