// HubController — owns the island hub: building the bloomed grove (and the
// title-screen attract diorama), the living-gate growth celebration, the
// Animal-Crossing-style NPC talk, hub taps (gates, nest, build plots), and the
// menus reached from it (gems, shop, pets, island worktable, build funding).
// The Game shell switches modes and wires this in; the controller reaches back
// through `this.game` for the shared scene (world/place/player/pet/particles/
// rng/profile), the avatar/HUD helpers, and the chamber/business entry points.
import * as THREE from 'three';
import { settleCoast } from './villages/coast.js';
import { villages } from './villages/atlas.js';
import { readDesign } from './grove/lanterns.js';
import { lanternFrame } from './grove/lantern-frame.js';
import { HubPlace } from './chamber/index.js';
import { Player, PetFollower } from './player.js';
import { Particles, makeCharacter, makeProp, floatLabel } from './entities.js';
import { getCreature, PROPS } from './models.js';
import { masteryReport } from './mathengine.js';
import {
  addBananas, addEggPoints, touchDailyStreak, persist, persistNow, todayString, activeProfile,
} from './state.js';
import {
  islandStatus, newBlueprints, markSeen, fund as fundIsland, buildById,
  grantDailyPerks, BUILDS, isBuilt,
} from './island.js';
import { mimiLines, advanceMimiPhase } from './mimi.js';
import {
  memoryUnlocked, adoptableFacts, adoptedAnchors, adoptAnchor, setMemoryEnabled,
  availableLoci, availableWalkSteps, swapAnchorLoci, parseWalkCode, makeWalkCode,
} from './memory/engine.js';
import { nextWonderFor } from './story/wonders.js';
import { eligibleSkillIds } from './curriculum/placement.js';
import {
  ensureStory, drawNarrativeLine, islandBloom,
  refreshStoryLines, storyProgressReport, storyFinaleReady,
} from './story/engine.js';
import { AmbientLife, ambientExtras } from './ambient.js';
import { makeGlowSprite } from './glow.js';
import { GFX } from './gfx.js';
import { reducedMotion } from './a11y.js';
import { landingReaction } from './reactive.js';
import { Flight } from './flight.js';
import { t, explorerName } from './i18n.js';
import * as hud from './hud.js';
import * as screens from './screens.js';
import { audio } from './audio.js';
import { delay } from './anim.js';
import { portalStage } from './config.js';
import { readClub } from './houses/ledger.js';
import { touchFriend } from './tricks.js';
import { glimmer, pluck, rustle } from './rustle.js';

// Start the title tour on the path in front of the shops. The normal
// spawn sits behind the pizzeria when the village is fully built.
function tourStart(place) {
  const shop = place.buildSpots.bakery;
  if (shop && place.cellAt(shop.x + 1, shop.z + 2)?.walk) {
    return { x: shop.x + 1, z: shop.z + 2 };
  }
  return place.markers.P[0];
}

export class HubController {
  constructor(game) {
    this.game = game;
    this.map = null; // for the title only, see openTitle
  }

  // Behind the title a parrot flies over the whole sea. The buttons come first, then the map
  // rises out of the sky. It uses the files that Play needs too. When they are late or do not
  // come, and with less motion, the title shows the home island from close by. The map stays
  // out of `game.atlas` until Play, because a duel from a cold title must not see it.
  openTitle() {
    if (reducedMotion()) return this.buildAttractIsland();
    const g = this.game, token = g.flowToken, { style } = g.canvas;
    const open = () => {
      const here = g.mode === 'title' && token === g.flowToken;
      if (here && (!g.place || (this.map && !g.place.flight))) {
        if (g.place) g.clearPlace();
        this.buildAttractIsland();
      }
      style.transition = 'opacity 1.4s ease-out';
      style.opacity = 1; // also for a player who has gone on already
    };
    style.transition = 'none';
    style.opacity = 0;
    const late = setTimeout(open, 1500);
    const files = this.map ? Promise.resolve() : import('./atlas/map.js').then((m) => { this.map = m; }, () => {});
    return files.then(() => requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); open(); })));
  }

  // The title previews a restored island with the explorer and pet.
  // Keep the playable hub's labels and progression separate.
  buildAttractIsland() {
    const g = this.game;
    const flying = !!this.map && !reducedMotion(), known = activeProfile();
    // A copy. Furnishing tidies the garden of the profile it gets.
    const owner = { flags: {}, ...known }, district = flying ? this.map.district(owner) : null;
    g.world.setDaylight('noon');
    const pct = { tide: 1, garden: 1, stump: 1, vines: 1 };
    g.place = new HubPlace(g.world, pct, {
      built: BUILDS.map((b) => b.id),
      unlocked: [],
      crabKing: true,
      festival: true,
      routes: flying && (rows => this.map.archipelago(rows, district, owner)),
    }, {});
    if (flying) {
      settleCoast(g.place, owner.post);
      this.map.furnish(g.place, owner, district);
    }
    for (const gate of Object.values(g.place.gates)) gate.label.visible = false;
    if (g.place.mimiTag) g.place.mimiTag.visible = false;
    g.place.group.add(new THREE.AmbientLight(0xfff2db, GFX.toneMap ? .18 : .62));
    g.particles = new Particles(g.place.group);
    g.place.fx = g.particles;
    // the demo hero is exactly the monkey the player knows: the last-played
    // profile's outfit, or the classic starter monkey — never a random
    // costume that could read as a stranger (or as a second Mimi)
    const mesh = g.avatar.makeAvatarMesh(known?.avatar, known?.groveLand ?? null);
    g.player = new Player(mesh);
    g.player.headH = 0.95;
    g.player.sfx = false;
    const spawn = tourStart(g.place);
    g.player.face(1, 1);
    mesh.rotation.y = g.player.facing;
    g.player.setPlace(g.place, spawn.x, spawn.z);
    g.player.onArrive = (x, z) => g.pet?.notePlayerAt(x, z);
    g.place.playerAt = () => (g.player ? { x: g.player.x, z: g.player.z } : null);
    // returning kids see their own equipped pet (or none, like in their game);
    // first-time visitors get the bunny — the helper they'll soon meet
    const petId = known ? known.avatar.pet : 'bunny';
    const creature = petId ? getCreature(petId) : null;
    if (creature && creature.id === petId) {
      g.pet = new PetFollower(makeCharacter(creature.small, 0.45, null, 'creature:' + creature.id + ':s'));
      const petSpot = g.avatar.findFreeNear(spawn.x, spawn.z) || spawn;
      g.pet.setPlace(g.place, petSpot.x, petSpot.z);
    }
    g.world.defaultZoom = 1;
    g.world.follow(g.player.mesh, 5.4);
    // A parrot takes the child over the whole island. Less motion keeps the still close-up.
    if (flying) g.place.addEntity(new Flight(g.world, g.place));
    // Keep the close-up clear of foreground clouds.
    const attractGlow = Object.values(g.place.portals || {}).map((s) => g.place.worldPos(s.x, s.z, 0.5));
    const attractExtra = ambientExtras({
      mode: 'hub', avgPct: 1, garden: true, portalStages: 16, festival: true,
      tier: GFX.tier, ambientScale: GFX.ambientScale, reducedMotion: reducedMotion(),
    });
    g.place.addEntity(new AmbientLife(g.place, g.rng, {
      butterflies: 7,
      birds: 3,
      pets: ['bunny', 'duckling', 'redpanda', 'kitten'],
      petCount: 3,
      playerPos: () => g.player?.mesh.position,
      ...attractExtra,
      glowAnchors: attractGlow,
    }));
    // tour stops: the four gates (each pops its world's math as a sparkle
    // label — multiplication shown as something you FIND, not fill in),
    // plus the egg nest and the village builds
    const EQ = {
      tide: ['8 + 7 = 15', '#3f8fb0'],
      garden: ['3 × 4 = 12', '#58b368'],
      stump: ['12 ÷ 3 = 4', '#b46a3c'],
      vines: ['¾', '#9b6bd6'],
    };
    const pois = [];
    for (const [wid, spot] of Object.entries(g.place.portals)) {
      pois.push({ x: spot.x, z: spot.z, label: EQ[wid] });
    }
    const nest = (g.place.markers.N || [])[0];
    if (nest) pois.push({ x: nest.x, z: nest.z });
    for (const spot of Object.values(g.place.buildSpots || {})) {
      const near = g.avatar.findFreeNear(spot.x, spot.z);
      if (near) pois.push({ x: near.x, z: near.z });
    }
    const demo = { wait: 2700, target: null, last: null };
    g.place.addEntity({
      update: (dt) => {
        if (g.mode !== 'title' || !g.player) return;
        if (g.player.hopping || g.player.queue.length) return;
        demo.wait -= dt;
        if (demo.wait > 0) return;
        if (demo.target) {
          // arrived: a quiet burst of confetti, sometimes a math sparkle
          const at = g.player.mesh.position.clone().add(new THREE.Vector3(0, 0.9, 0));
          g.particles?.emit(at, 14, { speed: 1.4, up: 2.2, life: 750, spread: 0.3 });
          if (demo.target.label && !flying) floatLabel(g.world, at, demo.target.label[0], demo.target.label[1]);
          g.pet?.celebrate();
          demo.target = null;
          demo.wait = 1600 + g.rng.float() * 2400;
          return;
        }
        const next = g.rng.pick(pois.filter((p) => p !== demo.last)) || pois[0];
        if (next && g.player.pathTo(next.x, next.z)) {
          demo.target = next;
          demo.last = next;
          demo.wait = 350; // settles right after the last hop
        } else {
          demo.wait = 900;
        }
      },
    });
  }

  startHub() {
    const g = this.game;
    g.mode = 'hub';
    g.setScene(this);
    g.flowToken++;
    g.isEcho = false;
    g.duel = null;
    screens.closeScreen();
    this.buildHub();
    hud.showHud(true);
    hud.hideBanner();
    hud.setCombo(0);
    hud.setAction(null);
    g.talkBtn = null;
    hud.setVerbPanel(null);
    hud.showHintButton(false);
    g.refreshHudCounts();
    audio.signature(g.profile.chorus);
    audio.dance(readClub(g.profile).beat);
    this.region = this.approach = g.atlas?.walkingScore?.(g.player) || 'beach:crab';
    audio.music(this.region);
    audio.ambience('hub'); // generative shore + sparse birds ambience bed
    audio.attachEvents(g.place);
    hud.hideBubble();
    hud.hideModelPanel();
    // Credit everything on arrival. No delayed callbacks can cross profiles.
    const res = touchDailyStreak(g.profile);
    if (res.gift) {
      addBananas(g.profile, 6 + Math.min(14, g.profile.streak.count * 2));
      addEggPoints(g.profile, 2);
    }
    const perks = grantDailyPerks(g.profile, todayString());
    if (perks.length) {
      for (const perk of perks) {
        if (perk.kind === 'bananas') addBananas(g.profile, perk.n);
        else if (perk.kind === 'egg') addEggPoints(g.profile, perk.n);
      }
    }
    persist();
    g.refreshHudCounts();
    if (!g.atlas?.splashInvite?.(g.profile) && g.atlas?.ready(g.profile) && !g.profile.flags.starInvite) {
      g.profile.flags.starInvite = true;
      persist();
      hud.toast('⭐ ' + t('atlas.map') + ' → ' + t('atlas.academy'), 'gem');
    }
    // island: announce blueprints Mimi just dreamed up (once each)
    const { buildReport, finaleReady } = this.islandGatingInputs();
    const fresh = newBlueprints(g.profile, buildReport, { finaleReady });
    if (fresh.length && !g.profile.flags.firstQuest) {
      markSeen(g.profile, fresh.map((b) => b.id));
      persist();
      hud.toast(t('island.new_blueprint', { name: t('build.' + fresh[0].id) }), 'gem');
    }
    const garden = g.gardenAfterHub;
    g.gardenAfterHub = null;
    if (garden === g.profile) g.atlas?.openGarden(g);
    else if (garden?.profile === g.profile) g.atlas?.openGarden(g, garden.seed);
  }

  // Build-gating inputs that make the island restoration loop age-aware. The
  // `buildReport` credits an older child's "remembered" (below-band) worlds as
  // restored so the festival/finale is actually reachable without grinding baby
  // math; `finaleReady` keeps the finale locked until the prior lines are home.
  // Bloom and living gates still read the RAW report (visual mastery), so this
  // only moves which blueprints unlock — never how the island looks.
  islandGatingInputs() {
    const g = this.game;
    const report = masteryReport(g.profile.math);
    const eligible = eligibleSkillIds(g.profile.curriculum);
    const story = ensureStory(g.profile);
    return {
      report,
      buildReport: storyProgressReport(report, eligible),
      finaleReady: storyFinaleReady(story),
      story,
    };
  }

  buildHub() {
    const g = this.game;
    g.clearPlace();
    hud.setTask('hub');
    hud.showFirstQuest(g.atlas?.questStage?.(g.profile));
    const { report, buildReport, finaleReady, story } = this.islandGatingInputs();
    const pct = {};
    for (const [w, info] of Object.entries(report.worlds)) pct[w] = info.pct; // raw -> bloom + gates
    const status = islandStatus(g.profile, buildReport, { finaleReady });
    // living gates are built at their last celebrated stage, so growth since
    // the previous visit can pop in before the player's eyes (never shrinks)
    const gateStages = g.profile.flags.portalStages || (g.profile.flags.portalStages = {});
    const storyBloom = islandBloom(story).wholeness;
    const district = g.atlas?.district?.(g.profile);
    g.place = new HubPlace(g.world, pct, {
      built: status.filter((b) => b.state === 'built').map((b) => b.id),
      unlocked: status.filter((b) => b.state === 'unlocked').map((b) => b.id),
      crabKing: !!g.profile.flags.festivalDone,
      festival: !!g.profile.flags.festivalDone,
      routes: g.atlas && (rows => g.atlas.archipelago(rows, district)),
    }, gateStages, storyBloom);
    g.particles = new Particles(g.place.group);
    g.place.fx = g.particles;
    settleCoast(g.place, g.profile.post);
    g.atlas?.furnish(g.place, g.profile, district);
    if (g.profile.flags.harbour) this.addHarbourLight();
    // At the back of the inlet, clear of the harbour light. Pure decoration with no new tile or hit box.
    const design = readDesign(g.profile.workshop);
    if (design) {
      const dock = g.place.markers.P[0];
      const scale = .24;
      const base = g.place.worldPos(dock.x - 1, dock.z - 2);
      base.y = g.place.worldPos(dock.x, dock.z - 2).y;
      const { mesh, hang } = lanternFrame((base.y + .2) / scale);
      hang(design, design.paint, true);
      mesh.position.copy(base);
      mesh.rotation.y = Math.PI / 4;
      mesh.scale.setScalar(scale);
      g.place.group.add(mesh);
    }
    this.celebrateGateGrowth(pct, gateStages);
    g.avatar.spawnAvatar();
    const spawn = (g.place.markers.P || [{ x: 11, z: 11 }])[0];
    if (!this.placePlayerAtHubReturn()) {
      g.player.setPlace(g.place, spawn.x, spawn.z);
      g.avatar.spawnPet(spawn);
    }
    g.world.defaultZoom = g.input.sceneZoom('hub');
    g.world.setDaylight('noon'); // base light before the local clock is applied
    g.world.follow(g.player.mesh, g.profile.flags.firstQuest ? 10.5 : 12, { x: g.place.size.w * 0.5, z: g.place.size.d * 0.5 });
    g.world.cameraShot({ fromSpanMul: 1.22, duration: 950 }); // gentle camera arrival settle (full tier only)
    g.player.onArrive = (x, z) => this.hubArrive(x, z);
    g.player.onBump = (x, z) => this.hubBump(x, z);
    g.place.playerAt = () => (g.player ? { x: g.player.x, z: g.player.z } : null);
    // the island literally comes alive as it blooms: more butterflies and
    // birds with mastery, the flower garden build invites extra butterflies
    const builtIds = status.filter((b) => b.state === 'built').map((b) => b.id);
    const avgPct = (pct.tide + pct.garden + pct.stump + pct.vines) / 4 || 0;
    // A few full-size pets amble around as the grove wakes — never the creature
    // you ARE, nor the pet already following you (no walking copies of yourself).
    const avatar = g.profile.avatar || {};
    const wanderRoster = ['bunny', 'duckling', 'kitten', 'redpanda', 'turtle', 'owl']
      .filter((id) => id !== avatar.creature && id !== avatar.pet);
    // New ambient layer: fireflies brighten with portal stage, motes with
    // bloom, bees gather at the garden — all tier-scaled and reduced-motion-aware.
    const portalStages = ['tide', 'garden', 'stump', 'vines']
      .reduce((sum, w) => sum + portalStage(pct[w] ?? 0), 0);
    const hubGlow = Object.values(g.place.portals || {}).map((s) => g.place.worldPos(s.x, s.z, 0.5));
    const hubExtra = ambientExtras({
      mode: 'hub', avgPct, garden: builtIds.includes('garden'), portalStages,
      festival: !!g.profile.flags.festivalDone,
      tier: GFX.tier, ambientScale: GFX.ambientScale, reducedMotion: reducedMotion(),
    });
    g.place.addEntity(new AmbientLife(g.place, g.rng, {
      butterflies: 2 + Math.round(avgPct * 4) + (builtIds.includes('garden') ? 2 : 0),
      birds: 1 + (builtIds.length >= 3 ? 1 : 0) + (g.profile.flags.festivalDone ? 1 : 0),
      clouds: 2,
      pets: wanderRoster,
      petCount: 1 + Math.round(avgPct * 2) + (builtIds.length >= 3 ? 1 : 0),
      playerPos: () => g.player?.mesh.position,
      ...hubExtra,
      glowAnchors: hubGlow,
    }));
  }

  // Gates that crossed a mastery threshold since the last hub visit bloom one
  // by one: vines pop in, sparkles fall, a toast names the gate. The saved
  // stage only ever rises — a rating dip can never wilt a gate.
  // The inlet immediately west of the home dock is water. This purely
  // decorative landmark never changes a tile, build or bridge condition.
  addHarbourLight() {
    const place = this.game.place;
    const spawn = place.markers.P[0];
    const cell = place.harbour = { x: spawn.x - 1, z: spawn.z };
    const tower = makeProp(PROPS.lighthouse, 1.8, 'prop:lighthouse');
    tower.position.copy(place.worldPos(cell.x, cell.z));
    tower.position.y -= .2;
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(3, 1, 3), new THREE.MeshBasicMaterial({ color: 0xffe569 }));
    lamp.material._owned = true;
    lamp.position.y = 7.5;
    const glow = makeGlowSprite(0xffcd48, 4.2, .55);
    glow.position.copy(lamp.position);
    tower.add(lamp, glow);
    place.group.add(tower);
    place.registerPickable(tower, cell, { anchorY: .7, magnet: 20 });
  }

  celebrateGateGrowth(pct, gateStages) {
    const g = this.game;
    const tok = g.flowToken;
    let i = 0;
    for (const [worldId, gate] of Object.entries(g.place.gates || {})) {
      const target = portalStage(pct[worldId] ?? 0);
      if (target <= (gateStages[worldId] ?? 0)) continue;
      gateStages[worldId] = target;
      delay(1500 + i++ * 1100, () => {
        if (tok !== g.flowToken) return;
        gate.celebrate(target);
        hud.toast(t('portal.stage' + target, { name: t('world.' + worldId) }), 'gem');
      });
    }
    if (i) persist();
  }

  findHubReturnSpot(anchor) {
    const place = this.game.place;
    if (!place || !anchor) return null;
    let target = null;
    if (anchor.type === 'landing' && place.cellAt(anchor.x, anchor.z)?.walk) {
      return { x: anchor.x, z: anchor.z, face: { dx: 0, dz: 1 } };
    }
    if (anchor.type === 'portal' && place.landmarks && place.portals[anchor.worldId]) {
      const door = place.portals[anchor.worldId];
      return { x: door.x - 1, z: door.z, face: { dx: 0, dz: 1 } };
    }
    if (anchor.type === 'village') target = villages.find((v) => v.id === anchor.id);
    else if (anchor.type === 'portal') target = place.portals?.[anchor.worldId] ?? null;
    else if (anchor.type === 'build') target = place.buildSpots?.[anchor.id] ?? null;
    if (!target) return null;

    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]];
    for (const [dx, dz] of dirs) {
      const x = target.x + dx, z = target.z + dz;
      const c = place.cellAt(x, z);
      if (!c || !c.walk) continue;
      return { x, z, face: { dx: target.x - x, dz: target.z - z } };
    }
    return null;
  }

  placePlayerAtHubReturn() {
    const g = this.game;
    const spot = this.findHubReturnSpot(g.lastHubEntry);
    if (!spot) return false;
    g.player.setPlace(g.place, spot.x, spot.z);
    g.player.face(spot.face.dx, spot.face.dz);
    g.avatar.spawnPet({ x: spot.x, z: spot.z });
    g.lastHubEntry = null;
    return true;
  }

  hubArrive(x, z) {
    const g = this.game;
    if (g.mode !== 'hub' || !g.place?.portals) return; // stray hop after we left the hub
    g.pet?.notePlayerAt(x, z);
    landingReaction(g.place, x, z, g.player?.mesh.position); // gentle landing puff + event
    for (const [worldId, spot] of Object.entries(g.place.portals)) {
      if (spot.x === x && spot.z === z) {
        g.place.gates?.[worldId]?.enter?.();
        g.enterWorldFromPortal(worldId);
        return;
      }
    }
    const n = (g.place.markers.N || [])[0];
    if (n && n.x === x && n.z === z) this.openPets();
  }

  buildAt(x, z) {
    for (const [id, spot] of Object.entries(this.game.place?.buildSpots || {})) {
      if (spot.x === x && spot.z === z) return { id, ...spot };
    }
    return null;
  }

  openMap() {
    const g = this.game;
    if (g.mode !== 'hub' || g.transitioning) return;
    g.player.stop();
    hud.hideBubble();
    g.atlas?.showMap(g);
  }

  hubTap(x, z) {
    const g = this.game;
    if (g.atlas?.tapLand(g, x, z)) return true;
    const m = g.place.markers;
    const at = (list) => (list || []).some((s) => s.x === x && s.z === z);
    if (g.place.harbour?.x === x && g.place.harbour.z === z) { g.switchTo('ferry'); return true; }
    if (at(m.T)) { this.openGems(); return true; }
    if (at(m.O)) { this.openShop(); return true; }
    if (at(m.N)) { this.openPets(); return true; }
    // friends talk — Mimi's advice ladder (which walks you to the worktable
    // when a build is funded up), the moved-in friends' banter
    const who = this.hubNpcAt(x, z, true);
    if (who) {
      this.hubTalk(who);
      return true;
    }
    // build plots: unlocked opens the worktable, finished ones react playfully
    const build = this.buildAt(x, z);
    if (build) {
      // A built plot that hosts its own activity (shops, the music stage, and
      // whatever the island grows next) opens it: island.js names the scene,
      // the registry lazy-loads it — no per-build special cases here.
      const def = buildById(build.id);
      if (def?.scene && isBuilt(g.profile, build.id)) {
        if (def.openToast) hud.toast(t(def.openToast));
        g.lastHubEntry = { type: 'build', id: build.id };
        g.switchTo(def.scene, { buildId: build.id });
        return true;
      }
      if (build.state === 'unlocked') { this.openIsland(); return true; }
      if (build.state === 'built') {
        audio.sfx(build.id === 'stage' ? 'gong' : 'sparkle');
        g.particles?.confetti(g.place.worldPos(x, z, 0.8), 18);
        return true;
      }
      return false; // locked plot is just floor
    }
    return false;
  }

  // ---------- hub talk (Animal-Crossing-style) ----------

  // The NPC standing on cell (x,z): Mimi or a friend who moved in with a
  // build. includePrev also matches Mimi's previous cell (taps mid-hop).
  hubNpcAt(x, z, includePrev = false) {
    const place = this.game.place;
    const villager = place.villageDoors?.get(x + ',' + z);
    if (villager) return villager;
    const mp = place.mimiPos;
    if (mp && ((mp.x === x && mp.z === z)
      || (includePrev && place.mimiPrev?.x === x && place.mimiPrev?.z === z))) {
      return { kind: 'mimi', x: mp.x, z: mp.z };
    }
    const npc = (place.npcs || []).find((n) => n.x === x && n.z === z);
    return npc ? { kind: 'npc', npc, x: npc.x, z: npc.z } : null;
  }

  // An NPC on a neighboring cell — powers the 💬 button and Space/Enter.
  hubNpcNear() {
    const g = this.game;
    if (!g.player || !g.place?.mimiPos) return null;
    for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const found = this.hubNpcAt(g.player.x + dx, g.player.z + dz);
      if (found) return found;
    }
    return null;
  }

  // Talk: turn toward each other, then the line — Mimi's advice ladder, or a
  // friend's chatter. When Mimi says "enough bananas for X!", her worktable
  // opens right after the line, like a villager walking you to the counter.
  hubTalk(target) {
    const g = this.game;
    audio.sfx('click');
    if (target.kind === 'farm') {
      g.switchTo('farm');
      return;
    }
    if (target.kind === 'village') {
      g.switchTo('villages', { town: target.id });
      return;
    }
    const dx = target.x - g.player.x, dz = target.z - g.player.z;
    g.player.face(dx, dz);
    if (target.kind === 'mimi') {
      if (g.place.mimi && (dx || dz)) g.place.mimi.rotation.y = Math.atan2(-dx, -dz);
      const line = this.mimiNext();
      const tok = g.flowToken;
      // "enough bananas for X!" walks you to the worktable the moment you
      // confirm her line — like a villager leading you to the counter; her
      // check offer/ask opens the check the same way (docs/05 §3.1).
      const launchesCheckup = line.key === 'mimi.checkup_offer' || line.key === 'mimi.checkup_ask';
      const launchesMemory = line.key === 'mimi.memory_offer';
      const launchesWalk = line.key === 'mimi.memory_walk';
      hud.say(line.html, {
        onDone: line.key === 'mimi.build_ready'
          ? () => { if (tok === g.flowToken && g.mode === 'hub') this.openIsland(); }
          : launchesCheckup
            ? () => { if (tok === g.flowToken && g.mode === 'hub') g.startCheckupFromHub(); }
            : launchesMemory
              // Accepting Mimi's offer turns the Grove on and opens the Gem Tree,
              // so the child can adopt their first anchor right away (docs/06 §4.2).
              ? () => {
                if (tok !== g.flowToken || g.mode !== 'hub') return;
                setMemoryEnabled(g.profile, true);
                persist();
                this.openGems();
              }
              : launchesWalk
                ? () => { if (tok === g.flowToken && g.mode === 'hub') this.openMemory(); }
                : null,
      });
    } else {
      const npc = target.npc;
      if (dx || dz) npc.mesh.rotation.y = Math.atan2(-dx, -dz);
      const now = g.place.routine;
      const turn = npc.lines || 0;
      npc.lines = (turn + 1) % 4;
      const line = now && turn % 2 === 0 ? t('chatter.' + (turn ? now.season : now.weather === 'clear' ? now.phase : now.weather))
        : t(`npc.${npc.id}.${turn < 2 ? 1 : 2}`);
      hud.say(`<b>${t('npc.' + npc.id)}:</b> ${line}`, { face: npc.face });
    }
  }

  // Space/Enter (or the 💬 button) next to a friend starts the chat.
  hubAction() {
    const near = this.hubNpcNear();
    if (near) this.hubTalk(near);
    else this.game.atlas?.nearby(this.game)?.run();
  }

  // ---------- scene contract (Game dispatch) ----------
  // Every hook self-guards on the mode: a staged cutscene borrows the mode
  // ('cutscene') while the hub place stays live, and taps must go quiet then.

  onTap(x, z) {
    if (this.game.mode !== 'hub') return false;
    return this.hubTap(x, z);
  }

  // A tap on the monkey or the pet itself. A tree only shakes: the tap also remains a tap on the ground.
  onBody(x, y) {
    if (this.game.mode !== 'hub') return false;
    if (touchFriend(this.game, x, y)) return true;
    if (!glimmer(this.game, x, y) && !rustle(this.game, x, y)) pluck(this.game, x, y);
    return false;
  }

  onAction() {
    if (this.game.mode === 'walk') return this.game.memoryWalk.go();
    if (this.game.mode !== 'hub') return false;
    this.hubAction();
    return true;
  }

  onHome() {
    if (this.game.mode !== 'hub') return false;
    this.game.showTitle();
    return true;
  }

  // AC-style talk prompt: the action button becomes 💬 beside a friend
  // (checked on a beat — Mimi wanders, so adjacency changes on its own).
  update(dt) {
    const g = this.game;
    if (g.mode !== 'hub' || !g.player) return;
    this.talkBtnT = (this.talkBtnT || 0) + dt;
    if (this.talkBtnT > 140) {
      this.talkBtnT = 0;
      const next = g.atlas?.walkingScore?.(g.player);
      // Wait for a second reading to avoid retriggering on a quick crossing.
      if (next && this.approach === next && next !== this.region) {
        this.region = next;
        audio.walking(next);
      }
      this.approach = next;
      const want = this.hubNpcNear() ? '💬' : null;
      if (want !== g.talkBtn) g.talkBtn = want;
    }
  }

  // The contextual action button: 💬 beside a friend, idle otherwise.
  controlPrompt() {
    if (this.game.mode === 'walk') return this.game.memoryWalk.prompt;
    if (this.game.mode !== 'hub') return undefined;
    const near = this.hubNpcNear();
    if (near?.kind === 'farm') return { icon: '🚜', label: t('farm.title') };
    return near ? { icon: '💬', label: t('controls.talk') } : this.game.atlas?.nearby(this.game) || null;
  }

  refreshLanguage() {
    this.game.place?.refreshLanguage?.();
  }

  // Walking straight into a friend also talks — the zero-tutorial way in.
  hubBump(x, z) {
    const g = this.game;
    if (g.mode !== 'hub' || !g.place?.mimiPos) return; // stray hop after we left the hub
    const found = this.hubNpcAt(x, z);
    if (!found) return void g.atlas?.tapLand(g, x, z, true);
    if (performance.now() < g.talkCooldown) return; // held arrow keys re-bump
    g.talkCooldown = performance.now() + 900;
    this.hubTalk(found);
  }

  // Mimi's next line: the advice ladder (mimi.js), cycled across talks so the
  // first one carries what matters and repeat talks keep the chat going. The
  // hub greeting peeks without consuming, so talking to her in person still
  // opens with the line that matters.
  _mimiPick(consume) {
    const g = this.game;
    // Use the age-aware build report so Mimi's advice (next build, banana gap,
    // weakest world) matches what the worktable actually offers an older child.
    const { buildReport, finaleReady } = this.islandGatingInputs();
    const lines = mimiLines(g.profile, buildReport, islandStatus(g.profile, buildReport, { finaleReady }), { now: Date.now() });
    const line = lines[g.mimiChat % lines.length];
    if (consume) g.mimiChat++;
    if (!g.profile.flags.mimiMet) { g.profile.flags.mimiMet = true; persist(); }
    const vars = { ...(line.vars || {}) };
    if (line.buildId) vars.name = t('build.' + line.buildId);
    if (line.worldId) vars.world = t('world.' + line.worldId);
    return { key: line.key, html: `<b>Mimi:</b> ${t(line.key, vars)}` };
  }

  mimiNext() { return this._mimiPick(true); }

  mimiLine() { return this._mimiPick(false).html; }

  // ---------- menus from the hub ----------

  openGems() {
    const g = this.game;
    audio.sfx('click');
    // The Memory Grove adoption panel rides on the Gem Tree overlay, but only
    // once the feature is unlocked (Mimi's offer accepted / parent toggle). When
    // hidden, showGems renders exactly as before (docs/06 §4.3).
    const mem = g.profile.memory;
    const unlocked = memoryUnlocked(g.profile);
    const memory = () => ({
      adoptable: adoptableFacts(g.profile.math, mem),
      adopted: adoptedAnchors(mem),
      canWalk: availableWalkSteps(g.profile).length > 0,
    });
    g.panels.showGems({
      memory: unlocked ? memory() : null,
      onAdopt: (factKey) => {
        adoptAnchor(mem, factKey, { now: Date.now() });
        persist();
        return memory(); // the fresh anchor moves to "Your anchors"
      },
      onOpenMemory: unlocked ? () => this.openMemory() : null,
      // the child's Gem Tree only ever rises (anti-anxiety, same contract as the
      // gate bloom): pass NO clock so a faded skill's 🌟 never reverts to 🌱.
      // Decay stays honest where decisions are made — the parent dashboard and
      // the engine's selection/scoring. The faded skill is still quietly reviewed
      // by Echo Doors and re-lights on its own.
      report: masteryReport(g.profile.math),
      // the story lines light the Tree of Learning's nodes region by region
      story: ensureStory(g.profile),
      // the tree's own wonders (the DNA 64, then the doubling branches) are
      // offered here as an opt-in door — the same one-time contract as in play
      wonder: nextWonderFor('gem_tree', g.profile.flags?.wondersSeen || []),
      onWonderOpen: (id) => {
        const f = g.profile.flags;
        f.wondersSeen = f.wondersSeen || [];
        if (!f.wondersSeen.includes(id)) { f.wondersSeen.push(id); persist(); }
      },
      onClose: () => screens.closeScreen(),
    });
  }

  // The Memory Grove browser (docs/06 §4.6): review adopted anchors, swap a
  // landmark, or set off on a memory walk. Reached from the Gem Tree or Mimi.
  openMemory() {
    const g = this.game;
    audio.sfx('click');
    g.panels.showMemory({
      anchors: adoptedAnchors(g.profile.memory),
      loci: availableLoci(g.profile),
      walkSteps: availableWalkSteps(g.profile),
      probe: true,
      onSwap: (factKey, lociId) => { swapAnchorLoci(g.profile.memory, factKey, lociId); persist(); },
      onStartWalk: (step) => this.startMemoryWalk(step),
      onPlayCode: (code) => this.playWalkCode(code),
      onProbe: () => this.startMemoryProbe(),
      onClose: () => g.mode === 'hub' ? screens.closeScreen() : g.startHub(),
    });
  }

  // Launch a loci journey on the live hub (docs/06 §4.4). The walk borrows hub
  // mode and hands back with startHub() when it finishes or the child leaves.
  startMemoryWalk(step, opts = {}) {
    screens.closeScreen();
    this.game.memoryWalk = new this.game.panels.MemoryWalk(this.game); // debug/e2e surface, like g.stage
    this.game.memoryWalk.start(step, opts);
  }

  // Play a shared walk challenge code (docs/06 §5) — the identical skip-count.
  playWalkCode(code) {
    const parsed = parseWalkCode(code);
    if (!parsed) { audio.sfx('boop'); return; }
    this.startMemoryWalk(parsed.step, { stops: parsed.stops, code: makeWalkCode(parsed.step, parsed.stops) });
  }

  // The opt-in pre/post recall probe (docs/06 §7).
  startMemoryProbe() {
    screens.closeScreen();
    this.game.memoryProbe = new this.game.panels.MemoryProbe(this.game); // debug/e2e surface
    this.game.memoryProbe.start();
  }

  openShop() {
    const g = this.game;
    audio.sfx('click');
    g.panels.showShop({
      onClose: () => { screens.closeScreen(); g.avatar.refreshAvatar(); g.refreshHudCounts(); },
      onChanged: () => g.refreshHudCounts(),
    });
  }

  openPets() {
    const g = this.game;
    audio.sfx('click');
    g.panels.showPets({
      onClose: () => { screens.closeScreen(); g.avatar.respawnPet(); },
      onChanged: () => {},
      onHatch: () => g.afterResult(() => {
        g.panels.showPets({
          onClose: () => { screens.closeScreen(); g.avatar.respawnPet(); },
          onChanged: () => {},
          onHatch: () => {},
        });
      }),
    });
  }

  openIsland() {
    const g = this.game;
    audio.sfx('click');
    const { buildReport, finaleReady, story } = this.islandGatingInputs();
    g.panels.showIsland({
      profile: g.profile,
      status: islandStatus(g.profile, buildReport, { finaleReady }),
      bloom: islandBloom(story),
      onClose: () => screens.closeScreen(),
      onFund: (id) => this.fundBuild(id),
      onAltar: () => g.panels.showAltar({
        story,
        onClose: () => this.openIsland(),
      }),
    });
  }

  fundBuild(id) {
    const g = this.game;
    const def = buildById(id);
    if (!def) return;
    const doFund = () => {
      const { buildReport, finaleReady } = this.islandGatingInputs();
      if (!fundIsland(g.profile, def, buildReport, { finaleReady })) {
        audio.sfx('boop');
        return;
      }
      persistNow();
      screens.closeScreen();
      this.celebrateBuild(def);
    };
    if (def.finale && !g.profile.flags.festivalDone) {
      // the Crab King interrupts: apology, and he pays half from his hoard —
      // a scene on the beach (DOM cards as fallback), then back to the island to build
      const afterConfession = () => {
        if (g.mode === 'cutscene') this.startHub();
        hud.toast(t('island.crab_pays', { n: def.contribution }));
        doFund();
      };
      screens.closeScreen();
      g.playCutscene('finale', afterConfession, () => screens.showFinale(afterConfession));
    } else {
      doFund();
    }
  }

  celebrateBuild(def) {
    const g = this.game;
    if (def.finale) {
      g.profile.flags.festivalDone = true;
      // The festival draws the founding hexagram's top line — the yielding sixth
      // line: the island is made whole by sharing it (letting the Crab King in),
      // not by hoarding. Normal play already gates the plaza on storyFinaleReady,
      // but backfill defensively so the capstone always lands on a WHOLE hexagram
      // even on a dev-seeded / migrated / interrupted path: latch every earned or
      // remembered world line, then the Four-Directions reveal, then the finale.
      const story = ensureStory(g.profile);
      const report = masteryReport(g.profile.math);
      refreshStoryLines(story, report, eligibleSkillIds(g.profile.curriculum));
      drawNarrativeLine(story, 1); // the Four-Directions reveal (line 2)
      drawNarrativeLine(story, 5); // the yielding top line (line 6)
      story.crabKingReconciled = true;
      advanceMimiPhase(g.profile); // the festival makes Mimi whole (phase 2)
      persist();
    }
    // Drop just the new build onto its plot — no teardown/rebuild of the whole
    // hub, so the single most celebratory moment never hitches on a cheap
    // phone. Two builds reshape the entire island (the bridge re-floors the
    // gap, the finale reblooms it all and moves the Crab King in); addBuild
    // declines those and we fall back to the full rebuild for them.
    if (!g.place.addBuild(def.id)) this.buildHub();
    hud.showHud(true);
    g.refreshHudCounts();
    const spot = g.place.buildSpots[def.id];
    const tok = g.flowToken;
    if (spot) {
      // stand the player by the fresh build so the camera frames the moment
      const near = g.avatar.findFreeNear(spot.x, spot.z);
      if (near) { g.player.setPlace(g.place, near.x, near.z); g.avatar.respawnPet(); }
      const pos = g.place.worldPos(spot.x, spot.z, 0.9);
      g.place.visualEvent?.('build-complete', { id: def.id, spot, position: pos });
      audio.sfx('bloom');
      delay(250, () => g.particles?.confetti(pos, 44));
      delay(850, () => g.particles?.confetti(pos.clone().add(new THREE.Vector3(0.4, 0.3, -0.3)), 28));
    }
    if (def.finale) {
      audio.music('celebrate');
      delay(1200, () => {
        if (tok !== g.flowToken) return;
        hud.say(t('finale.festival', { name: screens.esc(explorerName(g.profile)) }), { face: '🦀' });
      });
      delay(1700, () => {
        if (tok !== g.flowToken || !spot) return;
        g.particles?.confetti(g.place.worldPos(spot.x, spot.z, 1.5), 60);
      });
      // The last scene of the story: that evening everybody is on the plaza.
      // It waits while the child has the map or another screen open.
      const evening = () => {
        if (tok !== g.flowToken || g.mode !== 'hub') return;
        if (g.transitioning || document.querySelector('#screens .screen')) { delay(1500, evening); return; }
        hud.hideBubble();
        g.playCutscene('festival', () => g.startHub());
      };
      delay(4600, evening);
    } else {
      delay(1300, () => {
        if (tok !== g.flowToken) return;
        // one celebration talk: Mimi's pride, then the new friend introduces
        // themselves on the next page (their own face on the bubble)
        const pages = [`<b>Mimi:</b> ${t('island.built_say')}`];
        if (def.npc) {
          pages.push({
            html: `<b>${t('npc.' + def.id)}:</b> ${t(`npc.${def.id}.hello`)}`,
            face: def.npc.face,
          });
        }
        hud.say(pages);
      });
    }
  }
}
