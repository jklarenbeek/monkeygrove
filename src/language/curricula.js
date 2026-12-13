// The menu language alone never identifies an overseas school system.
// These are the two supported first-language routes. Do not silently substitute one.
export const NL = { id: 'NL_NL', locale: 'nl-NL', lang: 'nl', type: 'first', years: [6, 7, 8], edition: 'PO' };
export const NZ = { id: 'EN_NZ', locale: 'en-NZ', lang: 'en', type: 'first', years: [5, 6, 7, 8], edition: 'NZC 2026' };
export const curricula = [NL, NZ];

export function courseFor(ui, { subject = ui, type = 'first', id } = {}) {
  return curricula.find(c => c.lang === ui && c.lang === subject && c.type === type && (id === undefined || id === c.id));
}

export function initialYear(region, group, age) {
  const { years } = region;
  const estimate = region === NL ? group : Number.isInteger(age) ? age - 4 : group - 1;
  return Math.max(years[0], Math.min(years.at(-1), estimate || years[0]));
}
