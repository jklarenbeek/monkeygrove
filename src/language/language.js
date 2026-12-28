import { loadCourse, localVoice } from './course.js';
import { readers } from './readers.js';
import { playerCourse, initialYear } from './curricula.js';
import { bindLanguage } from '../langFlags.js';
import { say } from '../atlas/paper.js';
import { render, closeScreen } from '../screens/core.js';
import { activeProfile, persistNow, settings } from '../state.js';
import { schoolYear, currentCurriculumAge } from '../curriculum/placement.js';
import { audio } from '../audio.js';
import { Rng } from '../rng.js';
import { askRow } from '../openings.js';
import { story } from '../chorus/book.js';
import { soundtrack } from '../chorus/music.js';
import { home, studio, reading, feedback, lastDoor, journal } from './views.js';
import { t } from '../i18n.js';
import { furnish } from './room.js';
import { prizeText } from '../atlas/seedprize.js';
import { loadActivity } from '../scenes/load.js';
import { saveReading } from './rewards.js';
import './language.css';

function narrator(region) {
  let speaking = false;
  const synth = window.speechSynthesis;
  const stop = () => {
    if (speaking) synth.cancel();
    speaking = false;
  };
  const voice = () => localVoice(synth?.getVoices() || [], region, settings().lang);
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

export async function language(game, back, fromConcert = false) {
  const { profile, mode, flowToken } = game;
  const selected = () => playerCourse(settings().lang, profile?.language);
  const region = selected();
  const labels = readers[region?.lang];
  if (!region || !profile || profile !== activeProfile()) return;
  const root = render('', 'lt-screen', 'moon');
  furnish(root);
  root.lang = region.lang === 'nl' ? region.lang : region.locale;
  const valid = () => root.isConnected && selected() === region &&
    game.flowToken === flowToken && game.profile === profile && game.mode === mode && activeProfile() === profile;
  root.textContent = labels?.opening ?? say('De boeken gaan open…', 'Opening the books…');
  let course;
  try {
    course = await loadCourse(region);
  } catch {
    if (!valid()) return;
    root.innerHTML = `<section class="lt-wrap" role="alert">${labels?.error ?? say('Je boeken konden niet laden.', 'Your books could not load.')}
      <button>${labels?.back ?? say('Terug', 'Back')}</button></section>`;
    root.querySelector('button').onclick = back;
    return;
  }
  if (valid()) mount({ game, course, profile, valid, root, back, fromConcert });
}

function retry(error, message, key) {
  const button = document.createElement('button');
  button.dataset.lt = 'retry';
  button.dataset.retry = key;
  button.className = 'lt-retry';
  button.textContent = '🎁 ' + t('result.retry');
  error.replaceChildren(message, button);
  button.focus();
  return false;
}

function receipt(root, prize) {
  const answer = root.querySelector('.lt-task [role=status]');
  const paper = root.querySelector('.lt-paper:not(article)');
  const stamp = document.createElement('div');
  stamp.className = 'lt-prize';
  stamp.textContent = prizeText(prize, !!prize.bananas);
  if (!answer) {
    stamp.setAttribute('role', 'status');
    stamp.tabIndex = -1;
  }
  (answer || paper).prepend(stamp);
  if (!Number.isInteger(prize.seed)) return;
  const plant = document.createElement('button');
  plant.dataset.lt = 'plant';
  plant.className = 'lt-mint';
  plant.textContent = '🌱 ' + t('result.plant');
  if (answer) paper.append(plant);
  else stamp.after(plant);
}

async function plantSeed(game, page, valid, seed, resume) {
  const atlas = await loadActivity(import('../atlas/map.js'), () => valid() && page.isConnected);
  atlas?.openGarden(game, seed, game.mode === 'title' ? resume : undefined);
}

function mount({ game, course, profile, valid, root, back, fromConcert }) {
  const { region, words: w, answer, current, start, practise, advance } = course;
  const get = selector => root.querySelector(selector);
  const rng = new Rng(Date.now()), speech = narrator(region);
  let source = profile.language, state = course.state(source);
  const group = schoolYear(profile.curriculum);
  let grade = state.grade || initialYear(region, group, currentCurriculumAge(profile.curriculum));
  let view, i = -1, q, handle, song, prize, lastKey;
  const mark = () => i < 0 ? state.practice : state.books[i];
  const edit = update => {
    const saved = valid() && saveReading(course, profile, source, i, update, persistNow);
    if (!saved) return retry(get('.lt-error'), w.save, lastKey);
    get('.lt-error').replaceChildren();
    prize = saved.prize;
    if (prize) game.refreshHudCounts();
    source = profile.language;
    state = source.courses[region.id];
    return saved.result;
  };

  function show(next, answered = false) {
    speech.stop();
    view = next;
    if (view !== 'read') i = -1;
    q = view === 'read' && current(state, i);
    const graph = story(profile);
    audio.overlay(['bloom', 'coast', 'lanterns'][i] || 'moon');
    root.innerHTML = view === 'home' ? home(course, state, graph, grade) :
      view === 'journal' ? journal(course, state, graph) :
        view === 'studio' ? studio(course, state, grade) :
          view === 'coda' ? lastDoor(course, graph) : reading(course, state, graph, i, q, grade, speech.voice());
    if (view === 'home') bindLanguage(root, () => {
      song?.stop();
      if (game.mode !== 'title') game.afterLanguageChange();
      language(game, back, fromConcert);
    }, true);
    handle = q && question({ answer, w, q, get, mark, edit, i, show, region, group });
    root.scrollTop = 0;
    if (view === 'read' && prize) receipt(root, prize);
    const target = (answered || prize) && get('[role=status]') || root;
    target.focus({ preventScroll: true });
    if (target !== root) target.scrollIntoView({ block: 'nearest' });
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
    if (!valid() || profile.language !== source) {
      speech.stop();
      if (root.isConnected) {
        if (game.mode === 'title') back();
        else closeScreen();
      }
      return;
    }
    lastKey = key;
    if (key === 'plant' && Number.isInteger(prize?.seed)) {
      speech.stop();
      return plantSeed(game, get('section'), valid, prize.seed + 1, () => language(game, back, fromConcert));
    }
    prize = null;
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
    if (key === 'journal' && readers[region.lang]) return show('journal');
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
      if (!region.years.includes(n) || grade === n || !edit(data => { data.grade = n; return true; })) return;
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

function question({ answer, w, q, get, mark, edit, i, show, region, group }) {
  const tiles = [];
  function hint(message) {
    const note = get('.lt-hint');
    note.innerHTML = feedback(w, q, mark(), message);
    get('.asks')?.remove();
    const row = (mark().help || mark().misses) && askRow(() => ({
      subject: 'language', skill: q.skillId, text: q.prompt, hint: q.hint, answer: q.answer,
      source: q.sources?.flat().join('\n') ?? '', typed: get('input')?.value ?? '', lang: region.lang, group, speaker: 'mimi',
    }), text => {
      note.innerHTML = text;
      note.scrollIntoView({ block: 'nearest' });
    });
    if (row) note.after(row);
    note.scrollIntoView({ block: 'nearest' });
  }

  function check(value) {
    if (!q || mark().solved) return;
    if (!value?.trim()) return hint(w.empty);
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
      if (q.parts && tiles.length < q.parts.length) return hint(w.all);
      return check(q.parts ? get('output').textContent : get('input').value);
    }
  };
}

function bind(root, act) {
  root.onclick = e => {
    const button = e.target.closest('button[data-lt]');
    if (!button || !root.contains(button)) return;
    audio.sfx('click');
    const erase = button.dataset.lt === 'erase';
    if (erase || button.dataset.lt === 'letter') {
      const field = root.querySelector('input');
      if (!field) return;
      const { selectionStart: start, selectionEnd: end } = field;
      if (erase || start < end || field.value.length < field.maxLength) {
        const from = erase && start === end ? Math.max(0, start - 1) : start;
        field.setRangeText(erase ? '' : button.textContent, from, end, 'end');
        if (field.lang !== 'ru-RU') field.focus();
      }
      return;
    }
    act(button.dataset.retry || button.dataset.lt);
  };
  root.onsubmit = e => { e.preventDefault(); act('submit'); };
  root.onkeydown = e => {
    e.stopPropagation();
    if (e.key === 'Escape' && !e.repeat) { e.preventDefault(); act('back'); }
  };
}
