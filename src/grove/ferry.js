import { friend } from '../screens/figures.js';
import { render } from '../screens/core.js';
import { t } from '../i18n.js';
import { reducedMotion } from '../a11y.js';
import { activeProfile, settings, persistNow } from '../state.js';
import { audio } from '../audio.js';
import { showHud } from '../hud.js';
import { Quest, openTutor, say } from './quest.js';
import { plantReward, saveRound } from './rewards.js';
import { prizeText } from '../atlas/seedprize.js';
import { tasks, alternativeTrip, earlyYears } from './content.js';
import { Shore } from './shore.js';
import './ferry.css';

export class Ferry {
  constructor(game) {
    this.game = game;
    this.profile = game.profile;
    this.lang = settings().lang;
    this.calm = reducedMotion();
    this.early = earlyYears(this.profile.curriculum);
    this.last = this.profile.grove?.sharing;
  }

  enter() {
    const g = this.game;
    showHud(false);
    g.clearPlace();
    g.player = g.pet = null;
    g.duel = null;
    audio.music('score:ferry');
    audio.ambience('hub');
    const resume = this.profile.flags.voyage;
    this.start(Number.isInteger(resume) && tasks[resume] ? resume : this.early ? 0 : 1);
    return true;
  }

  text(id, vars) { return say(id, this.lang, vars); }

  start(index) {
    this.shore?.dispose();
    this.reward = null;
    this.rewardFailed = false;
    const q = this.q = new Quest(index, this.last);
    this.shore = new Shore(q.task);
    this.shore.lit = !!this.profile.flags.harbour;
    const flags = this.profile.flags;
    flags.atFerry = true;
    flags.voyage = index;
    persistNow();
    // The youngest are here on their first task. Then there is one thing to do: the expeditions come later.
    const root = this.root = render(`
      <div class="trip-top">
        <nav>
          <button id="trip-home" aria-label="${this.text('home')}">🏝️ <span>${this.text('home')}</span></button>
          <button id="trip-upper"${flags.firstQuest === 'ferry' ? ' hidden' : ''} aria-label="${t('math.trips')}" title="${t('math.trips')}">🧭 <span>${t('math.trips')}</span></button>
          <button id="trip-level" aria-label="${this.text(index >= 3 ? 'easier' : 'harder')}">
            <span>${this.text(index >= 3 ? 'easier' : 'harder')}</span> ${index >= 3 ? '−' : '+'}
          </button>
        </nav>
        <div class="trip-cue">${friend('🐵')}<strong id="trip-prompt"></strong></div>
        <div class="trip-stock" aria-hidden="true"></div>
      </div>
      <div class="trip-targets">${q.board.counts.map((_, i) => `
        <button data-load="${i}"><strong>0</strong></button>`).join('')}</div>
      <div class="trip-actions">
        <button id="trip-undo">↶ ${this.text('undo')}</button>
        <button id="trip-leave" hidden>${this.text('leave')}</button>
        <button id="trip-help">${this.text('help')}</button>
      </div>
      <div class="trip-reader" role="status" aria-atomic="true"></div>`, 'grove-screen ferry-screen');
    root.classList.toggle('picnic-screen', q.task.scene === 'picnic');
    this.targets = [...root.querySelectorAll('[data-load]')];
    this.targets.forEach((button, i) => { button.onclick = () => this.load(i); });
    // Whoever does not know yet what to do sees a hand that taps on a basket.
    clearTimeout(this.hand);
    if (flags.firstQuest === 'ferry') this.hand = setTimeout(() => this.targets[0].classList.add('tap-here'), 5000);
    root.querySelector('#trip-undo').onclick = () => {
      if (q.undo()) { audio.sfx('swoosh'); this.refresh(); }
    };
    root.querySelector('#trip-leave').onclick = () => {
      q.leave();
      if (q.state === 'won') this.win();
    };
    root.querySelector('#trip-help').onclick = () => {
      q.help();
      audio.sfx('click');
      this.refresh();
    };
    root.querySelector('#trip-home').onclick = () => this.home();
    root.querySelector('#trip-upper').onclick = () => this.game.switchTo('expeditions', { fromFerry: true });
    root.querySelector('#trip-level').onclick = () => this.start(index >= 3 ? 1 : 4);
    root.onkeydown = (e) => {
      if (e.repeat) { e.preventDefault(); return; }
      if (e.key === 'Escape') this.home();
      if (/^[123]$/.test(e.key)) this.targets[Number(e.key) - 1]?.click();
      if (e.key === 'Backspace') root.querySelector('#trip-undo')?.click();
      if (e.key.toLowerCase() === 'e') root.querySelector('#trip-help')?.click();
    };
    this.observer?.disconnect();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(root);
    this.observer.observe(root.querySelector('.trip-top'));
    this.observer.observe(root.querySelector('.trip-actions'));
    this.refresh();
    this.resize();
  }

  resize() {
    if (!this.root.isConnected) return;
    const r = this.root;
    const short = r.clientWidth > r.clientHeight && r.clientHeight <= 480;
    const top = Math.max(short ? 58 : 174, r.querySelector('.trip-top').getBoundingClientRect().bottom + 5);
    const actions = r.querySelector('.trip-actions').getBoundingClientRect();
    const bottom = short ? 12 : r.clientHeight - actions.top + 8;
    const compact = document.documentElement.classList.contains('large-text');
    r.querySelector('.trip-cue').tabIndex = compact ? 0 : -1;
    this.targetBottom = compact && !short ? actions.top - 24 : Infinity;
    // In landscape, controls flank the food. Leave space on both sides
    // even if the phone has a notch or larger type is selected.
    const inset = short ? Math.max(r.clientWidth - actions.left,
      r.querySelector('.trip-stock').getBoundingClientRect().right) + 6 : 0;
    this.shore.resize(r.clientWidth, r.clientHeight, top, bottom, inset, compact);
    r.style.setProperty('--u', this.shore.scale + 'px');
    this.placeTargets();
  }

  load(i) {
    clearTimeout(this.hand);
    this.targets[0].classList.remove('tap-here');
    const move = this.q.tap(i);
    if (!move) return;
    audio.sfx('drop', { pitch: .91 + this.q.board.counts[i] * .085 });
    if (this.q.state === 'won') this.win(move);
    else this.refresh(move);
  }

  win(move) {
    const q = this.q;
    if (this.root.classList.contains('arrived')) return;
    const r = this.root;
    r.classList.add('arrived');
    const summary = { ...q.summary(), at: Date.now() };
    const attempt = {
      id: 'sharing', key: q.index, round: q.index,
      level: this.profile.trail?.sharing?.level ?? (this.early ? 0 : 1),
      helped: summary.aided || !summary.matchedFirst,
    };
    r.querySelector('#trip-level').disabled = true;
    r.querySelector('.trip-actions').replaceChildren();
    this.refresh(move);
    audio.sfx('correct');
    const current = () => !this.exited && r.isConnected && this.root === r && this.game.profile === this.profile;
    const tutor = openTutor(this.profile, activeProfile,
      () => current() && saveRound(this.profile, attempt, persistNow), navigator.locks);
    const save = async () => {
      if (!current() || attempt.finished || attempt.busy) return;
      attempt.busy = true;
      const retry = r.querySelector('#trip-retry');
      if (retry) retry.disabled = true;
      const prize = await tutor.set('sharing', summary).catch(() => null);
      attempt.busy = false;
      if (!current()) return;
      this.reward = prize;
      this.rewardFailed = !prize;
      if (!prize) {
        this.refresh();
        r.querySelector('.trip-actions').innerHTML = `<button id="trip-retry">↻ ${t('result.retry')}</button>`;
        const button = r.querySelector('#trip-retry');
        button.onclick = save;
        button.focus({ preventScroll: true });
        return;
      }
      this.last = summary;
      this.arrive();
    };
    save();
  }

  arrive() {
    const q = this.q, r = this.root;
    const picnic = q.task.scene === 'picnic';
    const next = this.profile.flags.voyage;
    const retry = alternativeTrip(q.index, next, this.profile.trail.sharing);
    const label = this.text('another', { n: tasks[retry].total });
    const level = r.querySelector('#trip-level');
    const activity = picnic ? 'workshop' : 'villages';
    const title = t(picnic ? 'start.workshop' : 'village.map');
    level.disabled = false;
    level.id = 'trip-' + activity;
    level.setAttribute('aria-label', title);
    level.innerHTML = `${picnic ? '🏮' : '🗺️'} <span>${title}</span>`;
    level.onclick = () => this.game.switchTo(activity);
    r.querySelector('.trip-actions').innerHTML = `
      <button id="trip-rest">${this.text('rest')}</button>
      <button id="trip-again">${label}</button>
      <button id="trip-next">${this.text(tasks[next].scene === 'picnic' ? 'feast' : 'more')} ›</button>`;
    r.querySelector('#trip-rest').onclick = () => this.game.showTitle();
    r.querySelector('#trip-again').onclick = () => this.start(retry);
    r.querySelector('#trip-next').onclick = () => this.start(next);
    this.refresh();
    const plant = r.querySelector('#trip-plant');
    if (plant) plant.onclick = () => {
      if (this.profile === activeProfile()) plantReward(this.game, this.profile, this.reward, () => this.home());
    };
    r.querySelector('#trip-next').focus({ preventScroll: true });
  }

  refresh(move) {
    const q = this.q, b = q.board, r = this.root;
    const won = q.state === 'won';
    const picnic = q.task.scene === 'picnic';
    const prompt = this.text(q.cue(), { n: b.counts[0] });
    r.querySelector('#trip-prompt').textContent = prompt;
    const stockBox = r.querySelector('.trip-stock');
    stockBox.innerHTML = this.stock();
    if (won) stockBox.removeAttribute('aria-hidden');
    const labels = this.targets.map((button, i) => {
      const label = this.text(picnic ? 'plate' : 'basket', { i: i + 1, n: b.counts[i] });
      const suggested = q.suggestedPlate === i;
      const name = suggested ? label + '. ' + this.text('suggested', { i: i + 1 }) : label;
      button.setAttribute('aria-label', name);
      button.classList.toggle('suggested', suggested);
      button.querySelector('strong').textContent = b.counts[i];
      button.classList.toggle('compare', !picnic && q.state === 'compare' && Math.max(...b.counts) === b.counts[i]);
      button.disabled = won;
      return name;
    });
    if (!won) {
      r.querySelector('#trip-undo').disabled = !b.history.length;
      const help = r.querySelector('#trip-help');
      help.textContent = picnic ? this.text(q.guiding ? 'alone' : 'show')
        : q.state === 'play' ? this.text('help') : t(q.state === 'small' ? 'cue.try' : 'cue.next');
      r.querySelector('#trip-leave').hidden = !(b.remainder && b.fair);
    }
    const stock = won ? r.querySelector('.trip-fact')?.textContent || '⭐' : this.text('left', { n: b.pile });
    const reward = this.rewardFailed ? t('garden.reward_error') : prizeText(this.reward);
    r.querySelector('.trip-reader').textContent = [prompt, stock, reward, ...labels].filter(Boolean).join('. ');
    this.shore.sync(q, move, this.calm);
  }

  stock() {
    const q = this.q, b = q.board;
    if (q.state === 'won') {
      const parts = this.rewardFailed ? t('garden.reward_error') : prizeText(this.reward, true, true).split(' · ').map(part => `<span>${part}</span>`).join('');
      const reward = !parts ? '' : this.reward?.seed != null ?
        `<button id="trip-plant" class="trip-prize" aria-label="${t('result.plant')}" title="${t('result.plant')}">${parts} ›<b>${t('result.plant')}</b></button>` :
        `<small class="trip-prize">${parts}</small>`;
      if (this.early) return '⭐' + reward;
      const fact = b.remainder ? `${b.total} = ${b.counts.length} × ${b.counts[0]} + ${b.remainder}`
        : `${b.total} ÷ ${b.counts.length} = ${b.counts[0]}`;
      return `<b class="trip-fact">${fact}</b>${reward}`;
    }
    if (['pair', 'small'].includes(q.state)) {
      const rows = b.counts.map((n) => q.state === 'small' ? 2 : b.pile === b.total ? 1 : n);
      const least = Math.min(...rows);
      return `<div class="matching">${rows.map((n) => `<div>${Array.from({ length: Math.max(...rows, 1) },
        (_, j) => `<i class="${j < least ? 'paired' : j < n ? 'single' : 'missing'}"></i>`).join('')}</div>`).join('')}</div>`;
    }
    return `<b>${this.text('left', { n: b.pile })}</b>
      <div class="cargo-row ${q.task.scene}">${Array.from({ length: b.total },
    (_, i) => `<i class="${i < b.pile ? '' : 'gone'}"></i>`).join('')}</div>`;
  }

  draw(dt) {
    this.shore.draw(this.game.world.renderer, dt / 1000, this.calm, this.q.state === 'won');
    if (!this.shore.picnic) this.placeTargets();
  }

  placeTargets() {
    this.targets.forEach((el, i) => {
      const v = this.shore.positions[i];
      const y = Math.min(v.y, this.targetBottom ?? Infinity);
      el.style.transform = `translate3d(${v.x.toFixed(1)}px,${y.toFixed(1)}px,0) translate(-50%,calc(-100% + 24px))`;
    });
  }

  home() {
    this.profile.flags.atFerry = false;
    persistNow();
    this.game.startHub();
  }

  exit() {
    this.exited = true;
    clearTimeout(this.hand);
    this.observer?.disconnect();
    this.shore?.dispose();
  }
}
