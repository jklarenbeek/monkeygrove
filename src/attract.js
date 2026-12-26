// The title: a parrot's flight over the whole sea of islands, or the home island from close by.
import * as THREE from 'three';
import { settleCoast } from './villages/coast.js';
import { HubPlace } from './chamber/index.js';
import { TEMPLATES } from './chamber/templates.js';
import { Player, PetFollower } from './player.js';
import { Particles, makeCharacter, floatLabel } from './entities.js';
import { getCreature } from './models.js';
import { activeProfile } from './state.js';
import { BUILDS, applyIslandRows } from './island.js';
import { AmbientLife, ambientExtras } from './ambient.js';
import { GFX } from './gfx.js';
import { reducedMotion } from './a11y.js';
import { Flight } from './flight.js';

// Start the title tour on the path in front of the shops. The normal
// spawn sits behind the pizzeria when the village is fully built.
function tourStart(place) {
  const shop = place.buildSpots.bakery;
  if (shop && place.cellAt(shop.x + 1, shop.z + 2)?.walk) {
    return { x: shop.x + 1, z: shop.z + 2 };
  }
  return place.markers.P[0];
}

// Behind the title a parrot flies over the whole sea. The buttons come first, then the map
// rises out of the sky. It uses the files that Play needs too. When they are late or do not
// come, and with less motion, the title shows the home island from close by. The map stays
// out of `game.atlas` until Play, because a duel from a cold title must not see it.
export function openTitle(hub) {
  if (reducedMotion()) {
    const steps = hub.attractSteps();
    while (!steps.next().done);
    return document.getElementById('dawn')?.remove();
  }
  const g = hub.game, token = g.flowToken, { style } = g.canvas;
  let turn = 0;
  const show = () => {
    style.transition = 'opacity 1.4s ease-out';
    style.opacity = 1; // also for a player who has gone on already
    // The drawn island of index.html leaves for good.
    const dawn = document.getElementById('dawn');
    if (dawn) { dawn.style.opacity = 0; setTimeout(() => dawn.remove(), 1400); }
  };
  const open = () => {
    const here = () => g.mode === 'title' && token === g.flowToken;
    if (here() && g.place && (g.place.wide || !hub.map)) return;
    const mine = ++turn;
    if (here() && g.place) g.clearPlace();
    // A slow phone needs a second or two for a whole sea of islands. Between two steps the
    // buttons answer the child, and whoever taps Play leaves the rest unbuilt.
    const steps = hub.attractSteps(), next = () => {
      if (mine !== turn) return;
      const { done, value } = here() ? steps.next() : { done: true };
      if (done) show();
      else if (value) value.then(next, next);
      else setTimeout(next);
    };
    next();
  };
  style.transition = 'none';
  style.opacity = 0;
  const late = setTimeout(open, 1500);
  const files = hub.map ? Promise.resolve() : import('./atlas/map.js').then((m) => { hub.map = m; }, () => {});
  return files.then(() => requestAnimationFrame(() => setTimeout(() => { clearTimeout(late); open(); })));
}

// The title previews a restored island with the explorer and pet.
// Keep the playable hub's labels and progression separate.
// Until the last step the place is `rising`: the loop neither moves nor draws it.
export function* attractSteps(hub) {
  const g = hub.game;
  const flying = !!hub.map && !reducedMotion(), known = activeProfile();
  // A copy. Furnishing tidies the garden of the profile it gets.
  const owner = { flags: {}, ...known }, district = flying ? hub.map.district(owner) : null;
  g.world.setDaylight('noon');
  const pct = { tide: 1, garden: 1, stump: 1, vines: 1 }, built = BUILDS.map((b) => b.id);
  const sea = flying && hub.map.archipelago(applyIslandRows(TEMPLATES.hub[0], built), district, owner);
  yield;
  const place = g.place = new HubPlace(g.world, pct, {
    built,
    unlocked: [],
    crabKing: true,
    festival: true,
    routes: flying && (() => sea),
    later: true,
  }, {});
  let whole;
  place.rising = new Promise(done => { whole = done; });
  place.wide = flying; // the whole sea, not the home island alone
  yield* place.steps;
  yield;
  if (flying) {
    settleCoast(g.place, owner.post);
    yield;
    yield* hub.map.furnishing(g.place, owner, district);
    yield;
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
  yield;
  g.world.defaultZoom = 1;
  g.world.follow(g.player.mesh, 5.4);
  // A parrot takes the child over the whole island. Less motion keeps the still close-up.
  if (flying) g.place.addEntity(new Flight(g.world, g.place));
  yield;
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
  place.addEntity(tour(g, pois, flying));
  yield ready(g.world);
  place.rising = null;
  whole();
}

// The graphics chip makes its programs while the page goes on. A picture asked too early waits for them.
// Not with `compileAsync` of three.js: that throws when Play takes the island away meanwhile.
export const ready = ({ renderer, scene, camera }) => new Promise((done) => {
  const waiting = renderer.compile(scene, camera), late = performance.now() + 1500;
  const look = () => {
    for (const material of waiting) {
      const { currentProgram } = renderer.properties.get(material);
      if (!currentProgram || currentProgram.isReady()) waiting.delete(material);
    }
    if (!waiting.size || performance.now() > late) done(); else setTimeout(look, 10);
  };
  look();
});

// The hero strolls from sight to sight.
function tour(g, pois, flying) {
  const demo = { wait: 2700, target: null, last: null };
  return {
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
  };
}
