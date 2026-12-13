import { t } from '../i18n.js';
import { Shares } from '../math/sharing.js';
import { tween, ease } from '../anim.js';
import { audio } from '../audio.js';
import { makeProp, makeTextSprite } from '../entities.js';
import { PROPS } from '../models.js';
import { VerbBase } from './VerbBase.js';
import { fxShareDeal } from './verbfx.js';

// Whole coconuts are dealt in rounds. The remainder stays on the stump.

export class ShareVerb extends VerbBase {
  begin() {
    const { place, problem, hud } = this.ctx;
    const { total, baskets } = problem.model.params;
    this.total = total;
    this.shares = new Shares(total, baskets);
    const stump = (place.markers.m || [])[0];
    this.stumpPos = stump ? { x: stump.x, z: stump.z } : { x: 2, z: 2 };
    if (stump) {
      this.stumpMesh = makeProp(PROPS.stump, 0.5, 'prop:stump');
      this.stumpMesh.position.copy(place.worldPos(stump.x, stump.z));
      place.group.add(this.stumpMesh);
      place.registerPickable(this.stumpMesh, this.stumpPos, { anchorY: 0.3 });
      place.cellAt(stump.x, stump.z).walk = false;
    }
    // pile display — tapping the floating 🥥 count means the stump (take-back)
    this.pileSprite = makeTextSprite('🥥 ' + this.shares.pile, { bg: '#fff8ec', scale: 0.8 });
    this.pileSprite.position.copy(place.worldPos(this.stumpPos.x, this.stumpPos.z, 1.0));
    place.group.add(this.pileSprite);
    place.registerPickable(this.pileSprite, this.stumpPos, { magnet: 0 });
    // choose nearest k baskets
    const all = (place.markers.B || []).slice()
      .sort((a, b) =>
        (Math.abs(a.x - this.stumpPos.x) + Math.abs(a.z - this.stumpPos.z)) -
        (Math.abs(b.x - this.stumpPos.x) + Math.abs(b.z - this.stumpPos.z)));
    this.baskets = all.slice(0, baskets).map((b) => {
      const mesh = makeProp(PROPS.basket, 0.42, 'prop:basket');
      mesh.position.copy(place.worldPos(b.x, b.z));
      place.group.add(mesh);
      place.registerPickable(mesh, b, { anchorY: 0.25 });
      const label = makeTextSprite('0', { bg: '#fff8ec', scale: 0.6 });
      label.position.copy(place.worldPos(b.x, b.z, 0.85));
      place.group.add(label);
      place.registerPickable(label, b, { magnet: 0 });
      return { x: b.x, z: b.z, count: 0, mesh, label, order: [] };
    });
    hud.setAction('✅', { label: t('cue.check_share') });
  }

  // Guide, hint and check all read the same live pile. A final incomplete
  // round belongs on the stump, even when there are still coconuts to tap.
  guide() {
    const b = this.shares;
    const prompt = this.ctx.problem.prompt;
    const task = t(prompt.key, prompt.vars);
    if (b.fair) {
      const result = t(b.remainder ? 'cue.share_rest' : 'cue.share_each', { each: b.counts[0], left: b.pile });
      const ready = result + ' ' + t('cue.check_now');
      return { id: 'share_ready', text: ready, hint: ready, result };
    }
    if (b.pile < b.remainder) {
      const take = t('cue.leave_rest');
      return { id: 'take_back', text: take, hint: take };
    }
    if (b.even) return { id: 'share_more', text: task, hint: t('ex.share_more') };
    // Undo is only needed if a basket already holds more than its fair
    // share. Halfway through a round the smaller baskets can still catch up.
    const extra = Math.max(...b.counts) * b.counts.length > b.total;
    return { id: 'compare', text: task, hint: extra ? [t('ex.unfair_share'), t('cue.take')] : t('cue.fewest') };
  }

  refreshLanguage() {
    const { hud } = this.ctx;
    const guide = this.guide();
    hud.setInstruction(this.done ? guide.result : guide.text);
    hud.setAction('✅', { label: t('cue.check_share'), ready: this.shares.fair && !this.done });
    if (this.done) hud.solveBanner(this.solvedEquation());
  }

  solvedEquation() {
    const { total, counts, pile } = this.shares;
    return pile ? `${total} = ${counts.length} × ${counts[0]} + ${pile}` :
      `${total} ÷ ${counts.length} = ${counts[0]}`;
  }

  _updateLabel(b) {
    const { place } = this.ctx;
    place.unregisterPickable(b.label);
    place.group.remove(b.label);
    b.label = makeTextSprite(String(b.count), { bg: '#fff8ec', scale: 0.6 });
    b.label.position.copy(place.worldPos(b.x, b.z, 0.85));
    place.group.add(b.label);
    place.registerPickable(b.label, b, { magnet: 0 });
  }

  _updatePile() {
    const { place } = this.ctx;
    place.unregisterPickable(this.pileSprite);
    place.group.remove(this.pileSprite);
    this.pileSprite = makeTextSprite('🥥 ' + this.shares.pile, { bg: '#fff8ec', scale: 0.8 });
    this.pileSprite.position.copy(place.worldPos(this.stumpPos.x, this.stumpPos.z, 1.0));
    place.group.add(this.pileSprite);
    place.registerPickable(this.pileSprite, this.stumpPos, { magnet: 0 });
    this.refreshLanguage();
  }

  _basketAt(x, z) { return this.baskets.find((b) => b.x === x && b.z === z); }

  _drop(b) {
    const index = this.baskets.indexOf(b);
    if (this.done || !this.shares.deal(index)) return;
    const { place } = this.ctx;
    b.count = this.shares.counts[index];
    this._updateLabel(b);
    this._updatePile();
    // coconut arcs from stump to basket
    const coco = makeProp(PROPS.coconut, 0.22, 'prop:coconut');
    const from = place.worldPos(this.stumpPos.x, this.stumpPos.z, 0.6);
    const to = place.worldPos(b.x, b.z, 0.3);
    coco.position.copy(from);
    place.group.add(coco);
    audio.sfx('pick', { pitch: 1 + b.count * 0.04 });
    tween({
      ms: 320, ease: ease.linear,
      onUpdate: (v, k) => {
        coco.position.lerpVectors(from, to, k);
        coco.position.y = from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * 0.7;
      },
      onDone: () => {
        place.group.remove(coco);
        if (this.destroyed) return;
        audio.sfx('drop');
        fxShareDeal(this.ctx, { basket: b, fair: false });
      },
    });
  }

  _take() {
    if (this.done) return;
    const move = this.shares.undo();
    if (!move) { audio.sfx('boop'); return; }
    const b = this.baskets[move.to];
    b.count = this.shares.counts[move.to];
    audio.sfx('swoosh');
    this._updateLabel(b);
    this._updatePile();
  }

  showModel() {
    // the baskets are the model — bounce them as a nudge
    for (const [i, b] of this.baskets.entries()) {
      const m = b.mesh;
      tween({ ms: 360, delay: i * 70, onUpdate: (v, k) => { m.position.y = this.ctx.place.worldPos(b.x, b.z).y + Math.sin(k * Math.PI) * 0.18; } });
    }
    audio.sfx('click');
    return true;
  }

  onCellTap(x, z) {
    const b = this._basketAt(x, z);
    if (b) { this._drop(b); return true; }
    if (x === this.stumpPos.x && z === this.stumpPos.z) { this._take(); return true; }
    return false;
  }

  onArrive(x, z) {
    // walking onto a basket deals one — but only when it's the destination,
    // so pathing across a basket doesn't scatter coconuts by accident
    if (this.ctx.player.queue.length > 0) return;
    const b = this._basketAt(x, z);
    if (b) this._drop(b);
  }

  onKey(code) {
    // keyboard players need a take-back too (stump is tap-only otherwise)
    if (code === 'Backspace' || code === 'KeyX') { this._take(); return true; }
    return false;
  }

  onAction() {
    if (this.done) return;
    const { problem } = this.ctx;
    const { remainder } = problem.model.params;
    const { counts, even, fair } = this.shares;
    if (fair) {
      this.done = true;
      this.ctx.hud.setActionReady(false);
      this.ctx.hud.setInstruction(this.guide().result);
      for (const b of this.baskets) {
        fxShareDeal(this.ctx, { basket: b, fair: true });
        this.ctx.particles.confetti(this.ctx.place.worldPos(b.x, b.z, 0.5), 12);
      }
      if (remainder > 0) {
        this.ctx.onTreat?.('berry', remainder, this.ctx.place.worldPos(this.stumpPos.x, this.stumpPos.z, 0.7));
      }
      this.ctx.resolve(true, { tag: 'correct', value: counts[0] });
    } else if (!even) {
      // wobble unfair baskets
      const max = Math.max(...counts);
      for (const b of this.baskets) {
        if (b.count === max) {
          const m = b.mesh;
          tween({ ms: 380, onUpdate: (v, k) => { m.rotation.z = Math.sin(k * Math.PI * 4) * 0.15; } });
        }
      }
      this.ctx.resolve(false, { tag: 'unfair_share', value: counts.join(',') });
    } else if (this.shares.pile > remainder) {
      this.ctx.resolve(false, { tag: 'share_more', value: this.shares.pile });
    } else {
      this.ctx.resolve(false, { tag: 'remainder_ignored', value: counts[0] });
    }
  }

  destroy() {
    this.destroyed = true;
    super.destroy();
    const { place } = this.ctx;
    if (this.stumpMesh) { place.unregisterPickable(this.stumpMesh); place.group.remove(this.stumpMesh); }
    place.unregisterPickable(this.pileSprite);
    place.group.remove(this.pileSprite);
    for (const b of this.baskets) {
      place.unregisterPickable(b.mesh);
      place.unregisterPickable(b.label);
      place.group.remove(b.mesh);
      place.group.remove(b.label);
    }
    this.ctx.hud.setAction(null);
  }
}
