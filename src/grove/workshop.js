import { friend } from '../screens/figures.js';
import { render } from '../screens/core.js';
import { reducedMotion } from '../a11y.js';
import { activeProfile, settings, persistNow } from '../state.js';
import { audio } from '../audio.js';
import { showHud } from '../hud.js';
import { earlyYears } from './content.js';
import { goal, turned, keepDesign, readDesign, strings, counts } from './lanterns.js';
import { plantReward, saveRound } from './rewards.js';
import { prizeText } from '../atlas/seedprize.js';
import { t } from '../i18n.js';
import { Festival, solutions } from './festival.js';
import { festivalCues } from './festival-cues.js';
import { narrator } from './words.js';
import { Twilight } from './twilight.js';
import './ferry.css';
import './workshop.css';

const say = narrator(festivalCues);
const controls = [
  ['rows', 'removeRow', 'addRow', strings],
  ['each', 'removeLight', 'addLight', counts],
];

export class Workshop {
  constructor(game) {
    this.game = game;
    this.profile = game.profile;
    this.lang = settings().lang;
    this.early = earlyYears(this.profile.curriculum);
    this.calm = reducedMotion();
    this.puzzle = this.freshPuzzle(this.profile.workshop);
  }

  freshPuzzle(design) {
    const p = new Festival(design);
    const history = this.profile.trail?.lanterns;
    if (!p.lit && history) {
      // Prefer a new arrangement, then the longest ago, even after reload.
      const rows = strings.find((r) => !history.recent.includes(r)) ?? history.recent.at(-1);
      if (strings.includes(rows)) p.target = { rows, rotate: false };
    }
    return p;
  }

  text(id, vars) { return say(id, this.lang, vars); }
  el(id) { return this.root.querySelector('#fest-' + id); }

  enter() {
    const g = this.game;
    showHud(false);
    g.clearPlace();
    g.player = g.pet = g.duel = null;
    audio.music('score:lanterns');
    audio.ambience('hub');
    this.world = new Twilight();
    this.profile.flags.atFerry = false;
    persistNow();
    const button = (id, label) => `<button type="button" id="fest-${id}"
      aria-label="${this.text(id)}" title="${this.text(id)}">${label ?? this.text(id)}</button>`;
    const root = this.root = render(`
      <header>
        <nav>
          ${button('island', `🏝️ <span>${this.text('island')}</span>`)}
          <div id="fest-score" role="img"></div>
          ${button('help') + button('share') + button('back')}
        </nav>
        <div class="trip-cue">${friend('🐵')}<strong id="fest-prompt"></strong></div>
      </header>
      <div id="fest-bay" aria-hidden="true"></div>
      <div class="fest-tools">
        ${button('paint', '🎨')}
        <div id="fest-tally"><b id="fest-fact"></b><span id="fest-delta"></span></div>
        ${button('turn', '↻')}
      </div>
      <div class="fest-actions">
        ${controls.map(([id, minus, plus]) => `<div class="fest-step" role="group" aria-label="${this.text(id)}">
          <span>${this.text(id)}</span>${button(minus, '−')}<b id="fest-${id}"></b>${button(plus, '+')}</div>`).join('')}
        ${button('another') + button('keep') + button('remove')}
        <button id="fest-plant" aria-label="${t('result.plant')}" title="${t('result.plant')}">🌱<span> ${t('result.plant')}</span></button>
        <button id="fest-retry" aria-label="${t('result.retry')}">↻ ${t('result.retry')}</button>
      </div>
      <div class="sr-only" role="status" aria-atomic="true"></div>`, 'grove-screen workshop-screen');
    root.onclick = (event) => {
      const button = event.target.closest('button');
      if (button && !button.hidden && !button.disabled) this.act(button.id.slice(5));
    };
    root.onkeydown = (event) => {
      if (event.key === 'Escape') this.act(this.owner ? 'back' : 'island');
      if (!event.repeat && event.key.toLowerCase() === 'e' && !this.puzzle.lit) this.act('help');
    };
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(root);
    this.observer.observe(this.el('bay'));
    this.refresh();
    return true;
  }

  act(action) {
    const p = this.puzzle;
    const wasLit = p.lit;
    const found = p.found.size;
    this.notice = null;
    if (action === 'island') return this.game.startHub();
    if (p.pending) {
      if (action === 'retry') {
        this.collect();
        this.refresh();
        this.el(p.pending ? 'retry' : 'another').focus({ preventScroll: true });
      }
      return;
    }
    if (action === 'plant' && !this.owner && this.profile === activeProfile()) {
      return plantReward(this.game, this.profile, p.reward, () => this.game.startHub());
    }
    if (action === 'back') {
      this.puzzle = this.owner;
      this.owner = null;
    } else if (action === 'share') {
      // Only a copy of the validated design passes to the other player.
      // Keep every guest action ephemeral, including their solution set.
      this.owner = p;
      this.puzzle = new Festival(p.design);
      this.puzzle.another(this.early);
      this.puzzle.found.clear();
    } else if (action === 'help') {
      this.notice = p.hint();
      if (this.notice) p.helped = true;
    } else if (action === 'keep' || action === 'remove') {
      if (this.owner || !p.lit) return;
      const saved = keepDesign(this.profile, action === 'keep' ? p.design : null, activeProfile, persistNow);
      if (saved && action === 'keep') return this.game.startHub();
      this.notice = saved ? 'removed' : 'failed';
    } else if (action === 'another') {
      p.reward = null;
      if (p.found.size === solutions.length) {
        this.puzzle = this.freshPuzzle();
        this.puzzle.paint = p.paint;
      } else p.another(this.early);
    } else if (!p.move(action)) return;
    if (action === 'turn') p.reward = null;
    if (this.puzzle === p && !this.owner && p.lit && p.found.size > found) {
      p.pending = { id: 'lanterns', key: p.board.rows, round: p.board.rows,
        level: this.profile.trail?.lanterns?.level ?? 1, helped: p.helped };
      this.collect();
    }
    if (p.lit) p.helped = false;
    if (this.puzzle.lit && (!wasLit || action === 'turn')) audio.sfx('correct');
    else audio.sfx('drop', { pitch: .85 + this.puzzle.board.each * .084 });
    this.refresh(action === 'turn' && !this.calm);
    if (p.pending) return this.el('retry').focus({ preventScroll: true });
    if (document.activeElement?.closest('[hidden],:disabled') || document.activeElement === document.body) {
      this.root.focus({ preventScroll: true });
    }
  }

  collect() {
    const p = this.puzzle;
    if (this.game.profile === this.profile && activeProfile() === this.profile && this.root.isConnected) {
      p.reward = saveRound(this.profile, p.pending, persistNow);
      if (p.reward) p.pending = null;
    }
  }

  cue(saved, complete) {
    const { lit, target } = this.puzzle;
    if (this.notice) return this.text(this.notice);
    if (lit) return this.text(complete ? 'three' : saved ? 'saved' : 'lit');
    if (!target) return this.text('goal');
    return this.text(this.owner ? 'together' : target.rotate ? 'rotate' : 'next', { n: target.rows });
  }

  refresh(turning = false) {
    const p = this.puzzle, { board, lit, target } = p;
    const { total, each, rows } = board;
    const kept = readDesign(this.profile.workshop);
    const saved = !this.owner && lit && kept?.rows === rows && kept.paint === p.paint;
    const complete = p.found.size === solutions.length;
    const receipt = lit && (p.pending ? t('garden.reward_error') : prizeText(p.reward, true, true));
    const cue = [this.cue(saved, complete), receipt].filter(Boolean).join(' · ');
    const score = this.text('score', { n: p.found.size });
    const delta = total === goal ? lit ? '' : this.text('different', { n: target.rows })
      : this.text(total < goal ? 'less' : 'extra', { n: Math.abs(goal - total) });
    this.el('prompt').textContent = cue;
    this.el('score').setAttribute('aria-label', score);
    this.el('score').textContent = '★'.repeat(p.found.size) + '☆'.repeat(solutions.length - p.found.size);
    this.el('fact').textContent = this.early ? `${total} / ${goal}` : `${rows} × ${each} = ${total}`;
    this.el('delta').textContent = delta;
    this.el('help').hidden = lit;
    this.el('share').hidden = !lit || !!this.owner || !!p.pending;
    this.el('retry').hidden = !p.pending;
    this.el('plant').hidden = !lit || !!this.owner || p.reward?.seed == null;
    this.el('paint').disabled = !!p.pending;
    this.el('back').hidden = !this.owner;
    this.el('island').hidden = !!this.owner;
    this.el('turn').disabled = !!p.pending || !turned(board);
    this.el('keep').hidden = !lit || saved || !!this.owner || !!p.pending;
    this.el('remove').hidden = !saved || !!p.pending;
    this.el('another').hidden = !lit || !!p.pending;
    this.el('another').textContent = this.text(complete ? 'again' : 'another');
    this.el('another').setAttribute('aria-label', this.el('another').textContent);
    this.el('another').title = this.el('another').textContent;
    for (const [id, minus, plus, range] of controls) {
      this.el(id).textContent = board[id];
      this.el(id).parentNode.hidden = lit;
      this.el(minus).disabled = board[id] === range[0];
      this.el(plus).disabled = board[id] === range.at(-1);
    }
    const r = this.root;
    r.classList.toggle('guest', !!this.owner);
    r.classList.toggle('bright', lit);
    r.querySelector('.suggested')?.classList.remove('suggested');
    if (this.notice === p.hint() && this.notice) this.el(this.notice).classList.add('suggested');
    r.querySelector('[role=status]').textContent = [
      cue, prizeText(p.reward), this.text('count', { r: rows, n: each, total }), delta, this.text('paint' + p.paint), score,
    ].filter(Boolean).join('. ');
    this.world.sync(p, turning);
    this.resize();
  }

  resize() {
    if (this.root.isConnected) this.world.resize(this.root.clientWidth, this.root.clientHeight,
      this.el('bay').getBoundingClientRect());
  }

  draw(dt) { this.world.draw(this.game.world.renderer, dt / 1000, this.calm); }

  exit() {
    this.observer?.disconnect();
    this.world?.dispose();
  }
}
