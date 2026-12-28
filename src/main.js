// Monkey Grove — the Game shell: boot, the frame loop, scene switching, and the
// shared state every collaborator reaches through (profile, place, player, …).
// The flows live beside it: appflow.js (title/parents/settings screens),
// checkupflow.js (Mimi's Check), story/flow.js (hub-entry ceremonies), and the
// controllers it constructs (hub, chamber, input, avatar, rewards).
import { Idle } from './idle.js';
import { wayBack } from './screens/wayback.js';
import { setPageLanguage, prepareLocale } from './i18n.js';
import { IslandClock } from './climate.js';
import { World } from './world.js';
import {
  loadSave, activeProfile, settings, persist, persistNow,
} from './state.js';
import { SCENES } from './scenes/registry.js';
import { enterScene, loadActivity } from './scenes/load.js';
import { enterHub } from './story/flow.js';
import { Cover } from './cover.js';
import { rememberFilm } from './story/films.js';
import * as appflow from './appflow.js';
import * as hud from './hud.js';
import { audio } from './audio.js';
import { applyComfortSettings } from './a11y.js';
import { updateTweens } from './anim.js';
import { Rng } from './rng.js';
import { AvatarRig } from './avatar.js';
import { InputController } from './input.js';
import { RewardService } from './rewards.js';
import { HubController } from './hub.js';
import { runSceneTransition } from './scene-transition.js';
import { placeStep, startSteps, worldStep } from './steps.js';
import { drawUpdate, watchUpdates } from './update/notice.js';
import { keepPrograms } from './programs.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.world = new World(this.canvas);
    this.clock = new IslandClock();
    // Dev-only graphics tuning panel + perf overlay (gfxdev.js). Opt-in: it no longer
    // auto-mounts on boot (it used to clutter every dev session). Open it on demand
    // from Settings → Developer tools → "Graphics dev panel" via toggleGfxDev(). Lazy
    // + DEV-gated so Vite keeps it out of the production bundle entirely.
    this._gfxdev = null;
    this.profile = null;
    this.mode = 'title';
    this.scene = null; // the active scene controller (registry contract); null on title/cutscene
    this.place = null;
    this.player = null;
    this.pet = null;
    this.particles = null;
    this.verb = null;
    this.problem = null;
    this.crabs = [];
    this.combo = 0;
    this.solvedInChamber = 0;
    this.chamberIndex = 0;
    this.pendingEcho = false;
    this.isEcho = false;
    this.currentWorld = null;
    this.pauseUntil = 0;
    this.problemStart = 0;
    this.usedHint = false;
    this.rng = new Rng((Math.random() * 2 ** 31) >>> 0);
    this.chamberRng = this.rng;   // seeded per-chamber in duels for fairness
    this.sessionStart = performance.now();
    this.duel = null;   // set by duel mode
    this.pickups = [];  // scattered banana pickups (crab yoinks are recoverable)
    this.flowToken = 0; // invalidates delayed flow transitions across mode switches
    this.mimiChat = 0;  // cycles Mimi's advice lines across taps this session
    this.talkCooldown = 0; // debounces bump-to-talk while keys are held
    this.talkBtn = null;   // current hub action-button icon ('💬' | null)
    this.business = null; // BusinessController; set by its enter() (debug/e2e surface)
    this.stage = null; // StageController; set by its enter() (debug/e2e surface)
    this.lastHubEntry = null; // portal/build anchor used when returning from a scene
    this.transitioning = false; // blocks repeated gate/shop entry during transition
    this.avatar = new AvatarRig(this); // player monkey + pet mesh lifecycle (shared by scenes)
    this.input = new InputController(this); // keyboard/touch/camera input + retained zoom
    this.rewards = new RewardService(this); // banana/egg/combo/chest/treat payouts + juice
    this.panels = null; // the island's panels; loaded with the map on Play, or by Settings
    this.hub = new HubController(this); // island hub: build, NPC talk, taps, menus
    this.chamber = null;
  }

  // Open or close the dev-only Graphics dev panel on demand (Settings → Developer
  // tools). Lazy-imported so it stays out of production; returns the new open state.
  toggleGfxDev() {
    if (!import.meta.env.DEV) return false;
    if (this._gfxdev) {
      this._gfxdev.dispose();
      this._gfxdev = null;
      return false;
    }
    import('./gfxdev.js')
      .then((m) => { this._gfxdev = m.createGfxDev(this, () => { this._gfxdev = null; }); })
      .catch(() => {});
    return true;
  }

  // ---------- boot ----------

  async boot() {
    const save = loadSave();
    startSteps();
    if (import.meta.env.DEV) await this.prepareChamber();
    await prepareLocale(save.settings.lang);
    setPageLanguage(save.settings.lang);
    const known = activeProfile();
    if (known?.avatar.coat || known?.avatar.hat || known?.avatar.face || known?.avatar.back ||
        known?.groveLand?.scarf != null || known?.groveLand?.paint != null) {
      this.atlas = await loadActivity(import('./atlas/map.js'), () => true);
    }
    applyComfortSettings();
    hud.initHud({
      onHint: () => this.inputHint(),
      onAction: () => this.inputAction(),
      onHome: () => this.confirmHome(),
      onMap: () => this.hub.openMap(),
      onQuest: () => this.atlas?.firstAdventure(this),
      onSettings: () => this.openSettings(),
      onResetCamera: () => this.world.resetCamera(),
    });
    this.input.bind();
    watchUpdates(this);
    appflow.showTitle(this);
    // A mobile browser may only allow playback at the end of the tap.
    // Keep retrying on genuine gestures if it rejected or interrupted audio.
    const unlock = () => {
      if (audio.running || document.hidden) return;
      if (!audio.ready) {
        audio.setSfx(settings().sfx);
        audio.setMusic(settings().music);
        audio.setAmbience(settings().ambience);
      }
      audio.init();
    };
    for (const event of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) {
      window.addEventListener(event, unlock, { capture: true, passive: true });
    }
    // main loop
    const cover = new Cover(document.getElementById('screens'));
    wayBack(document.getElementById('screens'));
    const idle = this.idle = new Idle();
    let last = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (idle.skips(now, this.patience)) return;
      const dt = Math.min(50, now - last);
      if (!cover.resting && !idle.resting) this.world.keepPace(now - last); // a page without an island says nothing about it
      last = now;
      if (this.builder?.isConnected) return;
      if (this.builder) this.builder = null;
      const sheet = this.mirror; // leaves the canvas full of figures, so then the island is drawn again
      if (sheet?.draw(dt)) return;
      if (now < this.pauseUntil) { this.world.update(0); return; }
      updateTweens(dt);
      this.update(dt);
      this.clock.tick(this, dt);
      if (this.scene?.draw) this.scene.draw(dt);
      else this.world.update(dt, !this.place?.rising && (!cover.hides(now) || !!sheet));
      this._gfxdev?.tick(dt);
    };
    requestAnimationFrame(loop);
    // track time played (only while actually visible)
    setInterval(() => {
      if (this.profile && this.mode !== 'title' && document.visibilityState === 'visible') {
        this.profile.stats.msPlayed += 10000;
        persist();
      }
    }, 10000);
    window.addEventListener('beforeunload', () => persistNow());
  }

  // After how many ms without a touch the game may take it easy: on the island and in a lesson with
  // a camera at rest, and on a title screen that nobody watches any more.
  get patience() {
    if (this.mode === 'title') return 45000;
    return (this.mode === 'hub' || this.mode === 'chamber') && this.world.still ? 8000 : 0;
  }

  // ---------- screens & flows (owned by appflow / checkupflow / story/flow) ----------

  showTitle() { appflow.showTitle(this); }

  openSettings(devOpen = false) { return appflow.openSettings(this, devOpen); }

  // The check is optional, via Mimi or the hub settings.
  async startCheckupFromHub() {
    const token = ++this.flowToken;
    const profile = this.profile;
    const check = await loadActivity(import('./checkupflow.js'),
      () => token === this.flowToken && profile === this.profile && this.mode === 'hub');
    check?.runCheckup(this, { onDone: () => this.startHub() });
  }

  // Hub entry routes through the story flow: newly earned hexagram lines play
  // their ceremonies (and the one-shot narrative beats) before the hub builds.
  startHub() {
    placeStep('island');
    enterHub(this);
  }

  afterLanguageChange() {
    hud.refreshLabels();
    drawUpdate();
    this.refreshHudCounts();
    this.scene?.refreshLanguage?.();
  }

  confirmHome() {
    const { duel } = this;
    this.duel = null;
    if (duel && !duel.partner) {
      // abandoning a duel goes back to the title, not into the other
      // player's hub with the wrong profile active
      this.verb?.destroy();
      this.verb = null;
      this.showTitle();
      return;
    }
    if (this.scene?.onHome?.()) return; // the hub's home is the title
    this.verb?.destroy();
    this.verb = null;
    this.transitionTo(() => this.startHub(), { kind: 'portal' });
  }

  // ---------- scene switching (scenes/registry.js) ----------

  // The active scene controller. Entries that bypass switchTo (the hub's
  // ceremony gate, the chamber flow, the title) register through here so the
  // dispatch below always has one current scene (or null).
  setScene(scene) {
    this.world.pace?.rest();
    if (this.scene && this.scene !== scene) this.scene.exit?.();
    this.scene = scene;
  }

  // Keep the current mode until the requested activity is ready.
  switchTo(id, params = {}, { kind = 'portal' } = {}) {
    return this.transitionTo(() => enterScene(this, SCENES[id], id, params), { kind });
  }

  refreshHudCounts() {
    hud.setBananas(this.profile.bananas);
    hud.setStreak(this.profile.streak.count);
    hud.setEgg(this.profile.egg.points, this.profile.egg.goal);
  }

  // ---------- chamber run (owned by ChamberFlow) ----------

  // Mode entry: open the world's first chamber. ChamberFlow owns the run; the
  // Game shell keeps the shared chamber fields and routes the entry points so
  // duel.js (g.runChamber) and the debug hook stay location-agnostic.
  enterWorld(worldId) {
    worldStep(worldId, 'started');
    this.currentWorld = worldId;
    this.chamberIndex = 0;
    this.combo = 0;
    return this.runChamber();
  }

  async transitionTo(fn, opts = {}) {
    if (this.transitioning) return false;
    this.transitioning = true;
    this.player?.stop();
    if (this.player) this.player.locked = true;
    try {
      let result = true;
      await runSceneTransition(async () => { result = await fn(); }, opts);
      return result !== false;
    } finally {
      this.transitioning = false;
      if (this.player) this.player.locked = false;
    }
  }

  enterWorldFromPortal(worldId) {
    this.lastHubEntry = { type: 'portal', worldId };
    audio.sfx('door');
    return this.transitionTo(() => this.enterWorld(worldId), { kind: 'portal' });
  }

  async prepareChamber() {
    const token = this.flowToken;
    const mod = await loadActivity(import('./chamberflow.js'), () => token === this.flowToken);
    if (!mod) return false;
    this.chamber ??= new mod.ChamberFlow(this);
    return true;
  }

  async runChamber() {
    if (!this.chamber && !await this.prepareChamber()) return false;
    this.chamber.runChamber();
  }

  // Debug/test surface (window.__game.debugChamber): force a skill/kind chamber.
  debugChamber(skill, kind) { return this.chamber.debugChamber(skill, kind); }

  afterResult(then) { this.rewards.afterResult(then); }

  // ---------- story cutscenes ----------

  // Play a story beat as a directed 3D scene (lazy `cutscene-*` chunk, like the
  // shop/stage; the runners live in the chunk too). The cutscene layer must
  // NEVER block story flow (anti-anxiety): if the chunk can't load or the scene
  // is unknown, `fallback` (the eager DOM card version, which calls the
  // continuation itself) plays instead; a play failure mid-scene still reaches
  // `onDone`. Skip and finish both land here.
  async playCutscene(id, onDone, fallback = null) {
    let mod;
    try { mod = await import('./cutscene.js'); } catch { mod = null; }
    const scene = mod?.CUTSCENES?.[id];
    if (!scene) { (fallback || onDone)(); return; }
    try {
      if (rememberFilm(this.profile, id)) persist();
      await mod.playPlaced(this, scene);
    } catch (e) {
      if (import.meta.env.DEV) console.error('[cutscene] play failed:', e);
    }
    onDone();
  }

  // ---------- duel ----------

  plantDuelSeed(id, seed) { return appflow.playAs(this, id, seed); }

  async startDuelSetup() {
    const token = this.flowToken;
    const [mod, ready] = await Promise.all([
      loadActivity(import('./duel.js'), () => token === this.flowToken),
      this.chamber || this.prepareChamber(),
    ]);
    if (mod && ready && this.flowToken === token) mod.showDuelSetup(this);
  }

  // ---------- input intents (from InputController) ----------
  // Each intent asks the active scene first; what it leaves falls through to
  // the shared machinery (the verb, walking). New scenes never edit these.

  // Space/Enter (or the action button).
  inputAction() {
    if (this.mode === 'chamber') {
      hud.hideModelPanel();
      hud.hideBubble();
    }
    if (this.scene?.onAction?.()) return;
    this.verb?.onAction();
  }

  // E key (or the hint button). The chamber fallback keeps the key harmlessly
  // inert outside chambers (useHint self-guards on verb/problem).
  inputHint() {
    if (this.scene?.onHint?.()) return;
    this.chamber?.useHint();
  }

  // A tap landed on a grid cell: scene first, then the active verb, else walk there.
  inputTapCell(cell) {
    if (this.mode === 'chamber') {
      hud.hideBubble();
      hud.hideModelPanel();
    }
    if (this.scene?.onTap?.(cell.x, cell.z)) return;
    if (this.verb?.onCellTap(cell.x, cell.z, false)) return;
    this.player?.pathTo(cell.x, cell.z);
  }

  // ---------- frame update ----------

  update(dt) {
    if (!this.place || this.place.rising) return;
    this.place.update(dt);
    this.input?.update(dt);
    this.player?.update(dt);
    this.pet?.update(dt);
    this.particles?.update(dt);
    this.verb?.update?.(dt);
    // scene frame work: the hub's talk-prompt beat, the chamber's crab bumps
    this.scene?.update?.(dt);
    // path-preview expiry + contextual prompt/action button (input.js)
    this.input?.updateUX(dt);
    this.touchBoard?.update(dt);
    // cosmetic trail while hopping (avatar.js)
    this.avatar.updateTrail(dt);
  }

  clearPlace() {
    this.world.pace?.rest();
    hud.setTask(null);
    this.touchBoard?.destroy();
    this.touchBoard = null;
    // Freeze the outgoing player: an in-flight hop's onArrive/onBump must not
    // fire into the scene we're tearing down (e.g. a queued hub hop landing
    // after enterWorld already swapped the place to a chamber). Locking makes
    // its next _next() drop the queue instead of hopping on.
    if (this.player) { this.player.stop(); this.player.locked = true; }
    this.verb?.destroy?.();
    this.verb = null;
    this.problem = null;
    this.crabs = [];
    this.pickups = [];
    this.input.cancelPointers?.();
    this.input.clearPathPreview();
    this.helper = null;
    this.helpKind = null;
    if (this.place) { keepPrograms(this.world.renderer, this.world.scene); this.place.dispose(); this.place = null; }
    this.particles = null;
  }
}

const game = new Game();
game.boot();
if (import.meta.env.DEV) window.__game = game; // debugging hook (DEV-only)
