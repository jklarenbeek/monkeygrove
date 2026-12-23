// School sequences for the arithmetic that the engine can actually serve.
// See docs/regional-maths.md for sources and the boundary of each programme.
// Rows are school years, in order. A repeated skill is deliberate consolidation.
// Lead with representative check questions, then include supporting practice.
// Shops list the first year for money, measures, change, conversions, prices,
// profit, recipe scaling and charts (in the order of shopTopics below).
import { NL_PO } from './nl_po.js';
import { routes, fieldYears } from './sequences.js';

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
