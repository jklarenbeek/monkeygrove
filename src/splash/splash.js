import { yearLabel } from '../screens/school.js';
import { character, quantity, t } from '../i18n.js';
import { localSpeech } from '../locales.js';
import { render } from '../screens/core.js';
import { say as s, button } from '../atlas/paper.js';
import { activeProfile, persistNow, settings } from '../state.js';
import { reducedMotion } from '../a11y.js';
import { audio } from '../audio.js';
import { saveGardenPrize, prizeText, gardenStory, gardenTarget } from '../atlas/seedprize.js';
import { islandDay } from '../seasons.js';
import { album, finish, invited, recordHelp } from './album.js';
import { arrows, hit, move, puzzle, route } from './pool.js';
import { classmates, king, pennants, raft, spray } from './art.js';
import './splash.css';

const jokes = [
  ['Wie heeft mijn kroon uitgebroed?!', 'Who hatched my crown?!'],
  ['Mijn nieuwe helm loopt weg!', 'My new helmet is walking off!'],
  ['Knor. Pardon. Ik bedoel… KNIP!', 'Oink. Sorry. I mean… SNAP!'],
  ['Ik hoor ineens véél beter.', 'I can hear SO much better.'],
  ['Een kat op mijn kop. Nu durf ik het water niet uit.', 'A cat on my head. Now I’m scared to get OUT.'],
  ['Wie is hier de koning? HOE? WIE?', 'Who’s the king here? WHO? WHOOO?'],
  ['Warm bad? Eén nies en het is geregeld.', 'A hot bath? One sneeze should do it.'],
  ['Geslaagd voor mijn zwemdiploma!', 'I graduated from swimming school!'],
];
const title = () => s('Operatie Plons', 'Operation Splash');
const encore = () => s('Toegift', 'Encore');
const photoTitle = () => s('Klassenfoto', 'Class photo');
const turn = index => index === 8 ? encore() : s('Ronde ', 'Round ') + (index + 1) + '/8';

function voice() {
  const lang = settings().lang;
  return localSpeech(window.speechSynthesis?.getVoices() || [], lang);
}

function classPhoto(p) {
  return `<div class="sp-party">
    <h3>${yearLabel(p.curriculum, 8)} · ${photoTitle()}</h3>
    <div class="sp-plank" aria-hidden="true">${classmates(p.avatar.creature)}</div>
    <div class="sp-tub">${king()}${spray()}</div>
    ${button('sp-chaos', s('NIET DRUKKEN', 'DO NOT PRESS'))}
    ${button('sp-continue', encore() + ' ›', 'sp-gold')}</div>`;
}

function stage(game) {
  const [a, b] = game.rafts;
  const keys = [3, 0, 2, 1].map(d =>
    `<button type="button" id="sp-d${d}" aria-label="${s(['Omhoog', 'Rechts', 'Omlaag', 'Links'][d],
      ['Up', 'Right', 'Down', 'Left'][d])}"><svg viewBox="0 0 24 24" aria-hidden="true">
      <path transform="rotate(${d * 90} 12 12)" d="M12 21V4 M4 12L12 4 20 12" fill="none" stroke="currentColor"
        stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`).join('');
  return `<div class="sp-game">
    <div class="sp-intro">
      <div class="sp-perch">${king()}</div>
      <div class="sp-clue"><strong>${turn(game.index)}</strong>
        ${voice() ? `<button id="sp-listen" aria-label="${s('Voorlezen', 'Read aloud')}">🔊</button>` : ''}
        <p>${s(...game.clue)}</p></div>
    </div>
    <div class="sp-sea">${raft(a, 0)}${raft(b, 1)}</div>
    <div class="sp-controls">
      <div class="sp-status" role="status" aria-live="polite"></div>
      <div class="sp-arrows">${keys}</div>
      <div class="sp-actions">
        <button id="sp-reset" aria-label="${s('Opnieuw', 'Restart')}">↻</button>
        <button id="sp-undo" aria-label="${s('Stap terug', 'Undo')}">↶</button>
        <span class="sp-count" aria-label="${s('Stappen', 'Moves')}"></span>
        ${button('sp-help', t('hud.hint'), 'sp-gold')}
      </div>
    </div>
  </div>`;
}

function readout(game, pair, pos, guided, moves, blocked) {
  const [a, b] = pair;
  if (hit(game, pos)) return quantity(game.proof);
  if (guided === 1) return s(...game.hint);
  if (guided === 2) {
    const d = route(game, pos)[0];
    return `${character('Mimi')} ${game.pair[0]} · ${character('Dot')} ${game.pair[1]} · ${s('Probeer', 'Try')} ${arrows[d]}`;
  }
  if (blocked) return s('Allebei aan de rand. Kies een andere pijl.', 'Both blocked. Try another arrow.');
  if (!moves && !game.index) return s('Eén pijl stuurt allebei. Laat me plonzen!', 'One arrow moves both. Dunk me!');
  if (a && b) {
    if (game.index === 8) {
      if (game.day % 4 === 1) return `${a} + ${b} = ${a + b} · ${character('Dot')} − ${character('Mimi')} = ${b - a}`;
      if (game.day % 4 === 2) return `€${a} − €${b} = €${a - b}`;
      if (game.day % 4 === 3) return a < b ? s('Mimi kiest de lange kant.', 'Mimi needs the longer side.') :
        `${a * b} ${quantity('m²')} · 2 × (${a} + ${b}) = ${2 * (a + b)} ${quantity('m')}`;
      return `${a + b} ${s('fiches', 'tokens')} · ${a * 2 + b * 5} ${s('punten', 'points')}`;
    }
    return [
      `${a} + ${b} = ${a + b} ≠ 8`,
      `2 × ${a} = ${2 * a} ≠ ${b}`,
      `${a} + ${b} = ${a + b} · ${character('Dot')} − ${character('Mimi')} = ${b - a}`,
      `€${a} − 25% = €${a * .75} ≠ €${b}`,
      a < b ? s('Mimi kiest de lange kant.', 'Mimi needs the longer side.') : `${a} × ${b} = ${a * b} ${quantity('m²')}`,
      `${a} + ${b} = ${a + b} · 2 × ${b} = ${2 * b}`,
      `${a} + ${b} + 12 = ${a + b + 12} ≠ 54`,
      `${a + b} ${s('voertuigen', 'vehicles')} · ${a * 2 + b * 3} ${s('wielen', 'wheels')}`,
    ][game.index];
  }
  if (a || b) return s('Nu tegelijk op de juiste getallen!', 'Reach both targets at once!');
  return s('Een rand of gat kan één speler stoppen.', 'An edge or gap can hold one player still.');
}

function update(root, game, history, guided, blocked = false) {
  const pos = history.at(-1), moves = history.length - 1;
  const pair = game.rafts.map((r, i) => r.pads[pos[i]]);
  root.querySelectorAll('.sp-raft').forEach((el, i) => {
    el.querySelector('strong span').textContent = pair[i] || '–';
    const piece = el.querySelector('.sp-piece');
    piece.classList.toggle('sp-landed', !!pair[i]);
    piece.style.left = (pos[i] % 3 * 100 / 3) + '%';
    piece.style.top = (Math.floor(pos[i] / 3) * 25) + '%';
    const cells = Array.from({ length: 12 }, (_, c) => {
      const value = game.rafts[i].pads[c] || (game.rafts[i].holes.includes(c) ? s('water', 'water') : s('hout', 'wood'));
      return c === pos[i] ? character(i ? 'Dot' : 'Mimi') + ' ' + value : value;
    });
    el.querySelector('.sp-deck').ariaLabel = cells.join(', ');
  });
  const status = root.querySelector('.sp-status');
  status.textContent = readout(game, pair, pos, guided, moves, blocked);
  root.querySelector('.sp-count').textContent = `👣 ${moves} · ⚡${game.par}`;
  for (const id of ['#sp-undo', '#sp-reset']) root.querySelector(id).disabled = !moves;
  root.querySelector('#sp-help').textContent = [t('hud.hint'), s('Route', 'Route'), s('Uit', 'Off')][guided];
  const next = guided === 2 && !hit(game, pos) ? route(game, pos)[0] : -1;
  for (const i of arrows.keys()) root.querySelector('#sp-d' + i).classList.toggle('sp-lit', i === next);
}

function photo(index, label, caption) {
  return `<div class="sp-photo"><div>${king(index)}</div><b>${label}</b><small>${caption}</small></div>`;
}

function gallery(book) {
  const photos = Array.from({ length: 8 }, (_, i) => {
    const n = book.best[i];
    if (!n) return `<div class="sp-lock">${i + 1}</div>`;
    const par = puzzle(i).par;
    const label = (n === par ? '⚡' : '👣') + n;
    return button('sp-level-' + i, photo(i, label, book.solo & 1 << i ?
      s('Zelf', 'Solo') : s('Met hulp', 'With help')), 'sp-card');
  });
  return `<div class="sp-album"><h3>${s('Mijn plonsfoto’s', 'My splash photos')}</h3>
    <div>${photos.join('')}</div>
    <p>${s('Tik op een foto om opnieuw te spelen. ⚡ = de kortste route.', 'Tap a photo to replay. ⚡ = shortest route.')}</p>
    ${book.best.length === 8 ? button('sp-picture', photoTitle()) : ''}
    ${button('sp-continue', book.best.length === 8 ? encore() : turn(book.best.length), 'sp-gold')}</div>`;
}

function result(game, book, moves, receipt) {
  const i = game.index, daily = i === 8, finale = i === 7;
  const guest = daily ? game.day % 8 : i;
  const best = daily ? book.dailyBest : book.best[i];
  return `<div class="sp-result">
    <div class="sp-event">
      <h3>${finale ? s('Eindfeest!', 'Class party!') : s('PLONS!', 'SPLASH!')}</h3>
      <div class="sp-bath">${king(guest)}${spray()}</div>
    </div>
    <div class="sp-score">
      <strong>${s(...jokes[guest])}</strong>
      <div class="sp-proof">${game.proof}</div>
      <p>${moves === game.par ? '⚡ ' + s('Kortste route!', 'Shortest route!') :
        `👣 ${moves} · ${s('Record', 'Best')} ${best}`}</p>
      ${receipt ? `<button id="sp-garden">${prizeText(receipt, !!receipt.bananas)}<br>🌷 ${t('garden.visit')} ›</button>` : ''}
      ${finale ? `<p>${s('8 foto’s! Nu elke dag een toegift.', '8 photos! A new encore every day.')}</p>` : ''}
      ${daily ? `<p>${s('Morgen weer een nieuwe puzzel.', 'A fresh puzzle tomorrow.')}</p>` : ''}
      <div class="sp-actions">${button('sp-retry', s('Nog eens', 'Replay'))}
        ${button('sp-next', daily ? s('Foto’s', 'Photos') : i === 6 ? s('Finale!', 'Final!') :
          finale ? photoTitle() : s('Volgende', 'Next') + ' ›', 'sp-gold')}</div>
      ${receipt ? button('sp-film', '🎬 ' + t('tale.photoTitle') + ' →\u00a0🌷') : ''}
    </div>
  </div>`;
}

function chaos(root) {
  const party = root.querySelector('.sp-party');
  const again = party.classList.toggle('sp-wet');
  root.querySelector('#sp-chaos').textContent = again ? s('Terugdraaien', 'Flip back') : s('NIET DRUKKEN', 'DO NOT PRESS');
  audio.sfx(again ? 'splash' : 'crab');
  if (again) audio.sfx('streak');
}

function listen(game, root) {
  const v = voice();
  if (!v) return;
  const speech = new SpeechSynthesisUtterance(s(...game.clue) + ' ' + root.querySelector('.sp-status').textContent);
  speech.voice = v;
  speech.lang = v.lang;
  speech.rate = .9;
  window.speechSynthesis.speak(speech);
  return speech;
}

function controls(root, act) {
  root.onclick = e => {
    const b = e.target.closest('button');
    if (b && root.contains(b) && !b.disabled) act(b.id);
  };
  root.onkeydown = e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Escape') return act(root.dataset.mode === 'album' ? 'sp-book' : 'sp-exit');
    const k = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'Backspace'].indexOf(e.key);
    if (root.dataset.mode !== 'play' || k < 0) return;
    e.preventDefault();
    if (!e.repeat) act(k === 4 ? 'sp-undo' : 'sp-d' + k);
  };
}

function save(root) {
  if (!persistNow()) root.querySelector('.sp-save').textContent = s('Alleen deze keer bewaard', 'Saved for this visit only');
}

// The album and its original banana payment share one save with the garden.
function savePhoto(p, game, moves) {
  const before = { splash: p.splash, bananas: p.bananas };
  const earned = finish(p, game.index, game.day, moves);
  if (!earned) return null;
  const { book, reward } = earned;
  const first = !!reward || book.day > album(before.splash).day;
  const prize = saveGardenPrize(p, 0, first);
  if (!prize) {
    Object.assign(p, before);
    return null;
  }
  return { book, receipt: first ? { ...prize, bananas: reward } : null };
}

function land(root, p, game, history, guided) {
  const earned = savePhoto(p, game, history.length - 1);
  root.querySelector('.sp-save').textContent = earned ? '' : t('business.save_failed');
  if (!earned) {
    history.pop();
    update(root, game, history, guided);
  }
  return earned;
}

function celebrate(dunk) {
  if (reducedMotion()) return dunk();
  audio.sfx('crab');
  return setTimeout(dunk, 580);
}

export function play(g, back) {
  const p = g.profile;
  const valid = () => invited(p) && g.profile === p && activeProfile() === p;
  if (!valid()) return;
  let game, history, guided, speech, mode, previous, receipt;
  const root = render(`<section class="sp-show">
    <header><button id="sp-exit" aria-label="${s('Kaart', 'Map')}">‹</button>
      <h2>${title()}</h2><button id="sp-book"></button></header>
    ${pennants}<div class="sp-view"></div>
    <small class="sp-save" role="alert"></small></section>`, 'sp-screen', 'fair');
  const view = root.querySelector('.sp-view');
  const live = () => root.isConnected && valid();
  function stop() {
    if (speech) window.speechSynthesis?.cancel();
    speech = null;
  }
  function show(next, html) {
    stop();
    mode = root.dataset.mode = next;
    root.querySelector('#sp-book').textContent = next === 'album' ? s('Terug', 'Back') :
      s('Foto’s ', 'Photos ') + album(p.splash).best.length + '/8';
    view.innerHTML = html;
    root.scrollTop = 0;
    root.focus({ preventScroll: true });
  }
  function start(index, resume = false) {
    const book = album(p.splash);
    if (index < 0 || index > book.best.length) return;
    if (!resume) {
      game = puzzle(index, islandDay(new Date()));
      history = [game.start];
      guided = 0;
    }
    show('play', stage(game));
    update(root, game, history, guided);
  }
  function act(id) {
    if (!live()) return;
    stop();
    const book = album(p.splash);
    if (id === 'sp-exit') return back();
    if (mode === 'dunk') return;
    if (id === 'sp-film' && mode === 'won' && receipt) return gardenStory(g, 'splash', receipt);
    if (id === 'sp-garden' && mode === 'won' && receipt) return g.atlas.openGarden(g, gardenTarget(p, receipt).seed);
    if (id === 'sp-book' || id === 'sp-next' && game.index === 8) {
      if (mode === 'album') {
        if (previous === 'party') return show('party', classPhoto(p));
        if (previous === 'won') return show('won', result(game, book, history.length - 1, receipt));
        return start(game.index, true);
      }
      previous = mode;
      return show('album', gallery(book));
    }
    if (id === 'sp-continue') return start(book.best.length);
    if (book.best.length === 8 && (id === 'sp-picture' || id === 'sp-next' && game.index === 7)) {
      return show('party', classPhoto(p));
    }
    if (mode === 'party') {
      if (id === 'sp-chaos') chaos(root);
      return;
    }
    if (mode === 'album') {
      if (id.startsWith('sp-level-')) return start(Number(id.slice(9)));
      return;
    }
    if (mode === 'won') return start(game.index + Number(id === 'sp-next'));
    if (id === 'sp-listen') {
      speech = listen(game, root);
      return;
    }
    if (id === 'sp-undo' && history.length > 1) history.pop();
    if (id === 'sp-reset') history.length = 1;
    if (id === 'sp-help') {
      guided = (guided + 1) % 3;
      recordHelp(p, game.index, game.day);
      save(root);
    }
    const dir = Number(id.slice(4));
    if (id.startsWith('sp-d') && arrows[dir]) {
      const pos = history.at(-1);
      const next = move(game, pos, dir);
      if (next === pos) return update(root, game, history, guided, true);
      history.push(next);
      if (!reducedMotion()) root.querySelectorAll('.sp-piece').forEach((el, i) => {
        if (pos[i] !== next[i]) el.animate([{ transform: 'none' }, { transform: 'translateY(-28%)' }, { transform: 'none' }], 210);
      });
      if (hit(game, next)) {
        const earned = land(root, p, game, history, guided);
        if (!earned) return;
        receipt = earned.receipt;
        g.refreshHudCounts();
        mode = root.dataset.mode = 'dunk';
        update(root, game, history, guided);
        return celebrate(() => {
          if (!live()) return;
          audio.sfx('splash');
          audio.comboTone(game.index + 1);
          show('won', result(game, earned.book, history.length - 1, receipt));
        });
      }
      audio.sfx('pop', { pitch: 1 + .07 * (history.length % 4) });
    }
    update(root, game, history, guided);
  }
  controls(root, act);
  start(album(p.splash).best.length);
}
