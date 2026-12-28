// MemoryWalk — a loci journey over the LIVE hub (docs/06 §4.4): no new scene, no
// automatic departures. Mimi names the next restored landmark, the child physically walks
// there (the whole point of the method of loci), and a numpad question appears on
// arrival. The first content is skip-counting — the spatial twin of Kiki's
// Counting Song, so a correct stop reinforces the same times-table skill.
//
// It borrows hub mode ('walk'): the HubController's scene hooks all self-guard on
// mode==='hub', so during a walk taps just walk the player and no hub action
// fires. Arrival is detected by overriding the player's onArrive and testing
// adjacency to the landmark cell, so any approach path counts.
import { LOCI_EMOJI } from './data.js';
import { finishMemory, memoryTicket } from './completion.js';
import { t } from '../i18n.js';
import * as hud from '../hud.js';
import * as screens from '../screens.js';
import { audio } from '../audio.js';
import { addBananas, addEggPoints, persist, persistNow } from '../state.js';
import { reinforceSkill } from '../mathengine.js';
import { BALANCE } from '../config.js';
import { availableLoci, buildSkipWalk, gradeWalkStop, makeWalkCode } from './engine.js';

// The hub cell of a landmark (a non-walkable prop cell; the child stands beside it).
function lociCell(place, id) {
  if (!place) return null;
  const marker = (ch) => (place.markers?.[ch] || [])[0] || null;
  if (id === 'gemtree') return marker('T');
  if (id === 'shop') return marker('O');
  if (id === 'nest') return marker('N');
  if (id === 'mimi') return place.mimiPos || marker('M');
  return place.buildSpots?.[id] || null; // a restored build's plot
}

export class MemoryWalk {
  constructor(game) {
    this.game = game;
  }

  // opts: { stops, code } — a challenge code fixes the stop count so a shared
  // route asks identical questions on any island (docs/06 §5).
  start(step, opts = {}) {
    const g = this.game;
    const walk = buildSkipWalk({ step, loci: availableLoci(g.profile), stops: opts.stops ?? null });
    if (!walk.stops.length) { g.startHub(); return; }
    g.place.memoryWalk = true;
    this.walk = walk;
    this.code = opts.code || makeWalkCode(step, walk.stops.length);
    this.i = 0;
    this.correct = 0;
    this.streak = 0;
    this.best = 0;
    g.mode = 'walk';
    g.flowToken++;
    this.token = g.flowToken;
    this.collect = memoryTicket(g);
    this.earned = 0;
    screens.closeScreen();
    hud.showHud(true);
    hud.setTask('walk');
    hud.hideBubble();
    hud.showHintButton(false);
    hud.setAction(null);
    // Take over arrival detection; the hub's own onArrive (portal entry) is inert
    // anyway (it self-guards on mode==='hub'), but we want the walk's version.
    this.savedArrive = g.player?.onArrive || null;
    if (g.player) g.player.onArrive = (x, z) => this.onArrive(x, z);
    this.cueStop();
  }

  // The landmark button is an alternative to steering, especially when
  // the next landmark is off screen. Still walk there over real paths.
  go() {
    const { player } = this.game;
    if (!this.prompt || !this.lociXZ || player.hopping) return true;
    const { x, z } = this.lociXZ;
    this.onArrive(player.x, player.z);
    if (this.presented) return true;
    const paths = [[x+1,z], [x-1,z], [x,z+1], [x,z-1]]
      .map(([a,b]) => player.previewPathTo(a,b)).filter(Boolean);
    const target = paths.sort((a,b) => a.length - b.length)[0]?.at(-1);
    if (target) player.pathTo(target.x, target.z);
    return true;
  }

  // Name the next landmark and draw the eye to it; the child walks there.
  cueStop() {
    const g = this.game;
    const stop = this.walk.stops[this.i];
    if (!stop) { this.finish(); return; }
    this.presented = false;
    this.lociXZ = lociCell(g.place, stop.lociId);
    const icon = LOCI_EMOJI[stop.lociId];
    const label = t('memory.walk_go', { place: t('memory.loci.' + stop.lociId), icon });
    this.prompt = { icon, label };
    hud.setBanner(label, t('memory.walk_progress', { n: this.i + 1, total: this.walk.stops.length }));
    if (this.lociXZ && g.place?.worldPos && g.particles) {
      g.particles.confetti(g.place.worldPos(this.lociXZ.x, this.lociXZ.z, 0.9), 12);
    }
  }

  onArrive(x, z) {
    const g = this.game;
    if (g.mode !== 'walk' || this.presented || !this.lociXZ) return;
    g.pet?.notePlayerAt?.(x, z);
    if (Math.abs(x - this.lociXZ.x) + Math.abs(z - this.lociXZ.z) <= 1) this.present();
  }

  present() {
    const g = this.game;
    if (this.presented || g.mode !== 'walk') return;
    this.presented = true;
    this.prompt = null;
    g.player?.stop();
    hud.hideBanner();
    const stop = this.walk.stops[this.i];
    audio.sfx('click');
    if (this.lociXZ && g.place?.worldPos && g.particles) {
      g.particles.confetti(g.place.worldPos(this.lociXZ.x, this.lociXZ.z, 0.9), 10);
    }
    this.game.panels.showWalkStep({
      step: this.walk.step,
      index: stop.index,
      total: this.walk.stops.length,
      lociId: stop.lociId,
      places: this.places(),
      onSubmit: (value) => stop.index === this.i && this.grade(value),
      onExit: () => this.leave(),
    });
  }

  places() { return this.walk.stops.map(({ lociId }) => lociId); }

  // Returns true (advance) / false (wrong, let them try again) to the numpad.
  grade(value) {
    const g = this.game;
    if (!this.presented || this.token !== g.flowToken || this.finished) return false;
    const { correct } = gradeWalkStop(this.walk.stops[this.i], value);
    if (!correct) {
      this.streak = 0;
      audio.sfx('boop');
      return false;
    }
    this.streak += 1;
    this.correct += 1;
    this.best = Math.max(this.best, this.streak);
    audio.sfx('correct');
    // A correct stop feeds the SAME mastery the chambers use (docs/06 §4.4).
    reinforceSkill(g.profile.math, this.walk.reinforceSkill, true, { now: Date.now() });
    const bananas = g.rng.int(...BALANCE.stageBananaReward);
    this.earned += bananas;
    addBananas(g.profile, bananas);
    addEggPoints(g.profile, BALANCE.eggPerCorrect);
    persist();
    g.refreshHudCounts();
    this.i += 1;
    screens.closeScreen();
    this.cueStop();
    if (!this.finished) hud.toast('🍌 +' + bananas + ' · 🥚 +' + BALANCE.eggPerCorrect, 'gem');
    return true;
  }

  finish() {
    const g = this.game;
    if (this.finished || this.token !== g.flowToken || this.correct !== this.walk.stops.length) return;
    this.finished = true;
    this.restore();
    const total = this.walk.stops.length;
    finishMemory(g, this.collect, {
      id: this.walk.id, total, correct: this.correct, streak: this.best, now: Date.now(),
    }, feedback => g.panels.showWalkDone({
      ...feedback, correct: this.correct, total, code: this.code, step: this.walk.step, places: this.places(),
      bananas: this.earned, points: total * BALANCE.eggPerCorrect,
    }));
  }

  // Stops already paid. Leaving early must not mark an unfinished route built.
  leave() {
    const g = this.game;
    persistNow();
    this.restore();
    screens.closeScreen();
    g.startHub();
  }

  restore() {
    const g = this.game;
    g.place.memoryWalk = false;
    if (g.player) g.player.onArrive = this.savedArrive;
  }
}
