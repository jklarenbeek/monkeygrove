// The same cells as ray picking, with larger, keyboard-accessible labels
// on small screens. No answer is inferred or submitted by the presenter.
import { mathText, t } from './i18n.js';
import { formatEquation } from './hud.js';

const CROSSED = 1e5; // a detour of 300 pixels is better than a stem through a number
const HIDDEN = 60 ** 2; // and one of 60 pixels better than a number in front of the explorer
const QUIET = 8000, POINT = 1600; // ms without a touch before a hand helps a newcomer, and how long it stays at one stone

function markers(verb, kind) {
  if (kind === 'share') {
    const all = verb.baskets.map((cell, index) => ({
      cell, text: String(cell.count), label: t('cue.bucket', { i: index + 1, n: cell.count }),
    }));
    const n = verb.shares.pile;
    all.push({ cell: verb.stumpPos, text: '↶ 🥥 ' + n, label: t('cue.undo', { n }), undo: true });
    return all;
  }
  if (kind !== 'fetch') return [];
  // From the back of the board to the front. The verb puts the right stone first in its list, and the
  // order here is what a screen reader says and which label gets the best spot: it must tell nothing.
  const all = verb.stones.filter((s) => !s.taken).sort((a, b) => a.x + a.z - b.x - b.z || a.x - b.x).map((cell) => ({
    cell, text: mathText(cell.choice.value), label: mathText(cell.choice.value),
  }));
  const altar = verb.ctx.place.markers.A?.[0];
  if (altar && verb.ctx.player.carrying) all.push({ cell: altar, text: '✨', label: t('cue.altar') });
  return all;
}

export class TouchBoard {
  constructor(game) {
    this.game = game;
    this.since = performance.now();
    const host = this.host = document.createElement('div');
    host.id = 'touch-board';
    document.getElementById('hud').prepend(host);
    this.buttons = [];
    const verb = game.verb;
    if (game.problem.kind === 'array') {
      const row = document.createElement('div');
      row.className = 'bed-size';
      this.axes = ['z', 'x'].map((axis) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.onclick = () => {
          verb.ctx.hud.hideBubble();
          verb.grow(axis);
        };
        row.append(button);
        return button;
      });
      host.append(row);
    }
    if (game.problem.kind === 'numberline') {
      const track = document.createElement('input');
      track.type = 'range';
      track.min = 0;
      track.max = verb.n - 1;
      track.value = 0;
      track.setAttribute('aria-label', t('cue.vine'));
      track.onchange = () => game.inputTapCell(verb.tiles[Number(track.value)]);
      this.track = track;
      const line = document.createElement('label');
      line.className = 'vine-track';
      line.append(String(verb.lo), track, String(verb.hi));
      host.append(line);
    }
  }

  update(dt) {
    // Limit layout reads while the camera is following a moving avatar.
    this.elapsed = (this.elapsed ?? 90) + dt;
    if (this.elapsed < 58) return;
    this.elapsed = 0;
    const { game: g, host, buttons } = this;
    if (!g.verb || !g.problem || g.mode !== 'chamber') return;
    if (this.axes) {
      const { rows, cols } = g.verb._panel();
      for (const [i, n] of [rows || 1, cols || 1].entries()) {
        const button = this.axes[i];
        const text = (i === 0 ? '↕ ' : '↔ ') + n;
        if (button.textContent !== text) {
          button.textContent = text;
          button.setAttribute('aria-label', t(i === 0 ? 'cue.rows' : 'cue.cols', { n }));
        }
      }
      return;
    }
    if (this.track) {
      if (!this.track.matches(':active')) {
        const i = g.verb.tiles.findIndex((v) => v.x === g.player.x && v.z === g.player.z);
        if (i >= 0) this.track.value = i;
      }
      return;
    }
    const items = markers(g.verb, g.problem.kind);
    const spots = [];
    const h = window.innerHeight, w = window.innerWidth;
    const size = document.documentElement.classList.contains('large-text') ? 64 : w >= 740 && h >= 600 ? 60 : 48;
    const mobile = w <= 760 || h <= 480;
    // A wrapped sharing instruction can also extend into the board on a tablet.
    const header = mobile ? 'top-stack' : 'banner';
    const top = mobile || g.verb.shares ? document.getElementById(header).getBoundingClientRect().bottom + 31 : 112;
    const floor = mobile ? h - 102 : h - 100 - size;
    for (const [i, { cell, text, label, undo }] of items.entries()) {
      if (!buttons[i]) {
        const button = document.createElement('button');
        button.type = 'button';
        button.innerHTML = '<span></span>';
        host.append(button);
        buttons.push(button);
      }
      const btn = buttons[i];
      if (btn.cell !== cell) {
        btn.cell = cell;
        // On a slow device the label can outlive its stone for a moment.
        btn.onclick = () => { if (!cell.taken) g.inputTapCell(cell); };
      }
      if (btn.said !== text) {
        btn.said = text;
        // A fraction stands on the stone as it stands in the question.
        if (/^[\d\s]+\/\d+$/.test(text)) btn.firstChild.innerHTML = formatEquation(text);
        else btn.firstChild.textContent = text;
      }
      if (btn.getAttribute('aria-label') !== label) btn.setAttribute('aria-label', label);
      btn.classList.toggle('undo-share', !!undo);
      if (!undo) spots.push({ btn, p: g.world.screenPos(g.place.worldPos(cell.x, cell.z, .83)) });
    }
    while (buttons.length > items.length) buttons.pop().remove();
    this.point();
    // Most of the time nobody moves and every label can stay where it is.
    const sight = [w, h, top, size, ...spots.flatMap(({ p }) => [Math.round(p.x * 2), Math.round(p.y * 2)])].join();
    if (sight === this.sight) return;
    this.sight = sight;
    const points = [];
    // Where the explorer began, not where they are now: a number never moves because somebody walks.
    this.home ??= g.player && { x: g.player.x, z: g.player.z };
    const me = this.home && g.world.screenPos(g.place.worldPos(this.home.x, this.home.z, .4));
    for (const { btn, p } of spots) {
      // Keep each 48px button clear of the others and of the cue. A small
      // stem still points to the exact stone when a label needs offsetting.
      const { x, y } = separate(points, p, w, top, floor, size, me);
      points.push({ x, y, stone: p });
      btn.hidden = p.x < 0 || p.y < 0 || p.x > w || p.y > h;
      // The stone carries the same number. Two of them would peep out from behind each other.
      if (btn.cell.label) btn.cell.label.visible = btn.hidden;
      btn.style.left = x - size / 2 + 'px';
      btn.style.top = y - size / 2 + 'px';
      const dx = p.x - x, dy = p.y - y + 9;
      btn.style.setProperty('--stem', Math.hypot(dx, dy) + 'px');
      btn.style.setProperty('--angle', (Math.atan2(dy, dx) - Math.PI / 2) + 'rad');
    }
  }

  // Until the first right answer of all, a hand shows a child who waits what to do. It goes past every
  // stone in turn, so it never tells the answer. Whoever carries a stone sees where to bring it.
  point() {
    const { game: g, buttons } = this, quiet = performance.now() - Math.max(this.since, g.idle?.last ?? Infinity) - QUIET;
    const stones = quiet > 0 && g.problem.kind === 'fetch' && !g.profile.stats.correct ? buttons.filter(b => !b.hidden) : [];
    const at = g.player?.carrying ? stones.find(b => !b.cell.choice) : stones[Math.floor(quiet / POINT) % stones.length];
    if (at === this.pointed) return;
    this.pointed?.classList.remove('pointed');
    at?.classList.add('pointed');
    this.pointed = at;
  }

  destroy() {
    for (const { cell } of this.buttons) if (cell?.label) cell.label.visible = true;
    this.host.remove();
  }
}

// How far a number is from the stem between a label and its stone.
function away(q, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, long = dx * dx + dy * dy;
  const k = long ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / long)) : 0;
  return Math.hypot(q.x - a.x - dx * k, q.y - a.y - dy * k);
}

// A free spot for a label as near to its stone as possible. No stem may cross a number
// when there is another way, and none hides the explorer (`me`) when there is one nearby.
export function separate(points, p, w, top, floor, size = 48, me = null) {
  const margin = size / 2 + 4;
  const x = Math.round(Math.max(margin, Math.min(w - margin, p.x)));
  const y = Math.round(Math.max(top, Math.min(floor, p.y - 14)));
  const clear = (cx, cy) => !points.some((q) => Math.abs(q.x - cx) < size + 4 && Math.abs(q.y - cy) < size + 2);
  const crosses = (cx, cy) => points.some(q => away(q, { x: cx, y: cy }, p) < size * .4 || (q.stone && away({ x: cx, y: cy }, q, q.stone) < size * .4));
  const hides = (cx, cy) => !!me && Math.abs(me.x - cx) < size / 2 + 10 && Math.abs(me.y - cy) < size / 2 + 12;
  if (clear(x, y) && !crosses(x, y) && !hides(x, y)) return { x, y };
  let best = { x, y }, cost = Infinity;
  for (let cx = margin; cx <= w - margin; cx += 8) {
    for (let cy = top; cy <= floor; cy += 8) {
      let d = (cx - x) ** 2 + (cy - y) ** 2;
      if (d >= cost || !clear(cx, cy)) continue;
      if (crosses(cx, cy)) d += CROSSED;
      if (hides(cx, cy)) d += HIDDEN;
      if (d >= cost) continue;
      cost = d;
      best = { x: cx, y: cy };
    }
  }
  return best;
}
