// Banana Duel: hot-seat pass-and-play + seeded challenge codes (no server).
// Fairness: each round's problems are pre-generated from a neutral math state
// with a shared seed, so both players face IDENTICAL chambers. Answers are
// still recorded into each player's real profile (duel practice counts).
import { createMathState, nextProblem, recordResult } from './mathengine.js';
import { ensureHostable } from './chamber/board.js';
import { gardenPrize } from './atlas/grove.js';
import { prizeText } from './atlas/seedprize.js';
import { settings, profiles, selectProfile } from './state.js';
import { explorerName, prepareLocale, setPageLanguage, t } from './i18n.js';
import { Rng } from './rng.js';
import { refreshLabels } from './hud.js';
import { audio } from './audio.js';
import { BALANCE } from './config.js';
import { esc, render as screen, WORLD_EMOJI } from './screens/core.js';
import { button, heading, open } from './ui.js';
import { dressUp, explorer, shown } from './screens/figures.js';
import './duel.css';

const ROUNDS = 3;
const render = html => screen(html, 'opaque duel-round');

// Pre-generate identical problem sets: rounds × problemsPerChamber.
export function generateDuelProblems(seed, world, rounds = ROUNDS) {
  const out = [];
  for (let r = 0; r < rounds; r++) {
    const math = createMathState();
    const rng = new Rng(seed * 31 + r * 7 + 1);
    const probs = [];
    for (let i = 0; i < BALANCE.problemsPerChamber; i++) {
      // all problems in a round share the first problem's kind so the chamber
      // can host them all — keeps duels deterministic (no mid-round rerolls)
      const opts = i > 0 ? { world, rng, kind: probs[0].kind } : { world, rng };
      let p = ensureHostable(nextProblem(math, opts), math, { world, rng });
      if (i > 0 && p.kind !== probs[0].kind) {
        p = ensureHostable(
          nextProblem(math, { world, rng, kind: 'fetch', skill: p.skillId }),
          math, { world, rng },
        );
      }
      probs.push(p);
      // advance the neutral state so the round ramps a little
      recordResult(math, p, { correct: true, usedHint: false, ms: 4000 });
    }
    out.push(probs);
  }
  return out;
}

export class Duel {
  constructor(game, playerIds, world, seed, { soloChallenge = false, code = null, partner = null, onDone = null } = {}) {
    this.game = game;
    this.world = world;
    this.seed = seed;
    this.code = code;
    this.solo = soloChallenge;
    this.partner = partner; // someone elsewhere: { name, score }, see openings.js
    this.onDone = onDone;
    this.players = playerIds.map((id) => ({
      id, get name() { return explorerName(profiles().find(p => p.id === id)) || '?'; }, score: 0, earned: 0,
    }));
    this.roundsProblems = generateDuelProblems(seed, world);
    this.round = 0;       // 0-based
    this.turn = 0;        // index into players
    this.queue = [];
    this.rng = new Rng(seed ^ 0x5eed);
  }

  start() { this._interstitial(); }

  // Everybody who plays, each as its own explorer, with the stars so far. `now` stands in front.
  _pair(now = null, step = () => '') {
    const all = [...this.players, ...this.partner ? [this.partner] : []];
    return `<div class="duel-pair${now ? '' : ' level'}">${all.map(p => `<div class="duel-who${p === now ? ' now' : ''}" data-step="${step(p)}">
      ${explorer(profiles().find(one => one.id === p.id) || {})}
      <b>${esc(p.name)}<span class="sr-only">: </span></b><i>⭐ ${p.score == null ? '⏳' : Number(p.score)}</i></div>`).join('')}</div>`;
  }

  _receipt(player) {
    if (!player?.chest) return '';
    return `<div class="duel-receipt" role="status"><b>${esc(player.name)}</b>
      <span>${esc(player.chest.rewards.join(' · '))}</span>
      ${player.chest.duelPrize ? esc(prizeText(player.chest.duelPrize, false)) : ''}</div>`;
  }

  _interstitial(last) {
    const pl = this.players[this.turn];
    const el = render(`
      <div style="flex:1"></div>
      <h2>⚔️ ${t('duel.title')}</h2>
      <div class="card" style="text-align:center">
        ${this._pair(pl)}
        <div style="font-size:calc(22px * var(--text-scale));font-weight:900;margin:8px 0">${t('duel.turn', { name: esc(pl.name) })}</div>
        <div style="color:var(--ink-soft);font-weight:700">${t('duel.round', { n: this.round + 1, total: this.roundsProblems.length })}</div>
        ${this._receipt(last)}
      </div>
      <button class="btn green" id="duel-go">${t('title.start')}</button>
      <div style="flex:2"></div>
    `);
    el.querySelector('#duel-go').addEventListener('click', () => {
      if (!el.isConnected) return;
      audio.sfx('click');
      this._playTurn(el);
    });
  }

  async _playTurn(el) {
    const pl = this.players[this.turn];
    const g = this.game;
    const chosen = profiles().find(p => p.id === pl.id);
    if (!chosen || this.starting) return;
    this.starting = true;
    const token = g.flowToken;
    try {
      await prepareLocale(settings().nextLanguage || chosen.lang);
    } finally { this.starting = false; }
    if (!el.isConnected || token !== g.flowToken || !profiles().includes(chosen)) return;
    this.queue = this.roundsProblems[this.round].slice();
    g.profile = selectProfile(pl.id);
    pl.before = g.profile.bananas;
    setPageLanguage(g.profile.lang);
    refreshLabels();
    g.duel = this;
    g.currentWorld = this.world;
    g.combo = 0;
    g.chamberIndex = this.round;
    g.refreshHudCounts();
    g.runChamber();
  }

  nextProblem() { return this.queue.shift(); }
  hasMore() { return this.queue.length > 0; }

  scoreCorrect(combo) {
    const pl = this.players[this.turn];
    pl.score += 10 + Math.min(10, (combo - 1) * 2);
  }

  scoreWrong() { /* no penalty — kindness everywhere */ }

  finishPrize(profile) {
    if (this.game.duel !== this || this.players[this.turn]?.id !== profile.id ||
        this.round + 1 !== this.roundsProblems.length || this.hasMore() ||
        this.game.solvedInChamber !== BALANCE.problemsPerChamber) return;
    return gardenPrize(profile, 0);
  }

  chamberDone(receipt) {
    const g = this.game, player = this.players[this.turn];
    if (g.duel !== this || player.id !== g.profile.id || this.finished) return;
    player.chest = receipt;
    player.earned += g.profile.bananas - player.before;
    g.duel = null; // detach while showing screens
    if (!this.solo && this.turn < this.players.length - 1) {
      this.turn++;
      const next = this.players[this.turn];
      const el = render(`
        <div style="flex:1"></div>
        <div class="card" style="text-align:center">
          ${this._receipt(player)}
          ${this._pair(next)}
          <div style="font-size:calc(22px * var(--text-scale));font-weight:900">${t('duel.pass', { name: esc(next.name) })}</div>
        </div>
        <button class="btn green" id="duel-go">${t('ui.ok')}</button>
        <div style="flex:2"></div>
      `);
      el.querySelector('#duel-go').addEventListener('click', () => { if (el.isConnected) this._interstitial(); });
      return;
    }
    this.turn = 0;
    this.round++;
    if (this.round < this.roundsProblems.length) {
      this._interstitial(player);
      return;
    }
    this._finish();
  }

  _finish() {
    if (this.finished) return;
    this.finished = true;
    const g = this.game, [a, b] = this.players;
    const winner = !b || a.score === b.score ? null : a.score > b.score ? a : b;
    // Somebody elsewhere may still have to play: then nobody stands on a step yet.
    const other = b || this.partner, open = other?.score === null || (other && other.score === undefined);
    const first = open || a.score === other?.score ? null : !other || a.score > other.score ? a : other;
    const step = p => open ? '' : !other ? '★' : !first || p === first ? 1 : 2;
    const title = this.solo ? '🏁 ' + t('duel.title') : winner
      ? t('duel.winner', { name: esc(winner.name), score: winner.score }) : t('duel.tie');
    const awards = this.players.map((player, index) => {
      const gift = player.chest?.duelPrize;
      if (!gift) return '';
      return `<div class="duel-receipt" role="status">
        <b>${esc(player.name)} · <span style="display:inline;white-space:nowrap">🍌 +${player.earned}</span></b>
        <span>${esc(player.chest.rewards.slice(1).join(' · '))}</span>
        <span>${esc(prizeText(gift, false))}</span>
        ${gift.seed == null ? '' : `<button class="btn green" id="duel-plant-${index}"
          aria-label="${esc(player.name)} · ${esc(t('result.plant'))}">🌱 ${esc(t('result.plant'))}</button>`}
      </div>`;
    }).join('');
    const el = render(`
      <div style="flex:1"></div>
      <h2>${title}</h2>
      <div class="card duel-end" style="text-align:center">
        ${this._pair(first, step)}
        ${awards}
        ${this.code ? `<div style="margin-top:10px;font-weight:800">${t('duel.code')} <b>${esc(this.code)}</b></div>` : ''}
      </div>
      <button class="btn soft" id="duel-done">${this.partner ? '🏝️ ' + t('result.home') : t('ui.ok')}</button>
      <div style="flex:2"></div>`);
    audio.sfx('chest');
    const token = g.flowToken;
    this.players.forEach((player, i) => {
      el.querySelector('#duel-plant-' + i)?.addEventListener('click', () => {
        if (el.isConnected && g.flowToken === token) g.plantDuelSeed(player.id, player.chest.duelPrize.seed + 1);
      });
    });
    el.querySelector('#duel-done').addEventListener('click', () => {
      if (el.isConnected && g.flowToken === token) this.partner ? g.startHub() : g.showTitle();
    });
    this.onDone?.({ world: this.world, seed: this.seed, score: this.players[0].score });
  }
}

// ---------- codes: W R SEED in base36, e.g. "G3-K7QZ2" ----------

export function makeCode(world, seed) {
  const w = { tide: 'T', garden: 'G', stump: 'S', vines: 'V' }[world] || 'G';
  return `${w}${ROUNDS}-${seed.toString(36).toUpperCase()}`;
}

export function parseCode(code) {
  const m = String(code).trim().toUpperCase().match(/^([TGSV])(\d)-([0-9A-Z]+)$/);
  if (!m) return null;
  const world = { T: 'tide', G: 'garden', S: 'stump', V: 'vines' }[m[1]];
  const seed = parseInt(m[3], 36);
  if (!world || !Number.isFinite(seed)) return null;
  return { world, seed };
}

// ---------- setup screen ----------

export function showDuelSetup(game) {
  const ps = profiles();
  let picked = [], world = 'garden', typed = '', code = '';
  const newSeed = () => (Math.random() * 2 ** 30) >>> 0;
  const draw = open(() => [
    ['button', { class: 'round-btn screen-close', id: 'duel-back', 'aria-label': t('nav.back'), on: { click: 'close' } }, '✖️'],
    heading(`⚔️ ${t('duel.title')}`),
    ['div', { class: 'tagline' }, t('duel.sub')],
    ['div', { class: 'card' },
      ['h3', {}, t('duel.pick2')],
      ['div', { class: 'tile-grid' }, ps.map(p => ['button', {
        class: 'tile pressable ' + (picked.includes(p.id) ? 'equipped' : ''), 'data-pid': p.id, 'aria-pressed': String(picked.includes(p.id)), on: { click: { action: 'pick', with: p.id } },
      }, ['div', { class: 't-icon' }, shown(explorer(p))], ['div', { class: 't-name' }, explorerName(p)]])]],
    ['div', { class: 'card' },
      ['div', { class: 'menu-row' }, Object.entries(WORLD_EMOJI).map(([w, emoji]) =>
        button(undefined, 'soft', { action: 'world', with: w }, `${emoji} ${t('world.' + w)}`,
          { 'data-world': w, 'aria-pressed': String(w === world), style: w === world ? 'outline:4px solid var(--sun)' : null }))]],
    ['div', { class: 'menu-row' }, button('duel-start', 'green', 'start', `⚔️ ${t('title.start')}`, { disabled: picked.length !== 2 })],
    ['div', { class: 'card' },
      ['h3', {}, `🔗 ${t('duel.code')}`],
      ['div', { style: 'font-size:calc(14px * var(--text-scale));color:var(--ink-soft);font-weight:700;margin-bottom:8px' }, t('duel.code_desc')],
      ['div', { class: 'menu-row' },
        button('code-make', 'soft', 'make', `✨ ${t('duel.code')}`),
        ['input', {
          id: 'code-in', placeholder: t('duel.enter_code'), maxlength: 12, value: typed, on: { input: 'type' },
          style: 'font-family:inherit;font-size:calc(17px * var(--text-scale));font-weight:800;padding:10px 14px;border-radius:14px;border:3px solid var(--cream-2);pointer-events:auto;user-select:text;width:170px;text-transform:uppercase',
        }],
        button('code-play', 'soft', 'play', `▶️ ${t('duel.play_code')}`)],
      ['div', { id: 'code-out', style: 'margin-top:10px;font-size:calc(24px * var(--text-scale));font-weight:900;text-align:center' }, code]],
  ], {
    close: () => game.showTitle(),
    pick(id) {
      picked = picked.includes(id) ? picked.filter(x => x !== id) : [...picked, id].slice(-2);
      audio.sfx('click');
    },
    world(w) { world = w; audio.sfx('click'); },
    start: () => new Duel(game, picked, world, newSeed()).start(),
    make() {
      typed = code = makeCode(world, newSeed());
      audio.sfx('sparkle');
    },
    type: (_, e) => { typed = e.currentTarget.value; },
    play() {
      const parsed = parseCode(typed);
      if (!parsed) return audio.sfx('boop');
      const me = picked[0] || game.profile?.id || ps[0]?.id;
      if (me) new Duel(game, [me], parsed.world, parsed.seed, {
        soloChallenge: true, code: makeCode(parsed.world, parsed.seed),
      }).start();
    },
  }, { className: 'opaque' });
  const page = draw();
  dressUp(game, ps, () => page.isConnected).then(changed => changed && draw());
}
