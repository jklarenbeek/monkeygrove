// StageController — owns Kiki's music-stage flow: everything between tapping the gong and
// leaving the stage. It is the 'stage' scene controller (scenes/registry.js): enter()
// mounts the stage via mountPlace, then the songs run. Like the BusinessController it
// reaches the Game only through a small surface: profile, place, rng, mode, startHub(),
// afterResult(), and refreshHudCounts().
import { stageLabel } from '../screens/school.js';
import { getPack } from '../curriculum/index.js';
import { t } from '../i18n.js';
import * as hud from '../hud.js';
import * as screens from '../screens/stage.js';
import { audio } from '../audio.js';
import { reducedMotion } from '../a11y.js';
import { persist, persistNow, activeProfile, addEggPoints } from '../state.js';
import { saveGardenPrize, prizeText, gardenStory, gardenTarget } from '../atlas/seedprize.js';
import { Rng } from '../rng.js';
import { BALANCE } from '../config.js';
import { reinforceSkill } from '../mathengine.js';
import { nextWonderFor } from '../story/wonders.js';
import { STAGE_MODES } from './data.js';
import { StagePlace } from './scene.js';
import { mountPlace } from '../scenes/mount.js';
import { touchFriend } from '../tricks.js';
import {
  ensureStageState,
  gradeStageRound,
  nextStageRound,
  recordStageAttempt,
  stageSongs,
} from './engine.js';

export class StageController {
  constructor(game) {
    this.game = game;
    this.songId = null;   // the song currently being played
    this.round = null;    // the active round data
    this.roundSeq = 0;    // bumps each round so the seed differs
  }

  state() {
    return ensureStageState(this.game.profile);
  }

  gradeLabel(stageId) {
    return stageLabel(getPack(this.game.profile.curriculum?.packId), stageId);
  }

  // ---------- scene contract (Game.switchTo dispatch) ----------

  // Mount Kiki's stage and open the song list. The shell has already set
  // game.mode and loaded this chunk.
  enter() {
    const g = this.game;
    g.stage = this; // debug/e2e surface, like g.business
    mountPlace(g, () => new StagePlace(g.world, { seed: 808 }), {
      music: 'score:stage',
      zoom: 1, // the whole little theatre, also on a phone
      spawn: (place) => ({ x: 6, z: Math.max(1, place.size.d - 2) }),
      onBump: (x, z) => this.stageTap(x, z),
    });
    this.open();
    return true;
  }

  onTap(x, z) {
    if (this.game.mode !== 'stage') return false;
    return this.stageTap(x, z);
  }

  // The explorer, the pet and the animals answer a finger (tricks.js), but never during a song.
  onBody(x, y) { return this.game.mode === 'stage' && !this.round && touchFriend(this.game, x, y); }

  open() {
    this.showSongs();
  }

  showSongs() {
    this.round = null;
    audio.music('score:stage');
    screens.showStageSongs({
      songs: stageSongs(this.game.profile.curriculum),
      gradeLabel: (stageId) => this.gradeLabel(stageId),
      onPlay: (songId) => this.playSong(songId),
      onStory: async el => {
        const { chorus } = await import('../chorus/chorus.js');
        if (el.isConnected && this.game.mode === 'stage') chorus(this.game, () => this.showSongs());
      },
      onExit: () => this.leave(),
    });
  }

  playSong(songId) {
    const state = this.state();
    const level = state.level?.[songId] || 0;
    const rng = new Rng(`stage:${this.game.profile.id}:${songId}:${state.currentDay}:${this.roundSeq++}`);
    this.songId = songId;
    this.roundBananas = null;
    this.round = nextStageRound(songId, this.game.profile.curriculum, { rng, level });
    this.showRound();
  }

  showRound() {
    if (!this.round) { this.showSongs(); return; }
    audio.music(null);
    const round = this.round;
    const shared = {
      onBeat: (units, i) => { this.game.place?.pulseStage?.(); return audio.beat(units, i); },
      round: this.round,
      // each note sounds AND plays on the real 3D stage (Kiki strikes that bar, or the gong) —
      // so Echo playback and every tap are felt on stage, not only on the DOM pads
      onNote: (i) => { audio.pad(i); this.game.place?.pulseStage?.(round.mode === 'echo' ? i : undefined); },
      // the Counting Song metronome: sound each count (rising tone; marimba on multiples)
      // and pulse the 3D gong on the skip-count beats, so rhythm is embodied not just a grid
      onCount: (n, isMultiple) => { audio.count(n, isMultiple); if (isMultiple) this.game.place?.pulseStage?.(); },
      onSubmit: action => this.round === round && this.grade(action),
      onClose: () => this.showSongs(),
    };
    if (this.round.mode === 'echo') screens.showStageEcho(shared);
    else if (this.round.mode === 'count') screens.showStageCount(shared);
    else screens.showStageBeat(shared);
  }

  grade(action) {
    const p = this.game.profile;
    if (!this.round || this.game.scene !== this || activeProfile() !== p) return;
    const state = this.state();
    const result = gradeStageRound(this.round, action);
    const before = result.correct && structuredClone({ math: p.math, stage: state, egg: p.egg });
    recordStageAttempt(state, this.songId, result.correct);
    // P2-7: a correct round also feeds the SAME mastery the chambers use — the Counting
    // Song's skip-count nudges tables_a, the Beat Bar's fraction sums nudge frac_magnitude
    // — so the stage and the worlds share one signal instead of a separate stage-only tally.
    const skill = STAGE_MODES[this.songId]?.reinforceSkill;
    if (skill && result.correct) reinforceSkill(this.game.profile.math, skill, true, { now: Date.now() });
    if (!result.correct) {
      persist();
      audio.sfx('boop');
      return { correct: false }; // wrong: panel stays and offers a hint
    }
    addEggPoints(p, BALANCE.eggPerCorrect);
    this.roundBananas ??= this.game.rng.int(...BALANCE.stageBananaReward);
    const prize = saveGardenPrize(p, this.roundBananas);
    if (!prize) {
      Object.assign(p, before);
      return { correct: false, retry: true };
    }
    this.round = null;
    audio.sfx('gong');
    audio.sfx('correct');
    this.reward();
    this.maybeStageWonder();
    this.game.afterResult(() => screens.showStagePrize({
      prize: prizeText(prize),
      onNext: () => this.playSong(this.songId),
      onFilm: () => gardenStory(this.game, 'echo', prize),
      onGarden: () => { this.game.gardenAfterHub = gardenTarget(p, prize); this.leave(); },
      onMenu: () => this.showSongs(),
    }));
    return { correct: true };
  }

  reward() {
    this.game.refreshHudCounts();
    const place = this.game.place;
    if (place?.fx && place.gongWorld) {
      place.fx.emit(place.gongWorld(), 22, { colors: [0xffd166, 0xff9db0, 0x8ecae6, 0xa0e8af], speed: 1.8, up: 2.6, life: 900 });
    }
  }

  // A gentle one-time reveal that the music stage IS skip-counting (SUPER_PROMPT Phase 7):
  // the same 3, 6, 9 you ring on the gong are the threes you skip-count in the Garden.
  // P4-12: fire it *deliberately* from the Counting Song — the song that literally IS
  // skip-counting (Kiki is the Garden/times-tables friend) — not from any song at random.
  maybeStageWonder() {
    if (this.songId !== 'count') return;
    const p = this.game.profile;
    const card = nextWonderFor('music', p.flags?.wondersSeen || []);
    if (!card) return;
    p.flags.wondersSeen = p.flags.wondersSeen || [];
    p.flags.wondersSeen.push(card.id);
    persist();
    hud.say(`✨ ${t(card.bodyKey)}`, { face: '🐱' });
  }

  leave() {
    persistNow();
    this.game.startHub();
    return true;
  }

  // The songs cover a part of the screen. Kiki and her theatre move into what is left, and
  // the camera comes closer: a song is about her, not about the sea.
  update(dt) {
    const { world } = this.game;
    this.wait = (this.wait ?? 0) - dt;
    if (this.wait <= 0) {
      this.wait = 250;
      const box = document.querySelector('#screens .stage-menu, #screens .stage-screen .card')?.getBoundingClientRect();
      const wide = innerWidth > innerHeight * 1.2;
      this.free = !box?.height ? { right: 0, bottom: 0 } : wide
        ? { right: Math.min(.55, 1 - box.left / innerWidth), bottom: 0 } : { right: 0, bottom: Math.min(.62, 1 - box.top / innerHeight) };
      this.free.near = !box?.height ? 0 : this.round ? 1.05 : .55;
      this.game.place.sign(!this.round); // the name of the song takes its place
      world.followObj = box?.height ? this.game.place.podium : this.game.player.mesh;
    }
    const { right, bottom } = world.cover, { free } = this;
    this.near ??= 0;
    if (Math.abs(free.right - right) + Math.abs(free.bottom - bottom) + Math.abs(free.near - this.near) < .003) return;
    const k = reducedMotion() ? 1 : 1 - .004 ** (dt / 1000);
    this.near += (free.near - this.near) * k;
    world.uncover(right + (free.right - right) * k, bottom + (free.bottom - bottom) * k);
    world.pan.multiplyScalar(1 - k);
    world.setZoom((1 + this.near) * (1 - .38 * world.cover.right));
  }

  exit() { this.game.world.uncover(); }

  // A tap on the gong (or Kiki) opens the song menu.
  stageTap(x, z) {
    if (this.game.mode !== 'stage') return false;
    if (!this.game.place?.isGong?.(x, z)) return false;
    audio.sfx('gong');
    this.showSongs();
    return true;
  }

  // Re-render the open overlay in the freshly chosen language.
  refreshLanguage() {
    this.game.place?.refreshLanguage?.();
    const open = document.querySelector('#screens .screen');
    if (!open) return;
    if (open.querySelector('#stage-close')) this.showSongs();
    else if (this.round && open.querySelector('#stage-done')) this.showRound();
  }
}
