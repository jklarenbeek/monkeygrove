import { esc } from '../screens/core.js';
import { names as music } from '../chorus/story.js';
import { SKILLS } from './items.js';
import { illustration } from './art.js';
import { harbour } from './harbour.js';
import { tales, relics, names, echoes, door, coda, current } from './journey.js';

const b = (act, body, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-lt="${act}" ${attrs}>${body}</button>`;
const nl = text => `<p lang="nl">${esc(text)}</p>`;
const group = n => 'Groep ' + n;
const library = () => b('home', 'Alle boeken');
const musicButton = () => b('music', '♫ De zevende stem', 'lt-night');
const count = n => [1, 2, 4].filter(k => k & n).length;

export function frame(heading, body, badge = '') {
  return `<section class="lt-wrap">
    <header>${b('back', '‹', 'lt-night', `aria-label="Terug"`)}
    <h2>${heading}</h2><strong>${badge}</strong></header>
    <div role="alert" class="lt-error"></div>${body}</section>`;
}

function cover(tale, i, d, graph) {
  const hint = d.at === 7 ? 'Einde ' + count(d.seen) + '/3' :
    d.level ? 'Verder · ' + group(d.level) :
      'Open boek';
  const extra = graph.paths[i] & 3 ? '✧ Geheim pad' : '';
  return b('book' + i, `${illustration(i, d.at, !!d.last)}
    <span class="lt-caption"><strong>${tale.title}</strong><span>${tale.hook}</span>
    <small>${hint} ${extra}</small></span>`, 'lt-cover');
}

export function home(state, graph, grade) {
  return frame('De achtste tik', `<div class="lt-tools">
    <div class="lt-row">Groep
    ${[6, 7, 8].map(n => b('grade' + n, n, '', `aria-pressed="${grade === n}"`)).join('')}</div>
    ${b('studio', '✎ Taal oefenen', 'lt-gold')}</div>
    <p>Volg het getik. In elk boek kun je iets vinden dat in een ander boek past.</p>
    <div class="lt-covers">${tales.map((t, i) => cover(t, i, state.books[i], graph)).join('')}</div>
    <div class="lt-row">${graph.coda ? b('coda', 'De achtste deur', 'lt-gold') : ''}
    ${musicButton()}</div>
    <small>Je groep geldt voor nieuwe boeken en oefenvragen. Elk boek onthoudt waar je bent.</small>`,
  graph.gifts.filter(Boolean).length + '/3');
}

export function studio(state, grade) {
  const resume = current(state, -1);
  const rows = Object.entries(SKILLS).map(([id, name]) => {
    const k = state.skills[id];
    return b('skill-' + id, `${name[0]}<small>${k.n ? k.solo + ' / ' + k.n : 'Nieuw'}</small>`);
  });
  return frame('Taal oefenen', `<div class="lt-paper">
    ${resume ? b('resume', '▶ Verder met ' + SKILLS[resume.skillId][0] +
      ' · ' + group(state.practice.level), 'lt-gold') : ''}
    <p>Speel een mix op jouw niveau of kies een onderwerp. Je ziet hoeveel raadsels je zonder hulp oploste.</p>
    ${b('mix', 'Verras me', 'lt-mint')}
    ${b('skill-harbour', 'Waar vertrekt de feestboot? · ' + group(8))}
    <div class="lt-skills">${rows.join('')}</div>
    ${resume && !state.practice.solved ? `<small>Een nieuw raadsel vervangt je open oefenvraag.</small>` : ''}
    </div>`, group(grade));
}

function writing(tale) {
  return `<details><summary>✎ Vertel verder</summary>
    ${nl(tale.tell)}
    <label>Praat samen of schrijf hier. Je tekst verdwijnt zodra je verdergaat.
    <textarea rows="4" lang="nl" autocomplete="off" spellcheck="false" maxlength="1200"></textarea></label>
    ${nl('Lees het hardop. Zijn de zinnen duidelijk? Controleer je hoofdletters, werkwoorden en leestekens.')}</details>`;
}

function finish(tale, d, graph, i, grade) {
  const e = tale.endings[d.last - 1];
  return `<div class="lt-paper"><strong>✧ ${relics[i]} · ${count(d.seen)}/3 eindes</strong>
    ${nl(e.text)}
    <div class="lt-callout">${nl(e.gift)}
    ${names[i]} kan nu op bezoek in beide andere boeken. Ook open · ${music[i + 2][0]}</div>
    ${graph.coda ? b('coda', 'Open de achtste deur', 'lt-gold') : ''}
    ${writing(tale)}
    ${b('home', 'Volg het getik naar een ander boek', 'lt-mint')}
    <div class="lt-row">${b('choose', 'Ander einde')}
    ${b('replay', 'Opnieuw · ' + group(grade))}</div>${musicButton()}</div>`;
}

function finale(tale, d, graph, i) {
  const mask = graph.paths[i], hidden = d.at === 4;
  const open = hidden && (mask & 3);
  const keys = tale.gates.filter((_, n) => !door(mask, n + 1));
  const choices = tale.endings.map((e, n) => {
    if (!door(mask, n)) return '';
    if (hidden && n) return '';
    return b('end' + n, (d.seen & (1 << n) ? '✓ ' : '') + e.label, n ? 'lt-mint' : '');
  });
  return `<div class="lt-paper">
    <strong>Hoe loopt het af?</strong>
    ${open ? echoes(graph, i).map(nl).join('') + b('secret', 'Volg het geheime pad', 'lt-gold') : ''}
    ${choices.join('')}
    ${!keys.length ? '' : `<div class="lt-callout">
      Sleutels voor andere eindes
      ${keys.map(key => `<small>✧ ${key}</small>`).join('')}</div>`}
    ${library()}</div>`;
}

function controls(q) {
  if (q.options) return q.options.map((a, n) => b('opt' + n, esc(a), '', 'lang="nl"')).join('');
  const input = q.parts ?
    `<output class="lt-built" lang="nl"></output><div class="lt-row" lang="nl">
      ${q.parts.map((a, n) => b('tile' + n, esc(a), '', 'aria-pressed="false"')).join('')}
      </div>${b('undo', '↶ Laatste weg')}` :
    `<input type="text" aria-labelledby="lt-prompt" maxlength="140" autocomplete="off" lang="nl"
       autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Typ hier">`;
  return `<form>${input}<button type="submit" class="lt-gold">Controleer</button></form>`;
}

export function feedback(q, d, msg = '') {
  if (!d.help) return esc(msg);
  const example = d.misses >= (q.scaffold === 0 ? 1 : 2);
  return `<span lang="nl">${esc(msg || q.hint)}${example ? `<br>Probeer eens <b>${esc(q.answer)}</b>` : ''}</span>`;
}

function task(q, d, voice) {
  const next = q.page ? 'Lees verder' : 'Volgende oefening';
  return `<div class="lt-paper lt-task">
    <small>${SKILLS[q.skillId][0]} ${voice ? b('speak', '▷ Lees voor') : ''}</small>
    <strong id="lt-prompt" lang="nl">${esc(q.prompt)}</strong>
    ${d.solved ? `<div class="lt-callout" role="status" tabindex="-1">
      <strong lang="nl">✓ ${esc(q.answer)}</strong>${nl(q.why)}</div>
      ${q.page ? nl(q.page.reveal) : ''}${q.tell ? writing(q) : ''}
      ${q.step === harbour.length - 1 ? b('studio', 'Klaar · Naar oefenen', 'lt-gold') :
    b('next', next + ' ›', 'lt-gold') + (q.page ? '' : b('studio', 'Andere vaardigheid'))}` :
    `${controls(q)}<div class="lt-row">${b('hint', 'Een hint')}
      <div class="lt-hint" role="status">${feedback(q, d)}</div></div>`}
    </div>`;
}

export function reading(state, graph, i, q, grade, voice) {
  if (q?.sources) {
    const texts = q.sources.map(([head, body]) => `<div><strong lang="nl">${esc(head)}</strong>${nl(body)}</div>`);
    return frame(q.step < 7 ? 'De feestboot' : 'Het dorpshotel',
      `<div class="lt-spread"><article class="lt-paper">${texts.join('')}</article>
        ${task(q, state.practice, voice)}</div>`, (q.step + 1) + '/' + harbour.length);
  }
  if (i < 0) return frame('Taal oefenen', task(q, state.practice, voice), group(q.grade));
  const d = state.books[i], tale = tales[i];
  const step = d.at < 4 ? 'Blad ' + (d.at + 1) + '/4' :
    d.at === 5 ? 'Geheim pad' : 'Slot';
  const intro = `<article class="lt-leaf">${illustration(i, d.at, d.solved || d.at === 7)}
    <small>${step} · ${group(d.level)}</small>
    ${d.at === 5 ? echoes(graph, i).map(nl).join('') : ''}
    ${q ? nl(q.page.text) : ''}
    </article>`;
  const body = q ? task(q, d, voice) : d.at === 7 ? finish(tale, d, graph, i, grade) : finale(tale, d, graph, i);
  return frame(tale.title, `<div class="lt-spread">${intro}${body}</div>`, '✧');
}

export function lastDoor(graph) {
  return frame('De achtste deur', `<div class="lt-paper">
    <div class="lt-triptych">${tales.map((_, i) => illustration(i, 7, true)).join('')}</div>
    ${coda(graph).map(nl).join('')}
    ${graph.coda === 2 ? b('song', '♫ Speel mijn lied', 'lt-gold') : ''}
    <small>Kies in één boek een ander einde om de wijzer te verzetten.</small>
    <div class="lt-row">${library()}${musicButton()}</div></div>`, '3/3');
}
