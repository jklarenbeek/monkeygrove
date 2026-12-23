// The installed game reads one gzip pack for the ladder and all school routes.
export { NL_PO } from './nl_po.js';

// Each entry: [domain, world, name (author level-of-thinking), model, legacyGroup,
// misconception[]]. world is where it is *played* (tide/garden/stump/vines/business/hub);
// legacyGroup is the engine skill that seeds it (null = cold-start, no 18-skill parent,
// per docs/04 §5). Index in this array IS the step id 0..63.
export const STEP_DATA = [
  // Band 0 — grade 1 (steps 0-7) · foundations
  ['GETALLEN',        'tide',     'Number-word sayer: rote count to 10',                 'count',        'counting',      []],
  ['GETALLEN',        'tide',     'Count objects to 5 (1:1 correspondence)',             'count',        'counting',      []],
  ['GETALLEN',        'tide',     'Subitise to 4 (see how many without counting)',       'subitise',     'counting',      []],
  ['GETALLEN',        'tide',     'Compare: more / less / same',                         'compare',      'counting',      []],
  ['GETALLEN',        'tide',     'Count to 20; count back from 10',                     'number_track', 'counting',      []],
  ['GETALLEN',        'tide',     'Part-part-whole to 5 (split a small set)',            'ten_frame',    'number_bonds',  []],
  ['GETALLEN',        'tide',     'Ordinal & position: first/second, before/after',     'sequence',     null,            []],
  ['VERBANDEN',       'hub',      'Recognise & extend a simple repeating pattern',       'pattern',      null,            []],
  // Band 1 — grade 2 (steps 8-15) · beginning number
  ['GETALLEN',        'tide',     'Subitise to 6; read numerals 0-10',                   'dot_cards',    'counting',      []],
  ['GETALLEN',        'tide',     'Number bonds / splits of 10 (make-ten facts)',        'ten_frame',    'number_bonds',  []],
  ['GETALLEN',        'tide',     'Add within 12 by counting on from the larger',        'number_line',  'add_20',        []],
  ['GETALLEN',        'tide',     'Subtract within 12 by counting back / difference',    'number_line',  'sub_20',        []],
  ['GETALLEN',        'tide',     'Compare & order numbers to 20',                       'number_track', 'counting',      []],
  ['VERHOUDINGEN',    'vines',    'Halves & quarters of a small set (share fairly)',     'grouping',     null,            []],
  ['METEN_MEETKUNDE', 'business', 'Coins to €10; make a total',                          'coins',        null,            []],
  ['VERBANDEN',       'business', 'Read a picture/bar graph; tally',                     'graph',        null,            []],
  // Band 2 — grade 3 (steps 16-23) · formal +/- to 20
  ['GETALLEN',        'tide',     'Numbers to 100: read, place on the line',             'number_line',  'add_100',       []],
  ['GETALLEN',        'tide',     'Make-ten / bridging through 10 for addition',         'ten_frame',    'add_20',        []],
  ['GETALLEN',        'tide',     'Bridging through 10 for subtraction',                 'number_line',  'sub_20',        []],
  ['GETALLEN',        'tide',     'Near-doubles & doubles',                              'double_bar',   'add_20',        []],
  ['GETALLEN',        'tide',     '+/- within 20 automatic (derived-fact fluency)',      'none',         'missing_addend', []],
  ['GETALLEN',        'tide',     'Inverse relationship + and − (fact families)',        'bar_model',    'missing_addend', []],
  ['GETALLEN',        'garden',   'Repeated addition → intro × (equal groups)',          'rows',         'tables_a',      []],
  ['GETALLEN',        'stump',    'Fair sharing → intro ÷ (deal into groups)',           'baskets',      'share',         []],
  // Band 3 — grade 4 (steps 24-31) · to 100, tables start
  ['GETALLEN',        'tide',     'Place value to 100 (tens & ones; split)',             'place_value',  'add_100',       []],
  ['GETALLEN',        'tide',     '+/- to 100 by splitting (rijgen/splitsen)',           'number_line',  'add_100',       []],
  ['GETALLEN',        'tide',     '+/- to 100 by compensating',                          'number_line',  'sub_100',       []],
  ['GETALLEN',        'garden',   'Tables ×2, ×5, ×10 (skip-count structure)',           'array',        'tables_a',      []],
  ['GETALLEN',        'garden',   '× as array; commutativity (4×6 = 6×4)',               'array',        'tables_a',      []],
  ['GETALLEN',        'garden',   'Tables ×3, ×4 via derived facts',                     'array',        'tables_b',      []],
  ['GETALLEN',        'stump',    '÷ with equal groups; ÷ as missing factor',            'baskets',      'div_facts',     []],
  ['VERHOUDINGEN',    'vines',    'Quarter of a quantity; simple ratio (recipe)',        'bar',          'frac_of_n',     []],
  // Band 4 — grade 5 (steps 32-39) · to 1.000, intro decimals
  ['GETALLEN',        'tide',     'Place value to 1.000; round to hundreds',             'place_value',  'add_100',       []],
  ['GETALLEN',        'tide',     'Column +/- to 1.000 (cijferen) with regrouping',      'column',       'add_100',       []],
  ['GETALLEN',        'tide',     'Estimate +/- and judge plausibility',                 'rounding_line', 'sub_100',      []],
  ['GETALLEN',        'garden',   'Tables 6-9 → all tables to 10 automatic (eind gr 5)', 'array',        'tables_c',      []],
  ['METEN_MEETKUNDE', 'business', 'Decimals in money (2 places): read, +/-',             'price',        null,            []],
  ['GETALLEN',        'garden',   '×/÷ informal beyond 20 (chunking)',                   'array',        'mult_2digit',   []],
  ['VERHOUDINGEN',    'vines',    'Fraction as part of a whole; place 1/2, 1/4 on line', 'number_line',  'frac_magnitude', []],
  ['METEN_MEETKUNDE', 'business', 'mm/dm/km; herleiden (2 m 40 cm = 240 cm)',            'ruler',        null,            []],
  // Band 5 — grade 6 (steps 40-47) · decimals, fractions, fluency
  ['GETALLEN',        'tide',     'Numbers to ±100.000; order & round',                  'place_value',  'big_numbers',   []],
  ['GETALLEN',        'garden',   'Tables to 10 — maintenance / retention',              'array',        'tables_mix',    []],
  ['GETALLEN',        'stump',    'Efficient ×/÷ with remainder; interpret the rest',    'baskets',      'div_remainder', ['remainder_ignored']],
  ['GETALLEN',        'stump',    'Inverse ×/÷ as a check (missing factor)',             'bar',          'missing_factor', []],
  ['GETALLEN',        'business', 'Decimals to 2 places: meaning, compare (0,4 vs 0,12)', 'place_value', 'dec_compare',   ['decimal_length_bias']],
  ['VERHOUDINGEN',    'vines',    'Fraction notation: teller/noemer; named on the line', 'number_line',  'frac_magnitude', []],
  ['VERHOUDINGEN',    'vines',    'Compare fractions (1/8 vs 1/4 trap); equivalence',    'pie',          'frac_compare',  ['whole_number_bias']],
  ['VERHOUDINGEN',    'vines',    'Fraction of a quantity (2/3 of 300); 1/4 = 25%',      'bar',          'frac_of_n',     []],
  // Band 6 — grade 7 (steps 48-55) · refinement, %, scale
  ['GETALLEN',        'tide',     'Numbers to ±1 miljoen; decimals to 2 places',         'place_value',  'big_numbers',   []],
  ['GETALLEN',        'tide',     'Efficient all four operations; estimate & check',     'mixed',        null,            []],
  ['VERHOUDINGEN',    'business', 'Fraction ↔ decimal (1/5 = 0,2); simplify (9/12=3/4)', 'number_line',  'frac_dec_pct',  []],
  ['VERHOUDINGEN',    'vines',    'Equivalent fractions, self-generated',                'number_line',  'frac_equiv',    []],
  ['VERHOUDINGEN',    'business', 'Percent basics (25%, 50%); % of a quantity',          'bar',          'percent_of',    []],
  ['VERHOUDINGEN',    'business', 'Discount problem (25% off €80 = €60)',                'price',        'percent_of',    []],
  ['VERHOUDINGEN',    'business', 'Scale notation (1:100 → real length)',                'scale',        'scale',         []],
  ['METEN_MEETKUNDE', 'business', 'Area/perimeter reasoning; line graph from a table',   'grid',         null,            []],
  // Band 7 — grade 8 (steps 56-63) · integration, 1S, VO-ready
  ['GETALLEN',        'tide',     'Numbers to millions/billions; decimals to thousandths', 'place_value', 'big_numbers',  []],
  ['GETALLEN',        'business', '+/- decimals fluently (align comma; reason zeros)',   'column',       'dec_addsub',    ['comma_misalign']],
  ['GETALLEN',        'business', '×/÷ by 10/100/1000; ×/÷ decimals',                    'place_value',  'dec_muldiv',    ['comma_misalign']],
  ['GETALLEN',        'tide',     'Order of operations & brackets (4 + 5×6)',            'expression',   null,            []],
  ['VERHOUDINGEN',    'vines',    'Fractions +/- unlike denominators (gelijknamig)',     'bar',          null,            ['add_tops_bottoms']],
  ['VERHOUDINGEN',    'vines',    'Fraction × and ÷ (by whole or fraction)',             'area',         null,            []],
  ['VERHOUDINGEN',    'business', 'Percent advanced: 1%-rule, >100%, back-calculate',    'business',     'percent_adv',   []],
  ['VERHOUDINGEN',    'business', 'Scale calculation; derived quantities; data critique', 'graph',       'scale',         []],
];

const start = 'counting';
const bonds = 'number_bonds counting';
const first = 'add_20 sub_20 missing_addend';
const second = 'add_100 sub_100 tables_a share';
const preschool = ['early', 'early', 1, 2, 3, 4, 5, 6];

export const routes = {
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
export const fieldYears = {
  // estimate, fraction terms, coordinates, perimeter, area, volume, charts, mean
  GB_ENG: [4, 4, 5, 4, 5, 6, 3, 7], US_MA: [5, 5, 7, 5, 5, 7, 4, 8],
  NZ_NZ: [4, 4, 5, 4, 5, 6, 3, 7], DE_BY: [5, 7, 6, 6, 6, 8, 4, 8],
  RU_RU: [5, 5, 7, 4, 5, 7, 5, 7], ES_ES: [5, 5, 7, 5, 6, 7, 4, 7],
  PT_PT: [5, 4, 7, 5, 5, 6, 4, 7], FR_FR: [5, 5, 7, 5, 6, 7, 4, 8],
};
