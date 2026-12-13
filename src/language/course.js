import { NL, NZ, MA, BY } from './curricula.js';
import { createCourse } from './journey.js';

const loaders = new Map([
  [NL, () => import('./dutch.js')],
  [NZ, () => import('./english.js')],
  [BY, () => import('./german.js')],
  [MA, () => import('./american.js')],
]);

export async function loadCourse(region) {
  const load = loaders.get(region);
  if (!load) throw new RangeError('Unknown course');
  const { pack } = await load();
  return createCourse(region, pack);
}

export function localVoice(voices, region) {
  const local = voices.filter(v => v.localService && v.lang.split(/[-_]/)[0].toLowerCase() === region.lang);
  return local.find(v => v.lang.replace('_', '-').toLowerCase() === region.locale.toLowerCase()) || local[0];
}
