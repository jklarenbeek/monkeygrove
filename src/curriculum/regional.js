// School sequences for the arithmetic that the engine can actually serve.
// See docs/regional-maths.md for sources and the boundary of each programme.
// Rows are school years, in order. A repeated skill is deliberate consolidation.
// Lead with representative check questions, then include supporting practice.
// Shops list the first year for money, measures, change, conversions, prices,
// profit, recipe scaling and charts (in the order of shopTopics below).
import { NL_PO } from './nl_po.js';

const start = 'counting';
const bonds = 'number_bonds counting';
const first = 'add_20 sub_20 missing_addend';
const second = 'add_100 sub_100 tables_a share';
const preschool = ['early', 'early', 1, 2, 3, 4, 5, 6];

const routes = {
  GB_ENG: {
    locale: 'en-GB', years: ['reception', 1, 2, 3, 4, 5, 6, 7],
    shops: [3, 3, 5, 5, 5, 7, 7, 5],
    rows: [
      'counting number_bonds',
      first + ' number_bonds share frac_magnitude',
      second + ' div_facts frac_magnitude frac_of_n',
      'tables_b tables_c div_facts mult_2digit frac_compare frac_addsub frac_magnitude big_numbers',
      'tables_mix div_facts frac_equiv dec_compare frac_of_n signed_order frac_decimal frac_addsub',
      'big_numbers frac_dec_pct dec_addsub div_remainder dec_muldiv mult_2digit frac_addsub missing_factor',
      'frac_of_n percent_of scale frac_addsub frac_equiv mult_2digit div_remainder signed_order',
      'scale signed_order percent_adv frac_dec_pct dec_muldiv percent_of missing_factor frac_addsub',
    ],
  },
  US_MA: {
    locale: 'en-US', years: ['preK', 'k', 1, 2, 3, 4, 5, 6],
    shops: [4, 4, 6, 6, 6, 8, 8, 5],
    rows: [
      start, bonds, first, 'add_100 sub_100 share missing_addend',
      'tables_a tables_b tables_c tables_mix div_facts missing_factor frac_magnitude frac_compare',
      'big_numbers mult_2digit frac_equiv dec_compare div_remainder frac_compare frac_decimal frac_addsub',
      'dec_addsub dec_muldiv frac_of_n frac_addsub div_remainder frac_compare frac_equiv mult_2digit',
      'scale percent_of frac_dec_pct signed_order missing_factor div_remainder frac_of_n dec_addsub',
    ],
  },
  NZ_NZ: {
    locale: 'en-NZ', years: [1, 2, 3, 4, 5, 6, 7, 8], startAge: 5,
    shops: [3, 4, 4, 5, 5, 7, 6, 5],
    rows: [
      'counting number_bonds', first + ' number_bonds share', second + ' frac_magnitude',
      'tables_b tables_c tables_mix div_facts mult_2digit frac_addsub frac_of_n dec_compare',
      'tables_mix div_facts percent_of frac_dec_pct div_remainder frac_equiv dec_addsub big_numbers',
      'percent_of frac_dec_pct dec_muldiv big_numbers frac_of_n mult_2digit missing_factor frac_addsub',
      'scale signed_order frac_equiv dec_addsub div_remainder frac_compare dec_muldiv percent_of',
      'percent_adv scale frac_dec_pct percent_of missing_factor dec_muldiv frac_of_n signed_order',
    ],
  },
  DE_BY: {
    locale: 'de', years: preschool, shops: [4, 4, 5, 6, 6, 7, 8, 6],
    rows: [
      start, bonds, first, second + ' tables_b tables_c tables_mix div_facts',
      'tables_mix div_facts missing_factor big_numbers div_remainder mult_2digit',
      'big_numbers mult_2digit div_remainder missing_factor tables_mix div_facts',
      'frac_of_n signed_order big_numbers div_remainder frac_magnitude missing_factor mult_2digit',
      'frac_compare frac_equiv dec_compare dec_addsub frac_addsub dec_muldiv scale frac_decimal',
    ],
  },
  RU_RU: {
    locale: 'ru', years: preschool, shops: [4, 5, 7, 6, 6, 7, 8, 7],
    rows: [
      start, bonds, first, second,
      'tables_b tables_c tables_mix div_facts missing_factor div_remainder frac_of_n big_numbers',
      'big_numbers mult_2digit div_remainder frac_of_n missing_factor frac_magnitude div_facts',
      'frac_compare frac_equiv dec_compare dec_addsub dec_muldiv frac_addsub frac_magnitude frac_decimal',
      'percent_of scale frac_dec_pct signed_order missing_factor frac_of_n dec_addsub',
    ],
  },
  ES_ES: {
    locale: 'es', years: preschool, shops: [4, 4, 5, 6, 6, 7, 7, 6],
    rows: [
      start, bonds, first + ' add_100', second + ' big_numbers',
      'tables_b tables_c div_facts big_numbers frac_magnitude share',
      'tables_mix mult_2digit frac_compare div_remainder frac_of_n frac_magnitude missing_factor big_numbers',
      'dec_compare dec_addsub frac_equiv frac_dec_pct mult_2digit frac_of_n big_numbers frac_decimal',
      'scale percent_of frac_addsub dec_muldiv missing_factor dec_addsub div_remainder frac_dec_pct',
    ],
  },
  PT_PT: {
    locale: 'pt', years: preschool, shops: [4, 4, 5, 6, 6, 7, 8, 6],
    rows: [
      start, bonds, first + ' add_100', second + ' frac_magnitude',
      'tables_b tables_c tables_mix div_facts frac_compare frac_of_n big_numbers',
      'frac_dec_pct dec_compare frac_equiv mult_2digit div_remainder missing_factor dec_addsub big_numbers',
      'percent_of frac_addsub dec_addsub dec_muldiv frac_of_n frac_dec_pct frac_equiv frac_compare',
      'scale percent_of missing_factor frac_dec_pct dec_muldiv div_remainder frac_of_n frac_addsub',
    ],
  },
  FR_FR: {
    locale: 'fr', years: ['MS', 'GS', 'CP', 'CE1', 'CE2', 'CM1', 'CM2', '6e'],
    shops: [4, 4, 4, 6, 6, 7, 6, 5],
    rows: [
      start, bonds, first + ' add_100 sub_100', second + ' frac_magnitude',
      'tables_b tables_c tables_mix div_facts frac_equiv frac_compare frac_magnitude big_numbers',
      'dec_compare dec_addsub mult_2digit frac_of_n frac_decimal div_remainder frac_addsub big_numbers',
      'dec_muldiv missing_factor div_remainder big_numbers frac_compare frac_of_n dec_addsub frac_addsub',
      'scale percent_of frac_dec_pct frac_addsub frac_equiv dec_addsub frac_of_n',
    ],
  },
};

// First practice year, then revisit in subsequent years. The eight check
// slots remain stable, including for a check in progress on an older save.
const fieldYears = {
  // estimate, fraction terms, coordinates, perimeter, area, volume, charts, mean
  GB_ENG: [4, 4, 5, 4, 5, 6, 3, 7], US_MA: [5, 5, 7, 5, 5, 7, 4, 8],
  NZ_NZ: [4, 4, 5, 4, 5, 6, 3, 7], DE_BY: [5, 7, 6, 6, 6, 8, 4, 8],
  RU_RU: [5, 5, 7, 4, 5, 7, 5, 7], ES_ES: [5, 5, 7, 5, 6, 7, 4, 7],
  PT_PT: [5, 4, 7, 5, 5, 6, 4, 7], FR_FR: [5, 5, 7, 5, 6, 7, 4, 8],
};
const fieldSkills = 'estimate frac_terms coordinates perimeter area volume chart average'.split(' ');

const shopTopics = ['money_to_100', 'measurement_units_intro', 'decimal_money_context',
  'unit_conversion_context', 'price_comparison', 'profit_margin_intro', 'scale_recipe', 'advanced_data_reasoning'];

function course(id, { locale, years, startAge = 4, rows, shops }) {
  const titleKey = 'math.' + id;
  const stages = years.map((year, i) => ({
    ...NL_PO.stages[i], minAge: startAge + i, maxAge: startAge + i + 1,
    labelKey: 'math.' + (typeof year === 'number' ? (id === 'US_MA' ? 'grade' : 'year') : year),
    number: year === 'early' ? startAge + i : year, skills: rows[i].split(' '),
    practice: fieldSkills.filter((_, n) => fieldYears[id][n] <= i + 1),
  }));
  const objectives = [];
  // A skill has one coverage record even if it is practised across several years.
  // Reuse the game's domain and activity links, never Dutch ladder positions.
  for (const skill of new Set(stages.flatMap(s => s.skills).concat(fieldSkills))) {
    const source = NL_PO.objectives.find(o => o.gameSkills.includes(skill));
    const practice = stages.filter(s => s.skills.includes(skill) || s.practice.includes(skill)).map(s => s.id);
    const { domain, stageModes, businessModes } = source;
    objectives.push({
      id: id + '.' + skill, titleKey: 'skill.' + skill, stage: practice[0], practice,
      status: 'playable', gameSkills: [skill], domain, stageModes, businessModes,
    });
  }
  for (const [i, topic] of shopTopics.entries()) {
    const source = NL_PO.objectives.find(o => o.id.endsWith('.' + topic));
    objectives.push({ ...source, id: id + '.' + topic, stage: stages[shops[i] - 1].id });
  }
  return { id, locale, titleKey, countryKey: titleKey, countryCode: id.slice(0, 2),
    stages, domains: NL_PO.domains, objectives };
}

export const regionalPacks = Object.fromEntries(Object.entries(routes).map(([id, data]) => [id, course(id, data)]));
