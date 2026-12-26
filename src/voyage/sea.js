import { story } from '../chorus/book.js';
import { audio } from '../audio.js';
import { change } from './book.js';
import { sky, icon } from './sky.js';
import { card, grid, button, panel, ask, award, receipt, bar } from './ui.js';
import { maths, topics } from './field.js';
import { languageQuestion } from './practice.js';
import { eligibleSkillIds } from '../curriculum/placement.js';
import { skillSupportsKind } from '../mathengine.js';

const endings = (w, i) => w['e' + i].split('~');
const name = (w, i) => icon(i) + ' ' + w['t' + i];

export function chart(ctx, back) {
  const { w, p, course } = ctx;
  const { sea, gifts, album } = story(p);
  const home = () => chart(ctx, back);
  const actions = {};
  const cards = sea.islands.map((island, i) => {
    const { open, step, last, seen, required, secret } = island;
    const hint = !open ? w.unlock + ' · ' + required.map(j => icon(j)).join(' ') :
      (step ? '▶ ' + (step + 1) + '/5 ' : '') + (last ? '⭐ ' + seen.toString(2).replaceAll('0', '').length + '/3' : '') + (secret ? ' 🗝️' : '');
    actions['vz-book' + i] = () => chapter(ctx, i, home);
    return `<button id="vz-book${i}" class="${!open ? 'at-dim' : last ? 'at-mint' : 'at-gold'}" ${open ? '' : 'disabled'}>
      <i aria-hidden="true">${icon(i)}</i><span>${w['t' + i]}<small>${hint || w.begin}</small></span></button>`;
  });
  const links = [...course.tales.map(t => t.title), w.concert].map((title, i) =>
    `<p>${(i === 3 ? album.tune : gifts[i]) ? '⭐' : '◇'} ${title} ⇄ ${i === 3 ? icon(6) + icon(7) : icon(i * 2) + icon(i * 2 + 1)}</p>`);
  panel(w.graph, card(bar(sea.islands.filter(v => v.last).length, 8)) + '<div class="at-list at-cards">' + cards.join('') + '</div>' +
    card('🗝️ ' + w.return + links.join('')), actions, back);
}

function chapter(ctx, i, back) {
  const { p, w, rng, course, grade } = ctx;
  const graph = story(p), { islands } = graph.sea;
  const island = islands[i];
  if (!island.open) return back();
  const progress = { ...ctx, advance: () => change(p.voyage, island, i) };
  const next = () => chapter(ctx, i, back);
  const title = name(w, i);
  const lead = sky(i) + bar(island.step + 1, 5);
  if (!island.step) {
    const options = w['clue' + i]?.split('~') || [
      ['🍞', '🔑', '🕰️'], ['🧂', '🌶️', '🍯'], ['⬆️', '⬇️', '➡️'], ['🎈', '🚲', '🛶'],
      null, ['🌊', '🌌', '🪨'], ['❄️', '🔥', '🌺'],
    ][i];
    const j = graph.sea.recent.find(index => index !== i);
    const echo = j === undefined ? '' : card(`<small>${w.echo} · ${icon(j)}</small><p>${endings(w, j)[islands[j].last * 2 - 1]}</p>`);
    ask(progress, { title, body: lead + echo + card(w['a' + i]), options, answer: options[0],
      hint: w.track, why: options[0] + ' ✓' }, next, back);
  } else if (island.step === 1) {
    const allowed = eligibleSkillIds(p.curriculum).filter(id => skillSupportsKind(id, 'fetch'));
    const field = topics.filter(id => allowed.includes(id));
    const skill = field[i % field.length] || rng.pick(allowed) || 'add_20';
    maths(progress, skill, next, back, card(w['b' + i]));
  } else if (island.step === 2) {
    const skill = ['spell', 'verb', 'marks', 'syntax', 'meaning', 'read', 'source', 'edit'][i];
    const q = rng.pick(course.bank.filter(q => q.level === grade && q.skillId === skill && !q.parts));
    languageQuestion(progress, q, next, back, lead);
  } else if (island.step === 3) melody(progress, i, graph, back);
  else finale(ctx, i, island, back);
}

export function pattern(i, graph) {
  const last = graph.sea.islands.map(v => v.last);
  if (i === 7) return last.slice(0, 7).map(n => n - 1);
  const notes = graph.album.tune?.filter(n => n >= 0);
  return [i % 3, (i + (graph.gifts[i % 3] || 1)) % 3, last[i ^ 1] % 3,
    notes?.length ? notes[i % notes.length] % 3 : (i + 2) % 3];
}

function melody(ctx, i, graph, back) {
  const { w } = ctx;
  const tune = pattern(i, graph);
  const keys = ['☀️', '🌙', '⭐'];
  const names = [w.symbolSun, w.symbolMoon, w.symbolStar];
  const play = n => audio.sfx('pick', { pitch: [0.8, 1, 1.2][n] });
  let at = 0, token = 0;
  const actions = {
    'vz-hear': () => {
      const current = ++token;
      tune.forEach((note, j) => setTimeout(() => {
        if (root.isConnected && current === token) play(note);
      }, 360 * j));
    },
  };
  const keysHtml = keys.map((key, j) => {
    actions['vz-note' + j] = () => {
      token++;
      play(j);
      const good = j === tune[at];
      at = good ? at + 1 : 0;
      if (at === tune.length) {
        const voyage = ctx.advance();
        if (voyage) award(ctx, { voyage }, false, prize => finale(ctx, i, story(ctx.p).sea.islands[i], back, prize), back);
        return;
      }
      draw(good ? '' : w.againMusic);
    };
    return button('vz-note' + j, `<span>${key}</span><small>${names[j]}</small>`, 'at-gold');
  }).join('');
  const root = panel(name(w, i), sky(i) + card(`<p>${w.music}</p><div class="vz-path"></div><p id="vz-note-cue" role="status"></p>`) +
    '<div class="at-answers">' + keysHtml + '</div>' + button('vz-hear', '♫ ' + w.hear), actions, back);
  function draw(message = '') {
    root.querySelector('.vz-path').innerHTML = tune.map((n, j) =>
      j < at ? '<span class="vz-note-done">✓</span>' : j === at ? '<b aria-current="step">' + keys[n] + '</b>' : `<span>${keys[n]}</span>`).join('');
    const note = tune[at];
    root.querySelector('#vz-note-cue').textContent = [message, `${w.nextSymbol}: ${names[note]} ${keys[note]} · ${at + 1}/${tune.length}`].filter(Boolean).join(' ');
    keys.forEach((_, j) => {
      const key = root.querySelector('#vz-note' + j);
      key.classList.toggle('at-mint', j === note);
      key.classList.toggle('at-gold', j !== note);
    });
  }
  draw();
}

function finale(ctx, i, island, back, music) {
  const { w, p, course } = ctx;
  const lines = endings(w, i);
  const actions = {};
  const towards = i < 6 ? course.tales[i >> 1].title : w.concert;
  const choices = [1, 2, 3].map(n => {
    if (n === 3 && !island.secret) {
      const keys = [...w.keys.split('~'), ...course.tales.map(t => t.title), w.concert];
      return card('🔒 ' + w.unlock + ' · ' + keys[[4, 5, 0, 6, 1, 2, 3, 7][i]] + ' / ' + icon(i === 7 ? 7 : i ^ 1));
    }
    const id = 'vz-end' + n;
    actions[id] = () => {
      const voyage = change(p.voyage, island, i, n);
      if (!voyage) return;
      award(ctx, { voyage }, true, prize => {
        audio.sfx('chest');
        receipt(ctx, name(w, i), sky(i) + card(lines[n * 2 - 1]) + card('🗝️ ' + w.return + ' · ' + towards) +
          button('vz-finish', w.graph, 'at-gold'), { 'vz-finish': back }, back, prize);
      }, back, 0);
    };
    return button(id, (island.seen & (1 << (n - 1)) ? '✓ ' : '') + lines[n * 2 - 2], n === 3 ? 'at-gold' : '');
  });
  panel(w.choose, (music ? '<div class="vz-prize" role="status"><span>♫ ✓ 🍌 +1</span></div>' : '') + sky(i) + card(w['b' + i]) + grid(choices.slice(0, 2).join('')) +
    (island.secret ? card('🗝️ ' + w.secret + ' · ' + w['s' + i]) : '') + choices[2], actions, back);
}
