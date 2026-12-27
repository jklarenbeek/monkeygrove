import { localSpeech } from '../locales.js';
import { playerCourse } from '../language/curricula.js';
import { render, closeScreen } from '../screens/core.js';
import { say as s } from '../atlas/paper.js';
import { activeProfile, settings, persistNow } from '../state.js';
import { reducedMotion } from '../a11y.js';
import { audio } from '../audio.js';
import { story, keep } from './book.js';
import { t } from '../i18n.js';
import { prizeText } from '../atlas/seedprize.js';
import { loadActivity } from '../scenes/load.js';
import { original } from '../music/recordings.js';
import { saveMusic } from '../music/prize.js';
import { puzzle, accepts, length, melody } from './games.js';
import { names, instruments, line, prologue } from './story.js';
import { guide, question } from './words.js';
import { button, menu, controls, drawDoors } from './panel.js';
import { marker, soundtrack, unit, span } from './music.js';
import { theatre } from './theatre.js';
import './chorus.css';

const stage = game => canvas => theatre(canvas, game.canvas.dataset, reducedMotion());

function shell(title, top, content) {
  return `<section class="mc-game"><div class="mc-pier"><header>
    ${button('back', '‹', '', `aria-label="${s('Terug', 'Back')}"`)}
    <h2>${title}</h2>${top}</header>
    <canvas width="320" height="126" aria-hidden="true"></canvas></div>
    <div class="mc-deck">${content}</div></section>`;
}

function view(q, book, voice) {
  const spoken = voice ? button('read', '🔊', '', `aria-label="${s('Lees voor', 'Read aloud')}"`) : '';
  const undo = [0, 1, 4].includes(q.id) ? button('undo', '↶', '', `aria-label="${s('Terug', 'Undo')}"`) : '';
  return shell(s(...names[q.id]), button('help', s('Hulp', 'Help')), `
    <p class="mc-clue">${line(s, q.id, book.clues, false, book.memories)}</p>
    <div class="mc-row"><p class="mc-action">${question(s, q)}</p>${spoken}</div>
    <div class="mc-panel"></div>
    <div class="mc-progress" aria-hidden="true"><div style="width:0"></div></div>
    <p class="mc-note" role="status"></p>
    <div class="mc-row">${undo}${button('listen', '▶ ' + s('Luister', 'Listen'), 'mc-action')}
      ${button('check', q.id === 1 ? s('Laat Kiki lopen', 'Send Kiki') :
    q.id === 6 ? s('Bewaar lied', 'Save song') : s('Klaar', 'Done'), 'mc-action mc-primary')}</div>`);
}

function ending(q, book, prize) {
  const gift = prize ? `<p class="mc-prize" role="status">${prizeText(prize)}</p>` : '';
  const plant = prize?.seed != null ? button('plant', '🌱 ' + t('result.plant'), 'mc-action') : '';
  const reveal = q.id === 6 ? `<p>${s('“Mijn kleintje zit in die schelp”, snikt de koning. “Ik stal de muziek om haar te wekken.”',
    '“My little one is in that shell,” sobs the king. “I stole the music to wake her.”')}</p>` : '';
  return shell(s(...instruments[q.id]), `<span class="mc-count">${book.found}/7</span>`, `
    ${gift}${reveal}<p role="status">${line(s, q.id, book.clues, true, book.memories)}</p>
    ${q.id === 6 ? `<p class="mc-clue">${s('Je lied klinkt nu ook op het hoofdeiland.', 'Your song now plays on the main island too.')}</p>` : ''}
    <div class="mc-row">${button('listen', '▶ ' + s('Luister', 'Listen'), 'mc-action')}
    ${button('next', s('Verder', 'Continue'), 'mc-action mc-primary')}</div>${plant}`);
}

function edit(q, v) {
  const a = q.input;
  if (q.id === 0 || q.id === 4) {
    const limit = q.id === 0 ? q.pattern.length - q.given : q.right.length;
    if (a.length === limit) a.pop();
    a.push(v);
    if (!q.id) q.singer = v;
    return !q.id ? v * 2 : v;
  }
  if (q.id === 1) {
    if (length(a) + Math.abs(v) > 8) return null;
    a.push(v);
    return v;
  }
  if (q.id === 3) {
    if (a.includes(v)) a.splice(a.indexOf(v), 1);
    else a.push(v);
    return v % 5;
  }
  if (q.id === 6) {
    a[v] = a[v] === 4 ? -1 : a[v] + 1;
    return a[v];
  }
  q.input = [v];
  return v % 5;
}

function response(q) {
  if (q.id === 1) {
    if (length(q.input) < 8) return s('Er zit nog een gat in de brug.', 'There is a gap in the bridge.');
    return q.level === 0 ? s('Kies ook een noot die klinkt.', 'Add a note that makes a sound.') : question(s, q);
  }
  if (q.id === 3) return q.input.length > q.answer ? s('Tik een stuk weg.', 'Tap a slice to remove it.') : s('Er is meer over.', 'There are more slices left.');
  if (q.id === 5 && q.input.length && q.input[0] !== q.answer) return q.input[0] > q.answer ?
    s('De trein tikt minder vaak.', 'There are fewer ticks.') : s('De trein tikt vaker.', 'There are more ticks.');
  return guide(s, q);
}

export function chorus(game, back) {
  const { profile, mode, flowToken } = game, course = playerCourse(settings().lang, profile.language);
  const root = render('', 'mc-screen', 'stage');
  const get = selector => root.querySelector(selector);
  const local = localSpeech(window.speechSynthesis?.getVoices() || [], settings().lang);
  let book, source, q, draw, won, prize, frame, sound, speaking;
  const valid = () => root.isConnected && game.flowToken === flowToken && game.profile === profile && game.mode === mode && activeProfile() === profile;
  function stop() {
    cancelAnimationFrame(frame);
    frame = null;
    sound?.stop();
    sound = null;
    if (speaking) window.speechSynthesis.cancel();
    speaking = false;
    const listen = get('[data-song-act=listen]');
    if (listen) listen.textContent = '▶ ' + s('Luister', 'Listen');
    get('.mc-lit')?.classList.remove('mc-lit');
    if (get('.mc-progress div')) get('.mc-progress div').style.width = '0';
    if (q && draw) draw(q, -1, won);
  }
  function show() {
    stop();
    source = profile.chorus;
    book = story(profile);
    audio.overlay(q ? 'quiet' : 'stage');
    const title = s('De zevende stem', 'The seventh voice');
    root.innerHTML = !q ? shell(title, `<span class="mc-count">${book.found}/7</span>`,
      `<p>${prologue(s, book)}</p><div class="mc-list">${menu(book)}</div>
      ${course ? button('tales', '📖 ' + s('De achtste tik · Taal', 'The Eighth Tick · English'), 'mc-primary') : ''}`) :
      won ? ending(q, book, prize) : view(q, book, local);
    drawDoors(root, stage(game));
    draw = stage(game)(get('canvas'));
    draw(q || { id: 7 }, -1, won);
    if (q && !won) get('.mc-panel').innerHTML = controls(q);
    focus(root);
  }
  function listen() {
    sound = soundtrack(q, book.album, won);
    playback({ q, won, sound, get, draw, valid, stop }, tick => { frame = requestAnimationFrame(tick); });
  }
  const refresh = (message = '') => redraw(get, q, draw, message);
  function act(key) {
    if (!valid()) { stop(); if (root.isConnected) closeScreen(); return; }
    const playing = !!frame;
    stop();
    if (key === 'tales' && !q && course) return import('../language/language.js').then(({ language }) => {
      if (valid() && !q && playerCourse(settings().lang, profile.language) === course) language(game, () => chorus(game, back), true);
    });
    if (key === 'back' || key === 'next') {
      if (!q) return back();
      q = null;
      won = false;
      prize = null;
      return show();
    }
    if (key.startsWith('open-')) {
      const i = Number(key.slice(5));
      if (!book.open[i]) return;
      q = puzzle(i, profile.curriculum.groep || 3, book.album);
      return show();
    }
    if (key === 'listen') { if (!playing) listen(); return; }
    if (key === 'plant' && won && prize?.seed != null) {
      const gift = prize;
      return loadActivity(import('../atlas/map.js'), () => valid() && prize === gift)
        .then(atlas => atlas?.openGarden(game, gift.seed + 1, mode === 'title' ? () => chorus(game, back) : undefined));
    }
    if (!q || won) return;
    if (key === 'read' && local) {
      speaking = true;
      speak(local, q, get('.mc-note').textContent);
    }
    if (key === 'help') { q.helped = true; refresh(guide(s, q)); }
    if (key === 'undo') { q.input.pop(); refresh(); }
    if (key.startsWith('key-')) {
      const v = edit(q, Number(key.slice(4)));
      if (v == null) return refresh(s('Te lang. Haal een plank weg of kies een kortere.', 'Too long. Remove a plank or choose a shorter one.'));
      sound = soundtrack(q, book.album, false, v);
      refresh();
      get(`[data-song-act="${key}"]`)?.focus({ preventScroll: true });
    }
    if (key === 'check') {
      if (!accepts(q)) { q.helped = true; return refresh(response(q)); }
      const save = () => {
        const earn = q.id !== 6 ||
          (original(profile.chorus, book.album.tune, q.input, 6) && q.input.join() !== melody.join());
        const result = saveMusic(profile, earn, persistNow);
        prize = result?.prize;
        return !!result;
      };
      if (!keep(profile, source, q.id, q.input, save, q.helped)) {
        refresh(t('garden.reward_error'));
        const retry = get('[data-song-act=check]');
        retry.dataset.initial ??= retry.textContent;
        retry.textContent = t('result.retry');
        retry.focus();
        return;
      }
      game.refreshHudCounts();
      audio.signature(profile.chorus);
      won = true;
      show();
      listen();
    }
  }
  bind(root, act);
  show();
}

function playback({ q, won, sound, get, draw, valid, stop }, schedule) {
  const dt = unit(q);
  const spanLength = won && q.id === 5 ? 4 : span(q);
  get('[data-song-act=listen]').textContent = '■ Stop';
  const progress = get('.mc-progress div');
  let previous = -1;
  function tick() {
    if (!valid()) return stop();
    const u = Math.max(0, sound.elapsed() / dt);
    if (u >= spanLength) return stop();
    const i = Math.floor(u);
    if (previous !== i) {
      previous = i;
      if (q.id === 0) q.singer = q.pattern[i];
      get('.mc-lit')?.classList.remove('mc-lit');
      get(`[data-tick="${marker(q, i)}"]`)?.classList.add('mc-lit');
      if (q.id === 5 && !won) get('.mc-note').textContent = String(i + 1);
    }
    if (progress) progress.style.width = 100 * u / spanLength + '%';
    draw(q, u, won && q.id !== 1);
    schedule(tick);
  }
  tick();
}

function redraw(get, q, draw, message) {
  get('.mc-panel').innerHTML = controls(q);
  get('.mc-note').textContent = message;
  const retry = get('[data-song-act=check][data-initial]');
  if (retry) retry.textContent = retry.dataset.initial;
  draw(q);
}

function focus(root) {
  root.scrollTop = 0;
  root.focus({ preventScroll: true });
}

function bind(root, act) {
  root.onclick = e => {
    const btn = e.target.closest('[data-song-act]');
    if (btn && !btn.disabled) act(btn.dataset.songAct);
  };
  root.onkeydown = e => {
    if (e.key === 'Escape' && !e.repeat) { e.preventDefault(); act('back'); }
  };
}

function speak(voice, q, detail) {
  const phrase = new SpeechSynthesisUtterance([question(s, q), detail].join(' '));
  phrase.voice = voice;
  phrase.lang = voice.lang;
  phrase.rate = .87;
  window.speechSynthesis.speak(phrase);
}
