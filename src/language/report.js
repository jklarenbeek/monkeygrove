import { say as s } from '../atlas/paper.js';
import { readLibrary } from './state.js';
import { t } from '../i18n.js';
import { NL, GB, MA, BY, RU, ES, PT, FR, curricula } from './curricula.js';
import { SKILLS } from './items.js';

export function languageReport(raw) {
  const { courses } = readLibrary(raw);
  return curricula.filter(c => courses[c.id]?.log.length).map(c => section(c, courses[c.id])).join('');
}

function section(region, { skills, books, log }) {
  const name = region === GB ? t('course.england') : region === ES ? s('Spaans · Spanje', 'Spanish · Spain') :
    region === PT ? s('Portugees · Portugal', 'Portuguese · Portugal') :
    region === FR ? s('Frans · Frankrijk', 'French · France') :
    region === RU ? s('Russisch · Rusland', 'Russian · Russia') :
    region === BY ? s('Duits · Beieren', 'German · Bavaria') : region === NL ? s('Nederlands', 'Dutch') :
    region === MA ? s('Amerikaans Engels · Massachusetts', 'US English · Massachusetts') : s('Engels · Nieuw-Zeeland', 'New Zealand English');
  const label = region === NL ? s('Laatste oefengroep', 'Last practice group') :
    [BY, MA, RU, ES, PT, FR].includes(region) ? s('Laatste oefenklas', 'Last practice grade') : s('Laatste oefenjaar', 'Last practice year');
  const grade = log.at(-1).grade;
  const count = books.filter(b => b.last).length;
  const rows = Object.entries(skills).filter(([, k]) => k.n).map(([id, k]) =>
    `<p><b>${s(...SKILLS[id])}</b> · ${k.solo} ${s('zelfstandig', 'independent')} · ${k.n - k.solo} ${s('met hulp', 'assisted')}</p>`);
  return `<section class="card family-summary" data-course="${region.id}">
    <h3>${name} · ${count}/3 ${s('verhalen', 'stories')}</h3>
    <p>${label} ${region.grades?.[grade] ?? grade}</p>
    <details><summary class="btn soft">${s('Taal per vaardigheid', 'Language by skill')}</summary>
    ${rows.join('')}
    <p>${s('Elk afgerond raadsel telt één keer. Een hint of herkansing telt als hulp. Deze oefengegevens geven geen schooladvies.',
      'Each completed puzzle counts once. Hints and retries count as help. These are practice results only.')}</p>
    </details></section>`;
}
