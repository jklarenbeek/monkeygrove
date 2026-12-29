import { localSpeech } from '../locales.js';
import { phrase } from '../i18n/text.js';
import { functioneringsniveau, schoolStage, setCurriculumGroep } from '../curriculum/placement.js';
import { t } from '../i18n.js';
import { saveGardenPrize, prizeText, gardenStory, gardenTarget } from '../atlas/seedprize.js';
import { activeProfile, persistNow, settings } from '../state.js';
import { audio } from '../audio.js';
import { showHud } from '../hud.js';
import { render, esc, whole } from '../screens/core.js';
import { readBook, roles, openCase, complete, lights, suggestion } from './book.js';
import { mission } from './cases.js';
import { coach, matches } from './coach.js';
import { diagram } from './art.js';
import { views, challenge } from './views.js';
import { openSea } from './sea.js';
import { backdrop } from '../screens/backdrop.js';
import './expeditions.css';

// One sea for every number of lights. It lies behind the pages of a visit in a layer of its own.
const seas = Array.from({ length: 8 }, (_, count) => backdrop((...at) => openSea(count, ...at)));

export class Expeditions {
  constructor(game, fromFerry, fromMap) {
    this.fromMap = fromMap;
    this.game = game;
    this.profile = game.profile;
    this.fromFerry = fromFerry;
    this.lang = settings().lang;
    this.t = (...args) => phrase(this.lang, ...args);
    this.book = readBook(this.profile.expeditions);
    const stage = schoolStage(this.profile.curriculum);
    this.registering = !stage;
    this.grade = this.book.draft?.grade || Number(stage?.slice(-1));
    this.advanced = functioneringsniveau(this.profile.curriculum)?.grade === 8 && this.profile.curriculum.checkup.allClear;
    this.track = 0;
  }

  enter() {
    showHud(false);
    audio.music('score:expedition');
    audio.ambience('hub');
    this.game.clearPlace();
    this.game.player = this.game.pet = this.game.duel = null;
    this.profile.flags.atFerry = false;
    this.root = render('', 'expedition-screen');
    this.root.onclick = e => {
      const b = e.target.closest('button');
      if (b && !b.disabled && this.root.contains(b)) this.act(b.dataset.ex);
    };
    this.root.onkeydown = e => {
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape') return this.act('back');
      if (this.mode !== 'puzzle') return;
      const item = this.quest.stages[this.index];
      if (item.options && /^[123]$/.test(e.key)) this.act('choice' + (Number(e.key) - 1));
      if (item.options) return;
      if (e.key === 'Enter' && e.target === this.root) this.act('submit');
      if (e.key === 'Backspace') { e.preventDefault(); this.act('keyX'); }
      if (/^[0-9.,]$/.test(e.key)) this.act('key' + e.key.replace(',', '.'));
    };
    this.voices = () => {
      this.voice = localSpeech(window.speechSynthesis?.getVoices() || [], this.lang);
      const b = this.root.querySelector('.ex-listen');
      if (b) b.hidden = !this.voice;
      this.company();
    };
    window.speechSynthesis?.addEventListener('voiceschanged', this.voices);
    this.turned = () => { this.sail(); this.company(); };
    window.addEventListener('resize', this.turned);
    this.save();
    this.show(this.grade >= 6 ? 'harbour' : 'grades');
    return true;
  }

  save() {
    if (activeProfile() !== this.profile) return;
    this.profile.expeditions = this.book;
    this.temporary = !persistNow();
  }

  show(mode) {
    this.stop();
    this.mode = mode;
    this.root.dataset.view = mode;
    this.root.innerHTML = '<div class="page-view" aria-hidden="true"></div>' + whole(views[mode](this)) + (this.temporary
      ? `<small role="alert">${this.t('Alleen deze keer bewaard', 'Saved for this visit only')}</small>` : '');
    this.sail();
    this.voices();
    this.root.scrollTop = 0;
    this.root.focus({ preventScroll: true });
    if (mode === 'puzzle') this.input();
    this.company();
  }

  // The sea by the light of this hour, for a tall or a wide screen.
  sail() {
    const view = this.root.querySelector('.page-view');
    if (view) view.innerHTML = seas[this.grade ? lights(this.book, this.grade).length : 0].art();
  }

  // After the first step the friend stays along, as long as nothing has to scroll for it.
  company() {
    const host = this.root.querySelector('.ex-along');
    if (!host) return;
    host.hidden = false;
    host.hidden = this.root.scrollHeight > this.root.clientHeight;
  }

  begin(role, hard = challenge(this, role)) {
    if (!roles.includes(role)) return;
    const d = openCase(this.book, role, this.grade, hard);
    this.quest = mission(d, this.lang);
    if (d.index >= this.quest.stages.length) d.index = 0;
    this.book.draft = d;
    this.present();
  }

  present() {
    this.index = this.book.draft.index;
    this.line = -1;
    this.value = '';
    this.errors = 0;
    this.guide = coach(this.book, this.quest.stages[this.index], this.t);
    this.save();
    this.show('puzzle');
  }

  plotValue() {
    const i = this.quest.stages.findIndex(item => item.plot);
    return i < 0 || this.index < i ? '' : this.index === i ? this.value : this.quest.stages[i].answer;
  }

  input(key = '') {
    const out = this.root.querySelector('output');
    if (!out) return;
    const proposed = key === 'X' ? this.value.slice(0, -1) : this.value + key;
    if (/^\d{0,7}(\.\d{0,3})?$/.test(proposed)) this.value = proposed === '.' ? '0.' : proposed;
    out.textContent = this.value.replace('.', this.t(',', '.')) || '…';
    this.root.querySelector('[data-ex=submit]').disabled = !this.value || this.value.endsWith('.');
    if (this.quest.stages[this.index].plot) this.root.querySelector('.ex-chart').innerHTML = diagram(this.quest.visual, this.value);
  }

  hint(missed) {
    const item = this.quest.stages[this.index];
    const el = this.root.querySelector('.ex-tip');
    const tip = this.guide.help(missed ? 'retry' : el.hidden ? 'ask' : 'another');
    const answer = String(item.answer).replace('.', this.t(',', '.'));
    el.textContent = this.errors >= 3
      ? (item.expression ? item.expression + ' = ' : this.t('Probeer ', 'Try ')) + answer
      : (missed ? this.t('Kijk nog eens. ', 'Try again. ') : '') + (this.errors === 2 && item.expression ? item.expression : tip);
    el.hidden = false;
    this.root.querySelector('.ex-hint').textContent = '💡 ↻';
    this.company();
    el.scrollIntoView({ block: 'nearest' });
    this.save();
  }

  answer(answer) {
    const d = this.book.draft, item = this.quest.stages[this.index];
    if (!d || d.index !== this.index || answer == null || answer === '') return;
    const ok = matches(item, answer);
    if (!ok) {
      this.guide.record(false);
      this.errors++;
      this.value = '';
      this.input();
      this.hint(true);
      return;
    }
    if (activeProfile() !== this.profile) return;
    if (d.index + 1 < this.quest.stages.length) {
      this.guide.record(true);
      d.index++;
      audio.sfx('correct');
      return this.present();
    }
    const next = structuredClone(this.book);
    next.draft.index++;
    if (!complete(next, this.quest)) return;
    this.guide.record(true, next.weights);
    this.profile.expeditions = next;
    const prize = saveGardenPrize(this.profile, 5);
    if (!prize) {
      this.profile.expeditions = this.book;
      const tip = this.root.querySelector('.ex-tip');
      tip.hidden = false;
      tip.textContent = t('business.save_failed');
      tip.scrollIntoView({ block: 'nearest' });
      return;
    }
    this.helped = !!d.help;
    this.fresh = lights(next, this.grade).length > lights(this.book, this.grade).length;
    this.book = next;
    this.temporary = false;
    this.reward = prize;
    this.prize = prizeText(prize, false);
    this.game.refreshHudCounts();
    audio.sfx('correct');
    this.show('win');
  }

  act(id) {
    if (!id || this.game.transitioning) return;
    if (id === 'listen') return this.read();
    this.stop();
    if (id === 'back') {
      if (this.mode === 'puzzle' || this.mode === 'win' || (this.mode === 'grades' && this.grade >= 6)) return this.show('harbour');
      if (this.fromMap) return this.game.startHub();
      return this.game.switchTo(this.fromFerry ? 'ferry' : 'villages');
    }
    if (id === 'grades') return this.show('grades');
    if (/^grade[678]$/.test(id)) {
      this.grade = Number(id.at(-1));
      if (this.registering) {
        this.profile.curriculum = setCurriculumGroep(this.profile.curriculum, this.grade);
        this.registering = false;
        this.save();
      }
      return this.show('harbour');
    }
    if (id === 'film' && this.mode === 'win') return gardenStory(this.game, 'beacon', this.reward);
    if (id === 'garden' && this.mode === 'win') {
      this.game.gardenAfterHub = gardenTarget(this.profile, this.reward);
      return this.game.startHub();
    }
    if (id === 'map') return this.show('harbour');
    if (id === 'track') { this.track = (this.track + 1) % 3; return this.show('harbour'); }
    if (id === 'resume') return this.begin(this.book.draft.role, this.book.draft.hard);
    if (id.startsWith('job-')) return this.begin(id.slice(4));
    if (id === 'next') return this.begin(suggestion(this.book, this.grade));
    if (id === 'again') return this.begin(this.quest.role, this.helped ? this.quest.stretch : true);
    if (this.mode !== 'puzzle') return;
    if (id === 'line') {
      const el = this.root.querySelector('.ex-text');
      const all = [...this.quest.lines, this.quest.question].join(' ').split(/(?<=[.!?])\s+/);
      this.line = this.line >= all.length - 1 ? -1 : this.line + 1;
      el.innerHTML = all.map((s, i) => i === this.line ? `<mark>${esc(s)}</mark>`
        : i === all.length - 1 ? `<strong>${esc(s)}</strong>` : esc(s)).join(' ');
      this.root.querySelector('[data-ex=line]').textContent = this.line < 0 ? '📖 ' + this.t('Zin voor zin', 'One line') : `📖 ${this.line + 1}/${all.length} ›`;
    }
    if (id === 'hint') return this.hint(false);
    if (id.startsWith('key')) return this.input(id.slice(3));
    if (id === 'submit') return this.answer(this.value);
    if (id.startsWith('choice')) return this.answer(this.quest.stages[this.index].options?.[Number(id.at(-1))]);
  }

  read() {
    if (!this.voice?.localService) return;
    this.stop();
    const active = this.root.querySelector('.ex-text mark');
    const text = [...this.root.querySelectorAll(active ? '.ex-text mark' : '.ex-text, .ex-chart, .ex-tip:not([hidden]), h3, .ex-option')]
      .map(e => e.innerText.trim()).filter(Boolean).join('. ');
    const speech = this.speech = new SpeechSynthesisUtterance(text);
    speech.voice = this.voice;
    speech.lang = this.voice.lang;
    speech.rate = .88;
    window.speechSynthesis.speak(speech);
  }

  stop() {
    if (this.speech) window.speechSynthesis?.cancel();
    this.speech = null;
  }

  exit() {
    this.stop();
    window.removeEventListener('resize', this.turned);
    window.speechSynthesis?.removeEventListener('voiceschanged', this.voices);
  }

  draw() { /* The illustrated harbour is rendered in the screen layer. */ }
}
