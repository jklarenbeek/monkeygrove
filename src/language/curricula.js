// The menu language alone never identifies an overseas school system.
// These are the supported first-language routes. Do not silently substitute one.
export const NL = { id: 'NL_NL', locale: 'nl-NL', lang: 'nl', type: 'first', years: [6, 7, 8], edition: 'PO' };
export const NZ = { id: 'EN_NZ', locale: 'en-NZ', lang: 'en', type: 'first', years: [5, 6, 7, 8], edition: 'NZC 2026' };
export const GB = { id: 'EN_GB', locale: 'en-GB', lang: 'en', type: 'first', years: [3, 4, 5, 6], edition: 'England · Key Stage 2' };
export const MA = { id: 'EN_US_MA', locale: 'en-US', lang: 'en', type: 'first', years: [4, 5, 6, 7, 8], edition: 'MA ELA 2017' };
export const BY = { id: 'DE_BY', locale: 'de-DE', lang: 'de', type: 'first', years: [3, 4, 5, 6, 7], edition: 'LehrplanPLUS Bayern' };
export const RU = { id: 'RU_RU', locale: 'ru-RU', lang: 'ru', type: 'first', years: [3, 4, 5, 6, 7], edition: 'ФРП 2025' };
const ordinal = { 4: '4.º', 5: '5.º', 6: '6.º' };
export const ES = { id: 'ES_ES', locale: 'es-ES', lang: 'es', type: 'first', years: [4, 5, 6], grades: ordinal, edition: 'Primaria · RD 157/2022' };
export const PT = { id: 'PT_PT', locale: 'pt-PT', lang: 'pt', type: 'first', years: [4, 5, 6], grades: ordinal, edition: 'Aprendizagens Essenciais' };
export const FR = { id: 'FR_FR', locale: 'fr-FR', lang: 'fr', type: 'first', years: [4, 5, 6], grades: { 4: 'CM1', 5: 'CM2', 6: '6e' }, edition: 'Cycle 3 · 2025' };
export const curricula = [NL, NZ, MA, BY, RU, ES, PT, FR, GB];

export function courseFor(ui, { subject = ui, type = 'first', id } = {}) {
  return curricula.find(c => c.lang === ui && c.lang === subject && c.type === type && (id === undefined || id === c.id));
}

// The browser suggests a starting region only for a new English reader.
// Returning players already have a library, even before a region was selectable.
export function playerCourse(ui, library, locale = globalThis.navigator?.language) {
  if (ui === 'en-US') return MA;
  if (ui === 'en-GB') return GB;
  if (ui === 'en-NZ') return NZ;
  if (ui !== 'en') return courseFor(ui);
  if (library?.english === GB.id) return GB;
  if (library?.english === MA.id) return MA;
  if (library?.english === NZ.id || library?.courses?.[NZ.id]) return NZ;
  if (library?.courses?.[MA.id]) return MA;
  if (library?.courses?.[GB.id] || /^en[-_]GB\b/i.test(locale)) return GB;
  return /^en[-_]US\b/i.test(locale) ? MA : NZ;
}

export function initialYear(region, group, age) {
  const { years } = region;
  const first = years[0];
  const offset = (Number.isInteger(age) ? age - 9 : group - 6) + (region === GB ? 2 : region === BY ? 1 : 0);
  const estimate = region === NL ? group : first + offset;
  return Math.max(years[0], Math.min(years.at(-1), estimate || years[0]));
}
