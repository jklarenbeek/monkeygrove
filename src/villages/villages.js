import { friend } from '../screens/figures.js';
import { localSpeech } from '../locales.js';
import { t } from '../i18n.js';
import { roomy } from '../screens/roomy.js';
import { allInView } from './view.js';
import { glued, render, esc, whole } from '../screens/core.js';
import { reducedMotion } from '../a11y.js';
import { activeProfile, settings, persistNow } from '../state.js';
import { audio } from '../audio.js';
import { showHud } from '../hud.js';
import { earlyYears } from '../grove/content.js';
import { narrator } from '../grove/words.js';
import { placeOf } from '../atlas/dial.js';
import { activities, allFound, countAt, gifts, readPost, stopIndex, tend, villages, yard } from './atlas.js';
import { celebrationGame, celebrateWith, nextNote } from './cove.js';
import { steer, glide } from './airmail.js';
import { move, solved } from './boards.js';
import { setLevel } from '../math/trail.js';
import { prizeText } from '../atlas/seedprize.js';
import { resultMode, saveVillageWin, villageRound } from './rounds.js';
import { LetterGuide } from './guide.js';
import { mission, signals, ready, journey, adjust } from './moon.js';
import { islandTime, routine } from '../seasons.js';
import narration from './narration.js';
import { shopModes, shopAction } from './shops.js';
import { invitation, dailyRound, completeTask, tryPiece } from './daily.js';
import { sentences, reflection } from './reading.js';
import { choose } from './quiz.js';
import { Landscape } from './landscape.js';
import { doors, find, places } from './touch.js';
import { villagePanel } from './panels.js';
import '../grove/ferry.css';
import './villages.css';

const say = narrator(narration);

export class VillageScene {
  constructor(game, town, shops = false, moon = false) {
    this.atMoon = moon;
    this.shops = shops;
    this.game = game;
    const profile = this.profile = game.profile;
    this.lang = settings().lang;
    this.say = (id, vars) => say(id, this.lang, vars);
    this.calm = reducedMotion();
    const date = new Date();
    this.now = game.clock?.today || routine(date, islandTime(date, settings()));
    this.post = readPost(profile.post, earlyYears(profile.curriculum) ? 0 : 1);
    this.town = villages.find((v) => v.id === town);
  }

  enter() {
    const g = this.game;
    showHud(false);
    g.clearPlace();
    g.player = g.pet = g.duel = null;
    audio.ambience('hub');
    this.profile.flags.atFerry = false;
    persistNow();
    this.root = render(`<header></header><div class="v-world"></div><footer></footer>
      <div class="sr-only" aria-atomic="true" role="status"></div>`, 'grove-screen village-screen');
    this.root.onclick = (event) => {
      const button = event.target.closest('button');
      if (button && !button.disabled && this.root.isConnected) this.act(button.dataset.do);
      else if (!button) this.touch(event);
    };
    this.root.onpointermove = (event) => this.point(event);
    this.root.onkeydown = (event) => {
      if (event.repeat) { event.preventDefault(); return; }
      if (event.key === 'Escape') this.act('back');
      if (event.key.toLowerCase() === 'e') this.act('help');
      if (/^[1-9]$/.test(event.key)) {
        const i = Number(event.key) - 1;
        if (this.mode === 'counter') this.root.querySelectorAll('.v-actions button')[i]?.click();
        else this.root.querySelector(`[data-do="pick${i}"]`)?.click();
      }
    };
    this.view = this.root.querySelector('.v-world');
    this.observer = new ResizeObserver(() => this.turned());
    this.observer.observe(this.root);
    this.observer.observe(this.view);
    this.loadVoice = () => {
      const voice = localSpeech(window.speechSynthesis?.getVoices() || [], this.lang);
      if (this.voice !== voice) {
        this.voice = voice;
        if (this.mode) this.refresh();
      }
    };
    window.speechSynthesis?.addEventListener('voiceschanged', this.loadVoice);
    this.loadVoice();
    this.show(this.shops ? 'shops' : this.atMoon ? 'moon' : this.town ? 'town' : 'map');
    return true;
  }

  // What answers at this point of the picture (touch.js): { door }, { plays }, { pal } or null.
  under({ target, clientX, clientY }, look) {
    const { root, landscape } = this;
    if (!places.includes(this.mode) || this.pendingPost || !root.isConnected || target.closest('header, footer')) return null;
    const box = root.getBoundingClientRect(), found = landscape.under(clientX - box.x, clientY - box.y, box.width, box.height, look);
    if (!found?.does) return found;
    const door = doors.includes(this.mode) && root.querySelector(`[data-do="${found.does}"]:enabled`);
    return door ? { door } : null;
  }

  // A finger on the picture itself.
  touch(event) {
    const { landscape } = this, found = this.under(event);
    if (found?.door) found.door.click();
    else if (found?.plays) { audio.sfx('drop'); landscape.splash?.(); }
    else if (found?.pal && landscape.hops.add(found.pal)) audio.sfx('pop');
  }

  // A hand for the mouse above whatever answers, at most ten times a second. A mouse is exact, so it is
  // spared the wider search for a fingertip.
  point(event) {
    if (event.pointerType !== 'mouse') return;
    this.over = event;
    this.pointing ||= setTimeout(() => {
      this.pointing = 0;
      this.view.style.cursor = this.under(this.over, find) ? 'pointer' : '';
    }, 90);
  }

  chapter() {
    return this.say(this.town.id + countAt(this.post, this.town.id));
  }

  // Read only the authored text and only with a matching on-device voice.
  read() {
    if (!this.voice?.localService) return;
    this.stopVoice();
    const cue = this.root.querySelector('.v-cue > div');
    const active = cue.querySelector('mark');
    const options = this.quiz?.stages[this.quiz.index].meaning
      ? Array.from(this.root.querySelectorAll('footer .v-actions button'), (b) => b.textContent).join('. ') : '';
    const text = this.spoken ?? (active && this.sentence >= 0 ? active.textContent : [active?.textContent || cue.textContent,
      this.root.querySelector('.v-note .v-words, .v-note:not(button)')?.textContent,
      prizeText(this.prize), options].filter(Boolean).join('. '));
    const utterance = this.speaking = new SpeechSynthesisUtterance(text);
    utterance.lang = this.voice.lang;
    utterance.voice = this.voice;
    utterance.rate = .88;
    audio.speaking(true);
    utterance.onend = utterance.onerror = () => {
      if (this.speaking === utterance) { this.speaking = null; audio.speaking(false); }
    };
    window.speechSynthesis.speak(utterance);
  }

  stopVoice() {
    if (this.speaking) { audio.speaking(false); window.speechSynthesis?.cancel(); }
    this.speaking = null;
  }

  save() {
    if (activeProfile() !== this.profile) return;
    this.profile.post = readPost(this.post);
    this.temporary = !persistNow();
  }

  show(mode) {
    this.stopVoice();
    this.help = this.missed = false;
    this.sentence = -1;
    this.mode = mode;
    if (mode !== resultMode(this.activity)) this.pendingPost = null;
    if (!['won', 'delivered', 'discovery', 'gift', 'receipt'].includes(mode)) this.prize = null;
    const bay = ['moon', 'signal', 'discovery'].includes(mode);
    const region = bay ? 'moon' : shopModes.includes(mode) ? 'market' :
      ['party', 'gift'].includes(mode) ? 'fair' : this.town?.id || 'south';
    audio.music('score:' + region);
    this.danced = false;
    if (!shopModes.includes(mode) || mode === 'shops') this.basket = null;
    if (mode !== 'task') this.task = null;
    if (!['task', 'gift'].includes(mode)) {
      this.now = this.game.clock?.today || this.now;
      this.visit = mode === 'today' ? invitation(this.profile, this.now) : null;
    }
    if (mode !== 'signal') this.signal = null;
    this.play = mode === 'party' ? celebrationGame(this.post.gift) : null;
    if (mode !== 'play' && mode !== 'won') this.board = null;
    if (mode !== 'quiz') this.quiz = null;
    this.guide = this.quiz?.steps ? new LetterGuide(this.post.mimi) : null;
    if (mode !== 'flight' && mode !== 'delivered') this.flight = null;
    if (this.pendingPost) {
      // Keep the solved scene in place without celebrating an unpaid win.
      this.root.focus({ preventScroll: true });
      return this.refresh();
    }
    if (mode === 'won' && this.board) {
      if (this.prize) this.landscape.celebrate();
    } else if (mode === 'delivered') this.landscape.celebrate();
    else {
      this.landscape?.dispose();
      this.landscape = new Landscape(this);
    }
    this.root.focus({ preventScroll: true });
    this.refresh();
  }

  refresh() {
    const root = this.root;
    const focused = document.activeElement?.dataset?.do;
    const { top, world, note, reward, actions, spoken } = villagePanel(this);
    this.spoken = spoken;
    root.dataset.mode = this.pendingPost ? 'retrywin' : this.mode;
    root.dataset.toy = this.board?.type || this.signal?.id || this.visit?.id || '';
    root.classList.toggle('has-letter', !!this.quiz?.steps);
    root.classList.toggle('find-meaning', !!this.quiz?.stages[this.quiz.index].meaning);
    root.querySelector('header').innerHTML = top;
    this.view.innerHTML = world || '';
    root.classList.toggle('has-model', !!this.view.querySelector('.v-bars'));
    const msg = this.temporary && !['play', 'quiz', 'flight', 'signal', 'task', 'basket', 'till'].includes(this.mode)
      ? this.mode === 'counter' ? t('garden.reward_error') : this.say('here') : note;
    const receipt = this.prize && !reward ? `<span class="v-prize">${esc(prizeText(this.prize, true, true))}</span>` : '';
    const tip = this.guide?.active
      ? `<button type="button" class="v-note v-guide" data-do="another" aria-label="${esc(msg)}. ${esc(this.say('anotherTip'))}">
        ${friend('🐵')}<span class="v-words">${glued(esc(msg))}</span><span aria-hidden="true">↻</span></button>`
      : msg || receipt ? `<div class="v-note">${[msg && glued(esc(msg)), receipt].filter(Boolean).join(' · ')}</div>` : '';
    root.querySelector('footer').innerHTML = tip + (reward || '') +
      (actions ? `<div class="v-actions">${whole(actions)}</div>` : '');
    if (focused && /^[a-z0-9]+$/.test(focused)) {
      const next = root.querySelector(`[data-do="${focused}"]:enabled`);
      (next || root).focus({ preventScroll: true });
    }
    const feedback = this.missed ? this.say('retry') : '';
    const cue = root.querySelector('.v-cue > div');
    const description = spoken ?? [cue.querySelector('mark')?.textContent || cue.textContent, feedback, msg].filter(Boolean).join('. ');
    root.querySelector('[role=status]').textContent = [description, prizeText(this.prize)].filter(Boolean).join('. ');
    this.resize();
  }

  resize() {
    if (!this.root.isConnected || !this.landscape) return;
    this.size = this.root.clientWidth + '×' + this.root.clientHeight;
    roomy(this.root, allInView, () => this.lay());
  }

  // The picture fills what the question and the answers leave.
  lay() {
    const { root, view, landscape } = this;
    const wide = landscape.resize(view.getBoundingClientRect(), root.clientWidth, root.clientHeight);
    root.style.setProperty('--u', landscape.scale + 'px');
    view.classList.toggle('across', wide);
  }

  // On a screen that was turned the page starts again, with the letters the child chose.
  turned() {
    const { root } = this;
    if (!root.isConnected || !this.landscape) return;
    if (this.size === root.clientWidth + '×' + root.clientHeight) this.lay();
    else this.refresh();
  }

  start(kind, pair) {
    this.activity = kind;
    this.twin = false;
    this.change = 0;
    const { value, attempt } = villageRound(this.profile, this.post, this.town?.id, kind, pair);
    this.attempt = attempt;
    if (kind === 'flight') {
      this.flight = value;
      return this.show('flight');
    }
    if (kind === 'game') {
      this.board = value;
      return this.show('play');
    }
    this.quiz = value;
    this.show('quiz');
  }

  pick(i) {
    const b = this.board, q = this.quiz;
    this.stopVoice();
    this.sentence = -1;
    this.help = false;
    if (this.play) {
      if (!celebrateWith(this.play, i)) return;
      if (this.play.gift === 'song') audio.pad(i);
      else audio.sfx('drop', { pitch: .88 + i * .12 });
      return this.refresh();
    }
    if (this.mode === 'flight') {
      if (this.flight.pass) return;
      this.last = i;
      this.missed = !steer(this.flight, i);
      if (this.missed) this.attempt.helped = true;
      audio.sfx(this.missed ? 'click' : 'sparkle');
      return this.refresh();
    }
    if (b) {
      if (!move(b, i)) return;
      audio.sfx('drop', { pitch: .85 + i * .087 });
      if (!solved(b)) return this.refresh();
      this.result = b.type === 'river' ? this.say('landed', { n: b.pads[b.pos] })
        : b.type === 'scales' ? this.say('balance', { n: b.goal }) : this.say('matched');
    } else if (q) {
      this.last = i;
      this.missed = !(this.guide ? this.guide.answer(q, i) : choose(q, i));
      if (this.missed) this.attempt.helped = true;
      if (this.guide) this.help = this.guide.active;
      if (q.index < q.stages.length) {
        audio.sfx(this.missed ? 'click' : 'sparkle');
        return this.refresh();
      }
      const last = q.stages.at(-1);
      this.twin = q.id === 'flowers';
      this.result = q.steps ? reflection(q, this.say) : this.say('result', { n: last.answer });
    } else return;
    this.pendingPost = readPost(this.post);
    if (this.guide) this.pendingPost.mimi = this.guide.summary();
    this.saveWin();
  }

  saveWin(kind = this.activity) {
    const p = this.profile;
    if (p !== activeProfile() || p !== this.game.profile || !this.attempt || this.attempt.finished) return;
    const mode = resultMode(kind);
    if (!mode) return;
    this.activity = kind;
    this.pendingPost ??= readPost(this.post);
    const before = mode === 'discovery' && journey(p.trail).trips;
    const win = saveVillageWin(p, this.pendingPost, this.town?.id, kind, this.attempt, persistNow, this.visit);
    this.temporary = false;
    if (!win) {
      this.show(mode);
      this.root.querySelector('[data-do=retrywin]').focus({ preventScroll: true });
      return;
    }
    this.pendingPost = null;
    this.post = readPost(p.post);
    Object.assign(this, win);
    if (mode === 'discovery') this.reunited = journey(p.trail).trips > before;
    this.game.refreshHudCounts();
    audio.sfx(mode === 'receipt' ? 'coin' : 'correct');
    this.show(mode);
  }

  moonAction(action) {
    this.stopVoice();
    if (action === 'back') return this.show(this.mode === 'moon' ? 'map' : 'moon');
    if (action === 'moon') return this.show('moon');
    if (action === 'splash' && this.mode === 'discovery') {
      this.landscape.splash(this.game.clock.sky?.season);
      return audio.sfx('sparkle');
    }
    if (signals.includes(action)) {
      const { attempt, value } = mission(this.profile, action, this.post.level);
      this.attempt = attempt;
      this.signal = value;
      this.activity = action;
      return this.show('signal');
    }
    const b = this.signal;
    if (!b) return;
    if (action === 'help') {
      this.attempt.helped = true;
      this.help = !this.help;
      this.missed = false;
    } else if (action === 'send') {
      if (ready(b)) return this.saveWin();
      this.help = false;
      this.missed = this.attempt.helped = true;
    } else if (action.startsWith('pick') && adjust(b, Number(action.at(-1)))) {
      this.help = this.missed = false;
      audio.sfx('drop');
    }
    this.refresh();
  }

  dailyAction(action) {
    this.stopVoice();
    if (action === 'daily') return this.show('today');
    if (action === 'back') {
      if (this.mode === 'task') return this.show('today');
      return this.show(this.shops ? 'shops' : this.town ? 'town' : 'map');
    }
    if (action === 'startjob' && this.mode === 'today') {
      const { attempt, value } = dailyRound(this.profile, this.visit, this.post.level);
      this.task = value;
      this.attempt = attempt;
      return this.show('task');
    }
    if (action === 'dance' && this.mode === 'gift') {
      this.landscape.dance(this.landscape.time);
      this.danced = true;
      this.refresh();
      return audio.sfx('sparkle');
    }
    const b = this.task;
    if (!b) return;
    this.missed = false;
    if (action === 'help') {
      this.attempt.helped = true;
      this.help = !this.help;
      return this.refresh();
    }
    this.help = false;
    if (action.startsWith('pick')) {
      this.last = Number(action.at(-1));
      const outcome = tryPiece(b, this.last);
      if (!outcome) return;
      this.missed = outcome === 'miss';
      audio.sfx(outcome === 'pair' ? 'sparkle' : this.missed ? 'click' : 'drop');
      if (b.id !== 'mittens' || !completeTask(b)) {
        if (this.missed) this.attempt.helped = true;
        return this.refresh();
      }
    } else if (action === 'undo') {
      b.picks.pop();
      return this.refresh();
    } else if (action !== 'check') return;
    if (!completeTask(b)) {
      this.missed = this.attempt.helped = true;
      return this.refresh();
    }
    this.saveWin(this.visit.id);
  }

  act(action) {
    if (this.pendingPost) {
      if (action === 'retrywin') return this.saveWin();
      if (!['back', 'explore', 'home', 'read'].includes(action)) return;
    }
    if (action === 'plant' && this.prize?.seed != null) {
      if (this.profile !== activeProfile() || this.game.profile !== this.profile) return;
      this.game.gardenAfterHub = { profile: this.profile, seed: this.prize.seed + 1 };
      return this.act('home');
    }
    if (action === 'expeditions') return this.game.switchTo('expeditions');
    if (action === 'shops' || (shopModes.includes(this.mode) && !['read', 'explore', 'home', 'level'].includes(action))) {
      return shopAction(this, action);
    }
    if (action === 'daily' || (this.visit && !['read', 'level', 'home', 'explore'].includes(action))) {
      return this.dailyAction(action);
    }
    if (action === 'moon' || (['moon', 'signal', 'discovery'].includes(this.mode)
      && !['read', 'explore', 'home', 'level'].includes(action))) return this.moonAction(action);
    if (action === 'help' && ['quiz', 'play', 'flight'].includes(this.mode) && !this.flight?.pass) {
      this.attempt.helped = true;
    }
    if (this.guide && (action === 'read' || action === 'sentence')) this.guide.followed = true;
    if (action === 'read') return this.read();
    if (this.guide && (action === 'another' || action === 'help')) {
      this.stopVoice();
      this.sentence = -1;
      this.guide.send(action === 'help' ? 'ask' : 'another', this.quiz);
      this.help = this.guide.active;
      this.missed = false;
      audio.sfx('click');
      return this.refresh();
    }
    if (action === 'sentence' && this.quiz) {
      this.stopVoice();
      const total = sentences(this.say(this.quiz.id, this.quiz.vars)).length;
      this.sentence = this.sentence + 1 < total ? this.sentence + 1 : -1;
      return this.refresh();
    }
    if (action.startsWith('pick') && this.mode !== 'won') return this.pick(Number(action.at(-1)));
    audio.sfx('click');
    if (action === 'home' || (action === 'back' && this.mode === 'map')) {
      this.game.lastHubEntry = this.town ? { type: 'village', id: this.town.id } :
        this.atMoon ? { type: 'landing', x: placeOf('moon').x, z: placeOf('moon').z + 1 } : null;
      this.game.startHub();
      return;
    }
    if (action === 'explore' || (action === 'back' && ['town', 'ending', 'party', 'flight', 'delivered'].includes(this.mode))) {
      this.town = null;
      return this.show('map');
    }
    if (action === 'back') return this.show('town');
    const destination = villages.find((v) => v.id === action);
    if (destination) {
      this.town = destination;
      return this.show('town');
    }
    if (action === 'level') {
      this.post.level = (this.post.level + 1) % 3;
      setLevel(this.profile, this.post.level);
      this.save();
      return this.refresh();
    }
    if (action === 'garden') return this.show('garden');
    if (this.mode === 'garden' && tend(yard(this.post, this.town.id), action)) {
      this.save();
      audio.sfx(action === 'water' ? 'drop' : 'sparkle');
      return this.show('garden');
    }
    if (action === 'flight' && this.mode === 'map') return this.start('flight');
    if (activities.includes(action)) return this.start(action);
    if (action === 'help' && ['play', 'quiz', 'flight'].includes(this.mode) && !this.flight?.pass) {
      this.stopVoice();
      this.sentence = -1;
      this.help = !this.help;
      this.missed = false;
      return this.refresh();
    }
    if (action === 'again') return this.start(this.activity, this.twin ? this.attempt : null);
    if (action === 'next') {
      const next = activities.find((kind) => !this.post.plays[stopIndex(this.town.id, kind)]);
      if (next) return this.start(next);
      return this.act(allFound(this.post) ? 'ending' : 'explore');
    }
    if (allFound(this.post)) {
      if (action === 'ending') return this.show('ending');
      if (gifts.includes(action)) {
        this.post.gift = action;
        this.save();
        audio.sfx('correct');
        this.show('party');
      }
    }
  }

  draw(dt) {
    const seconds = dt / 1000;
    const now = this.game.clock?.today;
    if (now && now !== this.now && ['map', 'town', 'garden', 'today', 'shops'].includes(this.mode)) {
      this.show(this.mode);
    }
    if (this.play?.echo) {
      const note = nextNote(this.play, seconds);
      if (note !== undefined) {
        // An echo can play under a finger as the child taps a key or
        // leaves the cove. Keep the buttons attached for the whole gesture.
        this.root.querySelectorAll('[data-do^="pick"]').forEach((button, i) => {
          button.classList.toggle('v-highlight', note === i);
        });
        if (note !== null) audio.pad(note);
        else {
          const cue = this.say('songEnd');
          this.root.querySelector('.v-cue > div').textContent = cue;
          this.root.querySelector('[role=status]').textContent = cue;
        }
      }
    }
    if (this.mode === 'flight' && glide(this.flight, seconds, this.calm)) {
      this.stopVoice();
      if (this.flight.index === this.flight.legs.length) {
        this.saveWin();
      } else this.refresh();
    }
    this.landscape.draw(this.game.world.renderer, seconds);
  }

  exit() {
    this.stopVoice();
    window.speechSynthesis?.removeEventListener('voiceschanged', this.loadVoice);
    this.observer?.disconnect();
    this.landscape?.dispose();
  }
}
