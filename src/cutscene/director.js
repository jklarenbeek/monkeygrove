// CutsceneDirector — plays a declarative scene script (scenes.js) on the real
// 3D engine: voxel actors that grid-hop like the player, camera glides, the
// gray↔bloom dial, particles, and the tap-paced dialog bar (dialog.js).
//
// Contracts (DESIGN.md): the child paces every `say`; `walk` is raced against
// a timeout so a blocked path can never trap them; Skip/Escape ends the whole
// scene instantly; under reduced motion actors teleport and the camera snaps.
// A director never persists anything — story latching stays in main.js.
import { reaction } from './reaction.js';
import { framePage } from './framing.js';
import { Player } from '../player.js';
import { makeCharacter, makeProp, floatLabel } from '../entities.js';
import { CHARS } from '../models.js';
import { propModel } from './place.js';
import { filmOf } from '../story/films.js';
import { getCreature } from '../mesh/creatures.js';
import { tween, ease, delay } from '../anim.js';
import { reducedMotion } from '../a11y.js';
import { GFX } from '../gfx.js';
import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { openCutsceneUi, showCutscenePage, showCutsceneTitle, closeCutsceneUi } from './dialog.js';

const WALK_TIMEOUT_MS = 7000;   // a stuck walk resolves anyway — never block the child
const PAUSE_CAP_MS = 2500;      // `pause` beats are moments, not timers
const CHAR_HEIGHTS = { mimi: 0.8, crabKing: 0.95, crab: 0.5, monkey: 0.85 };
const WHO_NAME = { mimi: () => t('pet.mimi'), crabking: () => t('npc.crabking') };
for (const id of ['dot', 'kiki', 'mo', 'olli']) WHO_NAME[id] = () => t('film.name.' + id);

// Resolve a scene position spec (see scenes.js header) to a grid cell, or null.
// Pure, so it is unit-testable without three.
export function resolvePos(spec, actors = {}) {
  if (Array.isArray(spec)) return { x: spec[0], z: spec[1] };
  if (typeof spec === 'string' && spec.startsWith('@')) {
    const a = actors[spec.slice(1)];
    return a ? { x: a.x, z: a.z } : null;
  }
  return null;
}

export class CutsceneDirector {
  constructor(game, scene, { place } = {}) {
    this.game = game;
    this.scene = scene;
    this.place = place || game.place;
    this.actors = {};      // id -> Player (voxel mesh + grid-hop controller)
    this._ticker = null;   // place entity that updates the actors each frame
    this._tweens = [];     // owned tweens, cancelled on dispose
    this._skipped = false;
    this._skipResolve = null;
  }

  _pos(spec) { return resolvePos(spec, this.actors); }

  _worldPos(spec, lift = 0) {
    const cell = this._pos(spec);
    return cell ? this.place.worldPos(cell.x, cell.z, lift) : null;
  }

  // Play the whole script. Resolves 'done' or 'skipped'; never rejects on a
  // single broken beat (it is skipped and the scene flows on).
  async play() {
    const skipPromise = new Promise((resolve) => { this._skipResolve = resolve; });
    openCutsceneUi({ onSkip: () => this.skip() });
    this._setup();
    if (this.scene.music) audio.music(this.scene.music);
    const film = filmOf(this.scene.id);
    if (film) {
      await Promise.race([showCutsceneTitle({ title: t(film.title), chapter: film.chapter ? t('film.chapter', { n: film.chapter }) : '' }), skipPromise]);
    }
    for (const beat of this.scene.beats || []) {
      if (this._skipped) break;
      try {
        const played = this._runBeat(beat);
        // `go` starts something and lets the scene flow on, so friends can move together.
        if (beat.go) played.catch(() => {});
        else await Promise.race([played, skipPromise]);
      } catch (e) {
        if (import.meta.env.DEV) console.error('[cutscene] beat failed:', beat, e);
      }
    }
    closeCutsceneUi();
    return this._skipped ? 'skipped' : 'done';
  }

  skip() {
    if (this._skipped) return;
    this._skipped = true;
    this._skipResolve?.();
  }

  _setup() {
    const { world } = this.game;
    if (this.scene.place?.daylight) world.setDaylight(this.scene.place.daylight);
    if (this.scene.camera) {
      const wp = this._worldPos(this.scene.camera.to);
      if (wp) world.lookAt(wp, this.scene.camera.span ?? 10);
    }
    for (const def of this.scene.actors || []) this._spawnActor(def);
    const actors = this.actors;
    this._ticker = this.place.addEntity({
      update(dt) { for (const a of Object.values(actors)) a.update(dt); },
    });
  }

  _makeMesh(def) {
    if (def.kind === 'avatar') return this.game.avatar.makeAvatarMesh(this.game.profile?.avatar);
    if (def.kind === 'creature') {
      const creature = getCreature(def.model);
      return makeCharacter(creature.full, def.h ?? 0.62, null, 'creature:' + creature.id + ':f');
    }
    return makeCharacter(CHARS[def.model], def.h ?? CHAR_HEIGHTS[def.model] ?? 0.8, null, 'char:' + def.model);
  }

  _spawnActor(def) {
    const at = this._pos(def.at);
    if (!at) return;
    const actor = new Player(this._makeMesh(def));
    actor.sfx = false; // cutscenes cue their own sounds
    actor.setPlace(this.place, at.x, at.z);
    const look = def.look ? this._pos(def.look) : null;
    if (look) {
      actor.face(look.x - at.x, look.z - at.z);
      actor.mesh.rotation.y = actor.facing;
    }
    this.actors[def.id] = actor;
  }

  _runBeat(beat) {
    if (beat.say !== undefined) return this._beatSay(beat);
    if (beat.walk !== undefined) return this._beatWalk(beat);
    if (beat.pause !== undefined) {
      const ms = Math.min(beat.pause, PAUSE_CAP_MS);
      return new Promise((resolve) => this._tweens.push(delay(reducedMotion() ? Math.min(ms, 400) : ms, resolve)));
    }
    if (beat.camera !== undefined) return this._beatCamera(beat);
    if (beat.turn !== undefined) return this._beatTurn(beat);
    if (beat.fx !== undefined) return this._beatFx(beat);
    if (beat.emote !== undefined) return this._beatEmote(beat);
    if (beat.music !== undefined) { audio.music(beat.music); return Promise.resolve(); }
    if (beat.light !== undefined) { this.place.setLight?.(beat.light); return Promise.resolve(); }
    if (beat.sfx !== undefined) { audio.sfx(beat.sfx); return Promise.resolve(); }
    return Promise.resolve();
  }

  _beatSay(beat) {
    const name = WHO_NAME[beat.who]?.() || null;
    const page = showCutscenePage({ name, html: t(beat.say), face: beat.face || '✨' });
    // Resolve the cast after walks. Do not frame the cell they left behind.
    const cast = (beat.frame || Object.keys(this.actors)).map(id => this.actors[id]?.mesh.position).filter(Boolean);
    this.stopFraming = framePage(this.game.world, cast);
    // Whoever speaks gives a little nod, so a child who cannot read yet knows who it is.
    const speaker = Object.keys(this.actors).find(id => id.toLowerCase() === beat.who);
    if (speaker) this._beatEmote({ emote: speaker, high: .13 });
    return page.finally(this.stopFraming);
  }

  _beatWalk(beat) {
    const actor = this.actors[beat.walk];
    const to = this._pos(beat.to);
    if (!actor || !to) return Promise.resolve();
    if (reducedMotion()) { // calm mode: appear there, no hop parade
      actor.stop();
      actor.x = to.x; actor.z = to.z;
      actor.mesh.position.copy(this.place.worldPos(to.x, to.z));
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this._tweens.push(delay(WALK_TIMEOUT_MS, resolve)); // safety: never hang the scene
      if (!actor.pathTo(to.x, to.z)) { resolve(); return; }
      actor.onArrive = () => {
        if (actor.queue.length) return;
        actor.onArrive = null;
        resolve();
      };
    });
  }

  // Camera beats glide (the world's own exp-smoothed look-at does the easing);
  // `follow: true` rides along with a walking actor.
  _beatCamera(beat) {
    const { world } = this.game;
    const actorId = typeof beat.camera === 'string' && beat.camera.startsWith('@') ? beat.camera.slice(1) : null;
    const mesh = actorId ? this.actors[actorId]?.mesh : null;
    if (beat.follow && mesh) {
      world.followObj = mesh;
      world.followMode = 'always';
    } else {
      const wp = this._worldPos(beat.camera);
      if (!wp) return Promise.resolve();
      world.followObj = null;
      world.followMode = null;
      world.boardCenter.copy(wp);
    }
    if (beat.span) this._spanTo(beat.span, beat.ms ?? 800);
    return Promise.resolve();
  }

  _spanTo(span, ms) {
    const { world } = this.game;
    if (GFX.cameraMoments === 'minimal' || reducedMotion()) { world.setSpan(span); return; }
    // cameraShot animates span-only (never the iso angle), exactly what we want
    world.cameraShot({ span, fromSpanMul: (world.span || span) / span, duration: ms });
  }

  _beatTurn(beat) {
    const actor = this.actors[beat.turn];
    const to = this._pos(beat.toward);
    if (actor && to) actor.face(to.x - actor.x, to.z - actor.z); // Player.update eases the yaw
    return Promise.resolve();
  }

  _beatEmote(beat) {
    const actor = this.actors[beat.emote];
    if (!actor || reducedMotion()) return Promise.resolve();
    const m = actor.mesh;
    const y0 = m.position.y;
    this._tweens.push(tween({
      ms: 420, ease: ease.outQuad,
      onUpdate: (v, k) => { m.position.y = y0 + Math.sin(k * Math.PI) * (beat.high ?? 0.32); },
      onDone: () => { m.position.y = y0; },
    }));
    return Promise.resolve();
  }

  // The diorama owns the delivered item. Skip cancels the flight with the scene.
  _toss({ prop, at, to, height }) {
    const item = makeProp(propModel(prop), height, 'prop:' + prop);
    const from = this._worldPos(at, .65), end = this._worldPos(to);
    this.place.group.add(item);
    item.position.copy(end);
    if (reducedMotion()) return Promise.resolve();
    item.position.copy(from);
    return new Promise(resolve => this._tweens.push(tween({
      ms: 680, onDone: resolve,
      onUpdate: (_, k) => {
        item.position.lerpVectors(from, end, k);
        item.position.y += 3.2 * k * (1 - k);
        item.rotation.z = .3 * Math.sin(2 * Math.PI * k);
      },
    })));
  }

  _beatFx(beat) {
    const { world, particles } = this.game;
    const wp = beat.at ? this._worldPos(beat.at, 0.5) : null;
    switch (beat.fx) {
      case 'reaction': return reaction(this, beat.actor);
      case 'toss': return this._toss(beat);
      case 'gray':
        if (reducedMotion()) this.place.setBloom?.(beat.level ?? 0);
        else this.place.bloomTo?.(beat.level ?? 0, beat.ms ?? 1400);
        break;
      case 'bloom':
        if (reducedMotion()) this.place.setBloom?.(beat.level ?? 1);
        else this.place.bloomTo?.(beat.level ?? 1, beat.ms ?? 1200);
        break;
      case 'confetti':
        if (wp) particles?.confetti(wp, beat.count ?? 30);
        break;
      case 'sparkle':
        if (wp) particles?.emit(wp, beat.count ?? 12, { colors: [0xfff3b8, 0x6ce1ca], speed: 1.3, up: 1.8, life: 750, spread: 0.3 });
        break;
      case 'shake':
        world.shake(beat.amount ?? 0.18);
        break;
      case 'numbers':
        // the stolen numbers fly off one by one — the theft made visible
        if (wp) {
          (beat.digits || ['7', '3', '12', '5', '9']).forEach((digit, i, all) => {
            const at = wp.clone();
            if (all.length > 1) {
              at.x += ((i % 3) - 1) * 0.5;
              at.z += (i % 2) * 0.4;
            }
            this._tweens.push(delay(i * 170, () => floatLabel(world, at, digit, beat.digits ? '#1f7a4d' : '#b0483f')));
          });
        }
        break;
      case 'tide':
        this.place.tideTo?.(beat.level ?? 0, reducedMotion() ? 0 : beat.ms ?? 1300);
        break;
      case 'clear':
        this.place.clearSet?.(beat.name, reducedMotion() ? 0 : beat.ms ?? 500);
        break;
    }
    return Promise.resolve();
  }

  // Remove everything the scene added. Safe to call twice; never touches the
  // place's own props/floor (the caller owns the place's lifecycle).
  dispose() {
    this.stopFraming?.();
    this.game.world._shotTween?.cancel?.();
    closeCutsceneUi();
    for (const actor of Object.values(this.actors)) {
      actor.stop();
      actor.onArrive = null;
      actor.mesh.removeFromParent();
      actor.shadow?.removeFromParent();
    }
    this.actors = {};
    if (this._ticker) {
      const i = this.place.entities.indexOf(this._ticker);
      if (i >= 0) this.place.entities.splice(i, 1);
      this._ticker = null;
    }
    for (const tw of this._tweens) tw?.cancel?.();
    this._tweens = [];
  }
}
