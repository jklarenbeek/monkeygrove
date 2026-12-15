import { yearLabel } from './school.js';
import { phrase } from '../i18n/text.js';
import { jobs, domains, readBook } from '../expeditions/book.js';
import { settings } from '../state.js';

const p = (...text) => ['p', {}, ...text];

// Practice on expeditions and in the secondary quests, as cards for the family screen.
export function expeditionReport(profile) {
  const book = readBook(profile.expeditions);
  const rows = Object.values(book.rows);
  const t = (...args) => phrase(settings().lang, ...args);
  const tiers = profile.curriculum?.packId && profile.curriculum.packId !== 'NL_PO'
    ? [t('Basis', 'Core'), t('Extra', 'Stretch')] : ['1F', '1S'];
  const { stars, solo } = profile.groveLand || {};
  const extra = Number.isSafeInteger(stars) && stars > 0 && Number.isSafeInteger(solo) && solo >= 0 && solo <= stars
    && ['section', { class: 'card' }, ['h3', {}, t('Brugklas', 'Secondary school')],
      p(`${t('Zelfstandig / afgerond', 'Independent / finished')} · ${solo} / ${stars}`),
      p(t('Na een tip of verbetering telt de opgave als geholpen.', 'A hint or correction counts as help.'))];
  if (!rows.length) return extra;
  const labels = t(['vraag begrijpen', 'aanpak', 'uitrekenen', 'uitleg'], ['understanding', 'planning', 'calculation', 'explaining']);
  const summary = Object.entries(domains).map(([domain, name]) => ['tr', {}, ['th', { scope: 'row' }, t(...name)],
    [false, true].map((hard) => {
      const tasks = rows.filter(r => r.hard === hard && r.domain === domain);
      const sum = key => tasks.reduce((n, r) => n + r[key], 0);
      return ['td', {}, tasks.length ? sum('solo') + ' / ' + sum('done') : '—'];
    })]);
  const lessons = rows.map((r) => {
    const help = labels.flatMap((name, i) => r.support[i] ? [name + ' × ' + r.support[i]] : []);
    return p(`${t(...jobs[r.role])} · ${yearLabel(profile.curriculum, r.grade)} · ${tiers[r.hard ? 1 : 0]} · ${r.solo} / ${r.done}`,
      help.length > 0 && [['br'], t('Hulp bij ', 'Help with ') + help.join(', ')]);
  });
  return [['section', { class: 'card ex-report' }, ['h3', {}, t('Expedities', 'Expeditions')],
    p(t('Zelfstandig / afgerond. Een tip of verbetering telt als hulp. Voorlezen mag altijd. Dit is oefening, geen toetsuitslag.',
      'Independent / finished. A hint or correction counts as help. Listening is always allowed. These are practice results, not a test score.')),
    ['table', { style: 'width:100%;text-align:left' },
      ['thead', {}, ['tr', {}, [t('Domein', 'Domain'), ...tiers].map(name => ['th', {}, name])]],
      ['tbody', {}, summary]],
    ['details', {}, ['summary', {}, t('Hulp per avontuur', 'Help by adventure')], lessons]], extra];
}
