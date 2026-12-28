import { t as label } from '../i18n.js';
import { yearLabel } from '../screens/school.js';
import { getCreature } from '../mesh/creatures.js';
import { voxelSvg } from '../voxelsvg.js';
import { esc } from '../screens/core.js';
import { jobs, roles, lights, roundFor, stretchFor, suggestion } from './book.js';
import { island, diagram, passage } from './art.js';

const btn = (id, html, cls = '', label = '') =>
  `<button type="button" class="${cls}" data-ex="${id}"${label ? ` aria-label="${esc(label)}"` : ''}>${html}</button>`;

function bar(v, title, right = '') {
  return `<nav>${btn('back', '‹', 'ex-back', v.t('Terug', 'Back'))}<strong>${title}</strong>${right || '<span></span>'}</nav>`;
}

function lanterns(v) {
  const count = lights(v.book, v.grade).length;
  return `<div class="ex-lights" aria-label="${count} / 7">${roles.map((_, i) => `<i class="${count > i ? 'lit' : ''}"></i>`).join('')}</div>`;
}

function grades(v) {
  const { t } = v;
  return bar(v, t('Expedities', 'Expeditions')) + `<section class="ex-sheet ex-welcome">
    ${island('light', true)}<h2>${t('De zeven lichten', 'The seven lights')}</h2>
    <p>${t('Mist op zee! Help zeven dorpsgenoten de haven te verlichten voor het feest.', 'Fog at sea! Help seven neighbours light the harbour for the festival.')}</p>
    <h3>${v.registering ? t('In welke groep zit je?', 'Which school group are you in?') : t('Waar wil je oefenen?', 'Choose a practice group')}</h3>
    <div class="ex-flex">${[6, 7, 8].map(n => btn('grade' + n, yearLabel(v.profile?.curriculum, n), 'ex-gold')).join('')}</div>
    </section>`;
}

export function challenge(v, role) {
  return v.track ? v.track === 2 : stretchFor(v.book, role, v.grade, v.advanced);
}

function harbour(v) {
  const { t, grade, book } = v, draft = book.draft, won = lights(book, grade);
  const title = t('De zeven lichten', 'The seven lights');
  const tier = [t('Op maat', 'Auto'), t('Basis', 'Core'), t('Extra', 'Stretch')][v.track];
  const next = suggestion(book, grade);
  const tiles = roles.map(id => {
    const hard = challenge(v, id);
    const lit = won.includes(id), complete = roundFor(book, id, grade, hard);
    const status = (complete ? '✓ ' : '') + (hard ? t('Extra', 'Stretch') : t('Basis', 'Core'));
    const flag = id === next ? ' recommended' : '';
    return btn('job-' + id, `${island(id, lit)}<span>${t(...jobs[id])}<small>${status}</small></span>`, 'ex-job' + flag);
  }).join('');
  return bar(v, title, btn('grades', yearLabel(v.profile?.curriculum, grade), 'ex-grade'))
    + `<section class="ex-harbour">${passage(won.length)}<div class="ex-brief"><div>${lanterns(v)}<b>${won.length === 7
    ? t('De feestboot is veilig thuis!', 'The festival boat is home!')
    : t('Help de feestboot door de mist.', 'Guide the festival boat through fog.')}</b></div>
    ${btn('track', tier + ' ↻', 'ex-track', t('Kies uitdaging. ', 'Choose difficulty. ') + tier)}</div>
    ${draft && draft.grade === grade ? btn('resume', '▶ ' + t('Verder met ', 'Continue ') + t(...jobs[draft.role]), 'ex-gold ex-resume') : ''}
    <div class="ex-grid">${tiles}<div class="ex-beacon">${island('light', won.length === 7)}<b>${won.length} / 7</b></div></div></section>`;
}

function pad(v, item) {
  const { t } = v;
  const keys = '123456789.0X'.split('').map(k => btn('key' + k, k === 'X' ? '⌫' : k === '.' ? t(',', '.') : k,
    '', k === 'X' ? t('Wissen', 'Delete') : '')).join('');
  return `<div class="ex-numbers"><div class="ex-input"><output dir="ltr">…</output> ${esc(item.unit)}</div>
    <div class="ex-keys">${keys}</div>${btn('submit', t('Klaar', 'Check'), 'ex-go')}</div>`;
}

const friends = { architect: 'bunny', trade: 'redpanda', hotel: 'bunny', restaurant: 'owl', weather: 'duckling', detective: 'monkey', bridge: 'turtle' };
const art = {};
function friendOf(role) {
  const friend = friends[role];
  return art[friend] ??= voxelSvg(getCreature(friend).full);
}
function scene(role, along) {
  return `<div class="ex-host${along ? ' ex-along' : ''}" aria-hidden="true">${island(role)}<span>${friendOf(role)}</span></div>`;
}

function puzzle(v) {
  const { t, quest: q, index, line } = v;
  const item = q.stages[index];
  const entries = [...q.lines, q.question];
  const text = line < 0 ? entries.map((s, i) => i === entries.length - 1 ? `<strong>${esc(s)}</strong>` : esc(s)).join(' ')
    : `<mark>${esc(entries[line])}</mark>`;
  const story = `<div class="ex-text">${text}</div>`;
  const listen = btn('listen', '🔊', 'ex-listen', t('Lees voor', 'Listen'));
  const notebook = q.stages.slice(0, index).filter(a => a.phase === 'solve').map(a =>
    `<span>${String(a.unit === '€' && a.answer % 1 ? a.answer.toFixed(2) : a.answer).replace('.', t(',', '.'))} ${esc(a.unit)}</span>`).join(' › ');
  const action = item.options ? `<div class="ex-options">${item.options.map((x, i) =>
    btn('choice' + i, esc(x), 'ex-option')).join('')}</div>` : pad(v, item);
  const chart = q.visual ? diagram(q.visual, v.plotValue()) : '';
  return bar(v, t(...jobs[q.role]), `<b>${index + 1} / ${q.stages.length}</b>`)
    + `<div class="ex-dots">${q.stages.map((_, i) => `<i class="${i <= index ? 'on' : ''}"></i>`).join('')}</div>
    <div class="ex-desk"><div class="ex-message">${scene(q.role, index > 0)}<div class="ex-story ex-sheet">
    <div class="ex-tools">${btn('line', '📖 ' + (line < 0 ? t('Zin voor zin', 'One line') : `${line + 1}/${entries.length} ›`))}
    ${listen}${btn('hint', '💡 ' + t('Tip', 'Hint'), 'ex-hint')}</div>
    ${story}<div class="ex-chart">${chart}</div>
    ${notebook ? `<div class="ex-notes">${notebook}</div>` : ''}</div>
    </div><div class="ex-work"><div role="status" class="ex-tip" hidden></div>
    <h3>${esc(item.prompt)}</h3>${action}</div></div>`;
}

function win(v) {
  const { t, quest: q, book, grade } = v;
  const finished = lights(book, grade).length === 7;
  const next = suggestion(book, grade);
  return bar(v, t(...jobs[q.role])) + `<section class="ex-sheet ex-welcome ex-won${v.fresh ? ' ex-fresh' : ''}">
    <div class="ex-news"><div class="ex-cheer" aria-hidden="true">${island(finished ? 'light' : q.role, true)}<span>${friendOf(q.role)}</span></div>${lanterns(v)}
    <h2>${finished ? t('De feestboot legt aan!', 'The festival boat arrives!') : t('Licht aan!', 'Light up!')} +5 🍌</h2>
    <p class="ex-prize" role="status">${esc(v.prize || '')}</p>
    <p>${esc(q.result)}</p></div>
    <div class="ex-then">${btn('film', '🎬 ' + label('tale.fogTitle') + ' → 🌷')}
    ${btn('garden', '🌷 ' + label('garden.visit'))}
    ${btn('next', t('Op naar ', 'Go to ') + t(...jobs[next]) + ' ›', 'ex-go')}
    ${btn('again', v.helped ? t('Zelf proberen', 'Try on my own') : !q.stretch ? t('Extra uitdaging', 'Extra challenge') : t('Nieuwe opdracht', 'New case'))}
    ${btn('map', t('Naar de haven', 'To the harbour'))}</div></section>`;
}

export const views = { grades, harbour, puzzle, win };
