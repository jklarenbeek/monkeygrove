// Operand constraints for the selected year. The original generators keep
// ownership of scaffolds, explanations, choices and the injected RNG.
export function schoolOptions(pack, order, skill, rng, probe) {
  const year = pack.stages[order - 1]?.number;
  const id = pack.id;
  const england = id === 'GB_ENG';
  const nz = id === 'NZ_NZ';
  const ma = id === 'US_MA';
  const france = id === 'FR_FR';

  if (england && year === 3 && ['tables_b', 'tables_c', 'div_facts'].includes(skill)) {
    const table = skill === 'tables_c' ? 8 : rng.pick(skill === 'tables_b' ? [3, 4] : [3, 4, 8]);
    return { fact: [table, rng.int(2, 10)] };
  }
  if ((england && year >= 4 || nz && year >= 5) && ['tables_mix', 'div_facts'].includes(skill)
    && (probe || rng.chance(0.5))) {
    return { fact: [rng.pick([11, 12]), rng.int(2, 12)], extended: true };
  }
  if (skill === 'big_numbers' && pack.locale) {
    // Limit both addends AND the sum. The second operand is a whole
    // number of the place-value units that the child is working with.
    if (id === 'ES_ES' && year <= 4) return { digits: year === 2 ? 3 : 4 };
    if (year === 3 && ['DE_BY', 'RU_RU'].includes(id)) return { digits: 3 };
    if (england && year <= 4) return { digits: year };
    return { digits: 6, upper: probe?.upper };
  }
  if (skill === 'frac_magnitude') {
    if (england && year <= 2) return { denominators: year === 1 ? [2, 4] : [2, 3, 4] };
    if (ma && year === 3) return { denominators: [2, 3, 4, 6, 8] };
    if (france && year === 'CE1') return { denominators: [2, 3, 4, 5, 6, 8, 10] };
    if (id === 'ES_ES' && year <= 4) return { denominators: [2, 3, 4, 5, 6, 8, 10, 12] };
    if (id === 'PT_PT' && year === 2 || id === 'DE_BY' && year === 5) return { denominators: [2, 4] };
    if (id === 'RU_RU' && year === 4) return { denominators: [2, 3, 4, 5, 10], unit: true };
  }
  if (skill === 'frac_of_n' && (id === 'RU_RU' && year <= 4 || id === 'DE_BY' && year === 5
    || england && year === 2)) return { simpleParts: true };
  if (skill === 'frac_compare' && (ma && year === 3 || france && year === 'CE2')) {
    return { sameDenominator: true };
  }
  if (skill === 'frac_addsub') {
    if (england && year <= 4 || ma && year === 4 || nz && year === 4 || france && year === 'CM1'
      || id === 'NL_PO' && order === 7) return { levels: 1 };
    if (england && year === 5 || nz && year <= 6 || france && year === 'CM2'
      || id === 'PT_PT' && year === 5) return { levels: 2 };
  }
  if (skill === 'frac_dec_pct') {
    if (id === 'PT_PT' && year === 4) return { hundredths: true };
    if (nz && year === 5) return { common: true };
  }
  if (skill === 'percent_of') {
    if (nz && year === 5 || france && year === '6e') return { percentages: [10, 25, 50] };
    if (nz && year === 6) return { percentages: [1, 10, 20, 25, 50, 75], inverse: rng.chance(0.5) };
    if (ma || id === 'RU_RU' || nz && year >= 6) return { inverse: rng.chance(0.5) };
  }
  return null;
}
