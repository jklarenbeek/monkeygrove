import { esc } from '../screens/core.js';
import { names as music } from '../chorus/story.js';
import { readers } from './readers.js';
import { languagePicker } from '../langFlags.js';
import { BY, RU } from './curricula.js';
import { SKILLS } from './items.js';
import { illustration } from './art.js';
import { door } from './journey.js';

const b = (act, body, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-lt="${act}" ${attrs}>${body}</button>`;
const paragraph = text => `<p>${esc(text)}</p>`;
const schoolYear = (w, n) => w.grades?.[n] ?? n;
const year = (w, n) => w.year + ' ' + schoolYear(w, n);
const library = w => b('home', w.shelf);
const musicButton = (w, region) => (readers[region.lang] ? b('journal', w.music) : '') + b('music', readers[region.lang]?.concert || w.music, 'lt-night');
const count = n => [1, 2, 4].filter(k => k & n).length;
const label = ({ region }, id) => readers[region.lang]?.skills[id] ?? SKILLS[id][region.lang === 'nl' ? 0 : 1];
const concert = ({ region }, i) => readers[region.lang]?.music[i] ??
  music[i + 2][region.lang === 'nl' ? 0 : 1];

function frame(w, heading, body, badge = '') {
  return `<section class="lt-wrap">
    <header>${b('back', '‹', 'lt-night', `aria-label="${w.back}"`)}
    <h2>${heading}</h2><strong>${badge}</strong></header>
    <div role="alert" class="lt-error"></div>${body}</section>`;
}

function cover(w, tale, i, d, graph) {
  const hint = d.at === 7 ? w.end + ' ' + count(d.seen) + '/3' :
    d.level ? w.resume + ' · ' + year(w, d.level) : w.open;
  const extra = graph.paths[i] & 3 ? '✧ ' + w.secret : '';
  return b('book' + i, `${illustration(i, d.at, !!d.last)}
    <span class="lt-caption"><strong>${tale.title}</strong><span>${tale.hook}</span>
    <small>${hint} ${extra}</small></span>`, 'lt-cover');
}

export function home({ words: w, region, tales }, state, graph, grade) {
  const total = state.books.filter(d => d.last).length;
  const found = graph.gifts.filter(Boolean).length;
  return frame(w, w.title, `<div class="lt-tools">${languagePicker()}
    <div class="lt-row lt-years" role="group" aria-label="${w.year}"><span>${w.year}</span>
    ${region.years.map(n => b('grade' + n, schoolYear(w, n), '', `aria-pressed="${grade === n}"`)).join('')}</div>
    ${b('studio', '✎ ' + w.studio, 'lt-gold')}</div>
    <p>${w.welcome}</p>
    <div class="lt-covers">${tales.map((t, i) => cover(w, t, i, state.books[i], graph)).join('')}</div>
    ${found > total ? `<small>${w.island} · ${found}/3</small>` : ''}
    <div class="lt-row">${graph.coda ? b('coda', w.door, 'lt-gold') : ''}
    ${musicButton(w, region)}</div>
    <small>${w.yearNote}</small>`, total + '/3');
}

// A sign for each skill, for who finds a picture sooner than a word.
const SIGNS = { spell: '🔤', verb: '🏃', marks: '❗', class: '🏷️', syntax: '🧩', meaning: '💬', read: '📖', source: '🔍', order: '🧱', edit: '✏️' };
const sign = emoji => `<i aria-hidden="true">${emoji}</i>`;

export function studio(course, state, grade) {
  const { words: w } = course;
  const resume = course.current(state, -1);
  const rows = Object.keys(SKILLS).map(id => {
    const k = state.skills[id];
    return b('skill-' + id, `${sign(SIGNS[id])}${label(course, id)}<small>${k.n ? k.solo + ' / ' + k.n : w.fresh}</small>`);
  });
  return frame(w, w.studio, `<div class="lt-paper">
    <div class="lt-triptych">${[0, 1, 2].map(n => illustration(n, 1)).join('')}</div>
    ${resume ? b('resume', '▶ ' + w.continue + ' ' + label(course, resume.skillId) +
      ' · ' + year(w, state.practice.level), 'lt-gold') : ''}
    <p>${w.practice}</p>
    ${b('mix', sign('🎲') + w.mix, 'lt-mint')}
    ${b('skill-harbour', sign('🗞️') + w.source + ' · ' + year(w, course.sourcesFor(grade).level))}
    <div class="lt-skills">${rows.join('')}</div>
    ${resume && !state.practice.solved ? `<small>${w.replace}</small>` : ''}
    </div>`, year(w, grade));
}

function writing(w, tale) {
  return `<details><summary>✎ ${w.write}</summary>
    ${paragraph(tale.tell)}
    <label>${w.privacy}
    <textarea rows="4" autocomplete="off" spellcheck="false" maxlength="1200"></textarea></label>
    ${paragraph(w.review)}</details>`;
}

function finish(course, tale, d, graph, i, grade) {
  const w = course.words, e = tale.endings[d.last - 1];
  return `<div class="lt-paper"><strong>✧ ${w.relics[i]} · ${count(d.seen)}/3 ${w.endings}</strong>
    ${paragraph(e.text)}
    <div class="lt-callout">${paragraph(e.gift)}
    ${w.names[i]} ${w.visitor} · ${concert(course, i)}</div>
    ${graph.coda ? b('coda', w.unlock, 'lt-gold') : ''}
    ${writing(w, tale)}
    ${b('home', w.follow, 'lt-mint')}
    <div class="lt-row">${b('choose', w.choose)}
    ${b('replay', w.replay + ' · ' + year(w, grade))}</div>${musicButton(w, course.region)}</div>`;
}

function finale(course, tale, d, graph, i) {
  const w = course.words, mask = graph.paths[i], hidden = d.at === 4;
  const open = hidden && (mask & 3);
  const keys = tale.gates.filter((_, n) => !door(mask, n + 1));
  const choices = tale.endings.map((e, n) => {
    if (!door(mask, n) || (hidden && n)) return '';
    return b('end' + n, (d.seen & (1 << n) ? '✓ ' : '') + e.label, n ? 'lt-mint' : '');
  });
  return `<div class="lt-paper">
    <strong>${w.ending}</strong>
    ${open ? course.echoes(graph, i).map(paragraph).join('') + b('secret', w.path, 'lt-gold') : ''}
    ${choices.join('')}
    ${!keys.length ? '' : `<div class="lt-callout">
      ${w.keys}
      ${keys.map(key => `<small>✧ ${key}</small>`).join('')}</div>`}
    ${library(w)}</div>`;
}

function keyboard(lang, w) {
  const keys = letters => [...letters].map(ch => b('letter', ch)).join('');
  if (w.letters) return `<details><summary>${w.accents}</summary><div class="lt-row" data-letters>${keys(w.letters)}</div></details>`;
  if (lang === BY.locale) return `<div class="lt-row" data-letters>${keys('äöüß')}</div>`;
  if (lang !== RU.locale) return '';
  return `<details><summary>Русская клавиатура</summary><div class="lt-row" data-letters>
    ${keys('абвгдеёжзийклмнопрстуфхцчшщъыьэюя')}${b('erase', '⌫', 'lt-night', 'aria-label="Стереть букву"')}
    </div></details>`;
}

function controls(q, w, lang) {
  if (q.options) return q.options.map((a, n) => b('opt' + n, esc(a))).join('');
  const input = q.parts ?
    `<output class="lt-built"></output><div class="lt-row">
      ${q.parts.map((a, n) => b('tile' + n, esc(a), '', 'aria-pressed="false"')).join('')}
      </div>${b('undo', '↶ ' + w.undo)}` :
    `<input type="text" aria-labelledby="lt-prompt" maxlength="140" autocomplete="off" lang="${lang}"
       autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="${w.placeholder}">`;
  const letters = q.parts ? '' : keyboard(lang, w);
  return `<form>${input}${letters}<button type="submit" class="lt-gold">${w.check}</button></form>`;
}

export function feedback(w, q, d, msg = '') {
  if (!d.help) return esc(msg);
  const example = d.misses >= (q.scaffold === 0 ? 1 : 2);
  return `<span>${esc(msg || q.hint)}${example ? `<br>${w.example} <b>${esc(q.answer)}</b>` : ''}</span>`;
}

function task(course, q, d, voice) {
  const { words: w, region, harbour } = course;
  const next = q.page ? w.next : w.another;
  const lang = region.lang === 'nl' ? region.lang : region.locale;
  return `<div class="lt-paper lt-task">
    <small>${label(course, q.skillId)} ${voice ? b('speak', '▷ ' + w.speak) : ''}</small>
    <strong id="lt-prompt" lang="${lang}">${esc(q.prompt)}</strong>
    ${d.solved ? `<div class="lt-callout" role="status" tabindex="-1">
      <strong>✓ ${esc(q.answer)}</strong>${paragraph(q.why)}<small>${esc(q.goal)}${q.standard ? ' · ' + esc(q.standard) : ''}</small></div>
      ${q.page ? paragraph(q.page.reveal) : ''}${q.tell ? writing(w, q) : ''}
      ${q.step === (q.total ?? harbour.length) - 1 ? b('studio', w.done, 'lt-gold') :
    b('next', next + ' ›', 'lt-gold') + (q.page ? '' : b('studio', w.other))}` :
    `${controls(q, w, lang)}<div class="lt-row">${b('hint', w.hint)}
      <div class="lt-hint" role="status">${feedback(w, q, d)}</div></div>`}
    </div>`;
}

export function reading(course, state, graph, i, q, grade, voice) {
  const w = course.words;
  if (q?.sources) {
    const texts = q.sources.map(([head, body]) => `<div><strong>${esc(head)}</strong>${paragraph(body)}</div>`);
    return frame(w, w.cases[q.caseIndex ?? (q.step < 7 ? 0 : 1)],
      `<div class="lt-spread"><article class="lt-paper">${texts.join('')}</article>
        ${task(course, q, state.practice, voice)}</div>`, (q.step + 1) + '/' + (q.total ?? course.harbour.length));
  }
  if (i < 0) return frame(w, w.studio, task(course, q, state.practice, voice), year(w, q.grade));
  const d = state.books[i], tale = course.tales[i];
  const step = d.at < 4 ? w.page + ' ' + (d.at + 1) + '/4' : d.at === 5 ? w.secret : w.last;
  const intro = `<article class="lt-leaf">${illustration(i, d.at, d.solved || d.at === 7)}
    <small>${step} · ${year(w, d.level)}</small>
    ${d.at === 5 ? course.echoes(graph, i).map(paragraph).join('') : ''}
    ${q ? paragraph(q.page.text) : ''}
    </article>`;
  const body = q ? task(course, q, d, voice) : d.at === 7 ? finish(course, tale, d, graph, i, grade) : finale(course, tale, d, graph, i);
  return frame(w, tale.title, `<div class="lt-spread">${intro}${body}</div>`, '✧');
}

export function lastDoor(course, graph) {
  const w = course.words;
  return frame(w, w.door, `<div class="lt-paper">
    <div class="lt-triptych">${course.tales.map((_, i) => illustration(i, 7, true)).join('')}</div>
    ${course.coda(graph).map(paragraph).join('')}
    ${graph.coda === 2 ? b('song', '♫ ' + w.song, 'lt-gold') : ''}
    <small>${w.turn}</small>
    <div class="lt-row">${library(w)}${musicButton(w, course.region)}</div></div>`, '3/3');
}

export function journal(course, state, graph) {
  const { words: w, tales, region } = course;
  const r = readers[region.lang];
  const found = graph.gifts.map((n, i) => n ? paragraph(tales[i].endings[n - 1].gift) : '');
  const memories = [...w.arrivals, w.lights].filter((_, i) => graph.memories[i]);
  const rows = Object.entries(state.skills).filter(([, k]) => k.n).map(([id, k]) =>
    `<p><b>${label(course, id)}</b> · ${k.solo} ${r.alone} · ${k.n - k.solo} ${r.assisted}</p>`);
  return frame(w, w.music, `<div class="lt-paper">
    <strong>${r.guests} · ${found.filter(Boolean).length}/3</strong>
    ${found.join('')}${memories.map(paragraph).join('')}
    ${graph.album.tune ? paragraph(w.tune) + b('song', '♫ ' + w.song) : ''}
    ${graph.coda ? b('coda', w.door, 'lt-gold') : paragraph(r.unlock)}
    ${library(w)}</div>
    <div class="lt-paper" data-course="${region.id}"><strong>${r.journal}</strong>
    ${rows.length ? (state.log.length ? paragraph(r.last + schoolYear(w, state.log.at(-1).grade)) : '') + rows.join('') +
      paragraph(r.help) :
    paragraph(r.empty)}
    ${b('studio', w.studio, 'lt-mint')}</div>`);
}
