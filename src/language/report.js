import { say as s } from '../atlas/paper.js';
import { readLanguage } from './state.js';
import { SKILLS } from './items.js';

export function languageReport(raw) {
  const { skills, books, log } = readLanguage(raw);
  if (!log.length) return '';
  const count = books.filter(b => b.last).length;
  const rows = Object.entries(skills).filter(([, k]) => k.n).map(([id, k]) =>
    `<p><b>${s(...SKILLS[id])}</b> · ${k.solo} ${s('zelfstandig', 'independent')} · ${k.n - k.solo} ${s('met hulp', 'assisted')}</p>`);
  return `<section class="card family-summary">
    <h3>${s('Nederlands', 'Dutch')} · ${count}/3 ${s('verhalen', 'stories')}</h3>
    <p>${s('Laatste oefengroep', 'Last practice group')} ${log.at(-1).grade}</p>
    <details><summary class="btn soft">${s('Taal per vaardigheid', 'Language by skill')}</summary>
    ${rows.join('')}
    <p>${s('Elk afgerond raadsel telt één keer. Een hint of herkansing telt als hulp. Deze oefengegevens geven geen schooladvies.',
      'Each completed puzzle counts once. Hints and retries count as help. These are practice results only.')}</p>
    </details></section>`;
}
