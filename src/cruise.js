// Sail along! A tap on a little boat (boats.js) near the explorer rings its bell, and the explorer and
// the pet jump aboard. The boat then sails its round a little faster, past all the islands. A tap or a
// step brings them ashore, on open ground that they could have walked to. Nothing is counted,
// paid or saved. With calm motion the boats lie at anchor and nobody jumps. The hot-air balloon
// (balloon.js) takes guests in the same way: `air` is how far the view goes up with it, and `land`
// brings it down first.
import { Vector3 } from 'three';
import { tween, ease } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';

export const REACH = 9;       // how far away a boat may be, in tiles
const SEAT = new Vector3(.54, .3, 0), BESIDE = new Vector3(-.24, .3, .27);
const key = (x, z) => x + ',' + z;

// Every place where the explorer can walk from here, and that has no job of its own.
export function shores(place, from) {
  const seen = new Set([key(from.x, from.z)]), queue = [{ x: from.x, z: from.z }], open = [];
  const taken = new Set([...Object.values(place.portals || {}), ...Object.values(place.buildSpots || {}), ...Object.values(place.markers || {}).flat(),
    ...(place.npcs || []), place.mimiPos].filter(Boolean).map(s => key(s.x, s.z)));
  for (const at of queue) {
    const cell = place.cellAt(at.x, at.z);
    if ((cell.wild || '.,o'.includes(cell.ch)) && !taken.has(key(at.x, at.z)) && !place.landmarks?.has(key(at.x, at.z))
      && !place.villageDoors?.has(key(at.x, at.z))) open.push(at);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = at.x + dx, z = at.z + dz, next = place.cellAt(x, z);
      if (!next?.walk || seen.has(key(x, z)) || !place.canWalk(cell, next)) continue;
      seen.add(key(x, z));
      queue.push({ x, z });
    }
  }
  return open;
}

const nearest = (place, spots, { x, z }, but) => {
  let best = null, far = Infinity;
  for (const spot of spots) {
    if (spot === but) continue;
    const p = place.worldPos(spot.x, spot.z), d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < far) { far = d; best = spot; }
  }
  return best;
};

export function aboard(game, boat) {
  const { player, pet, place } = game, m = player?.mesh;
  if (game.mode !== 'hub' || reducedMotion() || !m || player.riding || player.hopping || player.locked || player.carrying || player.queue.length) return false;
  if (Math.hypot(boat.mesh.position.x - m.position.x, boat.mesh.position.z - m.position.z) > REACH) return false;
  const land = shores(place, player), view = new Vector3(), at = new Vector3(), from = new Vector3(), seat = new Vector3();
  if (!land.length) return false;
  const mine = boat.seat || SEAT, theirs = boat.beside || BESIDE;
  const friend = pet?.mesh.parent && !pet.celebrating ? pet : null, start = m.position.clone(), petStart = friend?.mesh.position.clone();
  const sit = (body, spot) => { body.position.copy(seat.copy(spot).applyMatrix4(boat.mesh.matrix)); body.rotation.set(0, boat.face ?? boat.mesh.rotation.y + Math.PI / 2, 0); };
  const fly = (body, a, b, k, high) => { body.position.lerpVectors(a, b, k).y += Math.sin(k * Math.PI) * high; };
  let part = null, state = 'up';
  player.stop();
  player.hopping = player.riding = true;
  if (player.shadow) player.shadow.visible = false;
  if (friend) { friend.hopping = true; friend.trail.length = 0; if (friend.shadow) friend.shadow.visible = false; }
  m.userData.rest = place.ride = view.copy(start);
  boat.pace = 0; // it waits until everybody is on board

  // Everything as before, and the explorer on this tile.
  const finish = (spot, petSpot) => {
    part?.cancel();
    boat.leave?.(state !== 'down');
    boat.pace = 1;
    boat.rider = place.ride = player.trick = player.leave = player.riding = m.userData.rest = null;
    player.hopping = false;
    if (player.shadow) player.shadow.visible = true;
    player.x = spot.x; player.z = spot.z;
    m.position.copy(place.worldPos(spot.x, spot.z));
    m.rotation.set(0, player.facing = m.rotation.y, 0);
    if (!friend) return;
    if (friend.shadow) friend.shadow.visible = true;
    friend.hopping = false;
    if (friend.place === place) friend.setPlace(place, petSpot.x, petSpot.z);
  };
  const ashore = () => {
    const spot = nearest(place, land, boat.mesh.position);
    return [spot, nearest(place, land, place.worldPos(spot.x, spot.z), spot) || spot];
  };
  // Something else begins: a story, a page with its own place, another explorer.
  player.trick = () => finish(...ashore());
  boat.rider = () => {
    if (game.mode !== 'hub' || game.place !== place || game.player !== player) { player.trick?.(); return; }
    if (state !== 'on' && state !== 'landing') return;
    sit(m, mine);
    if (friend) sit(friend.mesh, theirs);
    view.set(boat.mesh.position.x, start.y + (boat.air?.() || 0), boat.mesh.position.z);
    if (player.queue.length || player.moveIntent) player.leave();
  };
  player.leave = () => {
    if (state !== 'on') return;
    view.sailing = false;
    boat.pace = 0;
    player.stop();
    const [spot, petSpot] = ashore(), to = place.worldPos(spot.x, spot.z), jump = () => jumpOff(spot, petSpot, to, place.worldPos(petSpot.x, petSpot.z));
    if (!boat.land) { jump(); return; }
    state = 'landing';
    boat.land(to, jump);
  };
  const jumpOff = (spot, petSpot, to, petTo) => {
    state = 'down';
    player.stop();
    const high = view.y - to.y;
    const petFrom = friend?.mesh.position.clone(), far = Math.hypot(to.x - m.position.x, to.z - m.position.z);
    from.copy(m.position);
    player.facing = Math.atan2(to.x - from.x, to.z - from.z);
    audio.sfx('swoosh');
    part = tween({ ms: 480 + far * 55, ease: ease.linear, onUpdate(_, k) {
      fly(m, from, to, k, 1 + far * .16);
      m.rotation.y = player.facing;
      view.lerpVectors(from, to, k).y = to.y + high * (1 - k);
      if (friend) fly(friend.mesh, petFrom, petTo, k, .7 + far * .16);
    }, onDone() {
      finish(spot, petSpot);
      audio.sfx('hop');
      player.onArrive?.(spot.x, spot.z);
    } });
  };
  const far = Math.hypot(boat.mesh.position.x - start.x, boat.mesh.position.z - start.z);
  player.facing = Math.atan2(boat.mesh.position.x - start.x, boat.mesh.position.z - start.z);
  audio.sfx('swoosh');
  part = tween({ ms: 480 + far * 55, ease: ease.linear, onUpdate(_, k) {
    m.rotation.y = player.facing;
    fly(m, start, at.copy(mine).applyMatrix4(boat.mesh.matrix), k, 1 + far * .16);
    if (friend) fly(friend.mesh, petStart, at.copy(theirs).applyMatrix4(boat.mesh.matrix), k, .7 + far * .16);
    view.lerpVectors(start, boat.mesh.position, k).y = start.y;
  }, onDone() {
    state = 'on';
    view.sailing = !boat.air;
    view.aloft = !!boat.air;
    boat.pace = 3.4;
    audio.sfx('sparkle');
  } });
  return true;
}
