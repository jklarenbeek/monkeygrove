import { NL, NZ, GB, MA, BY, RU, ES, PT, FR } from './curricula.js';
import { createCourse } from './journey.js';

const loaders = new Map([
  [NL, () => import('./dutch.js')],
  [GB, () => import('./british.js')],
  [NZ, () => import('./english.js')],
  [RU, () => import('./russian.js')],
  [BY, () => import('./german.js')],
  [ES, () => import('./spanish.js')],
  [PT, () => import('./portuguese.js')],
  [FR, () => import('./french.js')],
  [MA, () => import('./american.js')],
]);

export async function loadCourse(region) {
  const load = loaders.get(region);
  if (!load) throw new RangeError('Unknown course');
  const { pack } = await load();
  return createCourse(region, pack);
}

export function localVoice(voices, region, lang) {
  const locale = lang === 'en-GB' && region.lang === 'en' ? lang : region.locale;
  const local = voices.filter(v => v.localService && v.lang.split(/[-_]/)[0].toLowerCase() === region.lang);
  return local.find(v => v.lang.replace('_', '-').toLowerCase() === locale.toLowerCase()) || local[0];
}
