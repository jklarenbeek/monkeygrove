import { canStudyDutch } from './course.js';
import { render, closeScreen } from '../screens/core.js';
import { activeProfile, persistNow } from '../state.js';
import { schoolStage } from '../curriculum/placement.js';
import { audio } from '../audio.js';
import { Rng } from '../rng.js';
import { story } from '../chorus/book.js';
import { soundtrack } from '../chorus/music.js';
import { readLanguage } from './state.js';
import { answer, current, commit, start, practise, advance } from './journey.js';
import { home, studio, reading, feedback, lastDoor } from './views.js';
import './language.css';

function narrator() {
  let speaking = false;
  const synth = window.speechSynthesis;
  const stop = () => {
    if (speaking) synth.cancel();
    speaking = false;
  };
  const voice = () => synth?.getVoices().find(v => v.localService && /^nl([-_]|$)/i.test(v.lang));
  function read(q) {
    if (speaking) return stop();
    const local = voice();
    if (!local) return;
    const words = [q.page?.text, ...(q.sources || []).flat(), q.prompt, ...(q.options || [])].filter(Boolean).join(' ');
    const msg = new SpeechSynthesisUtterance(words);
    msg.lang = local.lang;
    msg.voice = local;
    msg.rate = .9;
    msg.onend = msg.onerror = () => { speaking = false; };
    speaking = true;
    synth.speak(msg);
  }
  return { read, stop, voice };
}

export function language(game, back, fromConcert = false) {
  if (!canStudyDutch()) return;
  const { profile, mode } = game;
  const root = render('', 'lt-screen', 'moon');
  root.lang = 'nl';
  const get = selector => root.querySelector(selector);
  const valid = () => root.isConnected && canStudyDutch() && game.profile === profile && game.mode === mode && activeProfile() === profile;
  const rng = new Rng(Date.now()), speech = narrator();
  let source = profile.language, state = readLanguage(source);
  const group = profile.curriculum?.groep || Number(schoolStage(profile.curriculum)?.split('_').at(-1)) || 6;
  let grade = state.grade || Math.min(8, Math.max(6, group));
  let view, i = -1, q, handle, song;
  const mark = () => i < 0 ? state.practice : state.books[i];
  const edit = update => {
    const result = valid() && commit(profile, source, update, persistNow);
    if (!result) {
      const error = get('.lt-error');
      error.textContent = 'Opslaan lukt niet. Controleer je opslag of herlaad dit spel.';
      error.scrollIntoView({ block: 'nearest' });
      return false;
    }
    source = state = profile.language;
    return result;
  };

  function show(next, answered = false) {
    speech.stop();
    view = next;
    if (view !== 'read') i = -1;
    q = view === 'read' && current(state, i);
    const graph = story(profile);
    audio.overlay(['bloom', 'coast', 'lanterns'][i] || 'moon');
    root.innerHTML = view === 'home' ? home(state, graph, grade) :
      view === 'studio' ? studio(state, grade) :
        view === 'coda' ? lastDoor(graph) : reading(state, graph, i, q, grade, speech.voice());
    handle = q && question({ q, get, mark, edit, i, show });
    root.scrollTop = 0;
    const target = answered && get('[role=status]') || root;
    target.focus({ preventScroll: true });
    if (answered) get('.lt-task .lt-gold').scrollIntoView({ block: 'nearest' });
  }

  function practice(skill) {
    if (edit(data => practise(data, grade, rng, Date.now(), skill))) show('read');
  }

  function openBook(n, replay = false) {
    if ((replay || !state.books[n].level) && !edit(data => start(data, n, grade, rng))) return;
    i = n;
    audio.pad(i);
    show('read');
  }

  function act(key) {
    song?.stop();
    song = null;
    if (!valid()) { speech.stop(); if (root.isConnected) closeScreen(); return; }
    if (key === 'song') {
      const { album } = story(profile);
      if (album.tune) song = soundtrack({ id: 6, input: album.tune }, album, true);
      return;
    }
    if (key === 'speak') return speech.read(q);
    speech.stop();
    if (key === 'back') {
      if (view === 'home') return back();
      return show(view === 'read' && i < 0 ? 'studio' : 'home');
    }
    if (key === 'music') {
      if (fromConcert) return back();
      const page = get('section');
      return import('../chorus/chorus.js').then(({ chorus }) => {
        if (valid() && page.isConnected) chorus(game, back);
      });
    }
    if (['studio', 'home', 'coda'].includes(key)) return show(key);
    if (key.startsWith('grade')) {
      const n = Number(key.at(-1));
      if (grade === n || !edit(data => { data.grade = n; return true; })) return;
      grade = n;
      return show('home');
    }
    if (key.startsWith('book')) return openBook(Number(key.at(-1)));
    if (key === 'replay') return openBook(i, true);
    if (key === 'mix' || key.startsWith('skill-')) return practice(key.split('-')[1]);
    if (key === 'resume') return show('read');
    if (handle && /^(hint|opt|tile|undo|submit)/.test(key)) return handle(key);
    if (i < 0 && key === 'next') return practice('next');
    if (edit((data, graph) => advance(data, i, key, graph.paths[i], rng))) {
      if (key.startsWith('end')) audio.comboTone(8);
      show('read');
    }
  }

  bind(root, act);
  show('home');
}

function question({ q, get, mark, edit, i, show }) {
  const tiles = [];
  function hint(message) {
    const note = get('.lt-hint');
    note.innerHTML = feedback(q, mark(), message);
    note.scrollIntoView({ block: 'nearest' });
  }

  function check(value) {
    if (!q || mark().solved) return;
    if (!value?.trim()) return hint('Vul eerst je antwoord in.');
    const result = edit(data => answer(data, i, value, Date.now()));
    if (!result) return;
    if (!result.correct) {
      hint(result.message);
      return;
    }
    audio.comboTone(mark().at + 2);
    show('read', true);
  }

  function tile(n) {
    if (n === -1) tiles.pop();
    else if (tiles.includes(n)) tiles.splice(tiles.indexOf(n), 1);
    else tiles.push(n);
    get('output').textContent = tiles.map(j => q.parts[j]).join(' ');
    q.parts.forEach((_, j) => get(`[data-lt=tile${j}]`).setAttribute('aria-pressed', tiles.includes(j)));
    audio.pad(tiles.length);
  }

  return key => {
    if (key === 'hint') {
      if (mark().help || edit(data => {
        (i < 0 ? data.practice : data.books[i]).help = true;
        return true;
      })) hint();
      return;
    }
    if (key.startsWith('opt')) return check(q.options[Number(key.at(-1))]);
    if (key.startsWith('tile')) return tile(Number(key.at(-1)));
    if (key === 'undo') return tile(-1);
    if (key === 'submit') {
      if (q.parts && tiles.length < q.parts.length) return hint('Gebruik alle stukjes.');
      return check(q.parts ? get('output').textContent : get('input').value);
    }
  };
}

function bind(root, act) {
  root.onclick = e => {
    const button = e.target.closest('button[data-lt]');
    if (!button || !root.contains(button)) return;
    audio.sfx('click');
    act(button.dataset.lt);
  };
  root.onsubmit = e => { e.preventDefault(); act('submit'); };
  root.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Escape' && !e.repeat) { e.preventDefault(); act('back'); }
  };
}
