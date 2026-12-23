// MemoryProbe — the opt-in pre/post fact-recall check (docs/06 §7, Phase 3). A
// short run of bare fact questions over the child's anchored facts and comparable
// unanchored ones, timed, with no right/wrong pressure (the checkup's warm-nod
// contract). The first run is the 'pre' baseline, later ones 'post' — so the
// parents screen can show the pre→post change on anchored facts. Stored only on
// the device (no backend, docs/06 §4.8).
import * as screens from '../screens.js';
import { audio } from '../audio.js';
import { finishMemory, memoryTicket } from './completion.js';
import { buildProbe, gradeProbeItem } from './engine.js';

const now = () => (typeof performance !== 'undefined' ? performance.now() : 0);

export class MemoryProbe {
  constructor(game) {
    this.game = game;
  }

  start() {
    const g = this.game;
    this.items = buildProbe(g.profile, { size: 8 });
    if (!this.items.length) { g.startHub(); return; }
    this.i = 0;
    this.results = [];
    g.mode = 'probe';
    this.token = ++g.flowToken;
    this.collect = memoryTicket(g);
    screens.closeScreen();
    this.next();
  }

  next() {
    const item = this.items[this.i];
    if (!item) { this.finish(); return; }
    const index = this.i;
    this.startedAt = now();
    this.game.panels.showProbeItem({
      index: this.i,
      total: this.items.length,
      a: item.a,
      b: item.b,
      onSubmit: (value) => index === this.i && this.answer(value),
      onExit: () => this.game.startHub(),
    });
  }

  answer(value) {
    if (this.token !== this.game.flowToken || this.i >= this.items.length) return;
    const item = this.items[this.i];
    const { correct } = gradeProbeItem(item, value);
    this.results.push({ ...item, correct, ms: now() - (this.startedAt || 0) });
    audio.sfx(correct ? 'correct' : 'click'); // gentle — never a boop on a probe
    this.i += 1;
    screens.closeScreen();
    this.next();
  }

  finish() {
    const g = this.game;
    finishMemory(g, this.collect, {
      items: this.results, total: this.items.length, now: Date.now(),
    }, g.panels.showProbeDone);
  }
}
