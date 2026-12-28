// AvatarRig — the player body + pet follower mesh lifecycle, shared by every
// scene builder (hub, chamber, business). Builds the chosen avatar creature
// from the profile (default monkey, with the monkey's equipped fur/hat), swaps
// it in place when the shop changes it, and spawns or respawns the follower pet
// beside the player. It reaches the Game for the active scene
// (player/pet/place/profile).
import * as THREE from 'three';
import { Player, PetFollower } from './player.js';
import { makeCharacter } from './entities.js';
import { HATS, FURS, MONKEY_HAT_Y, getCreature, DEFAULT_CREATURE_ID } from './models.js';
import { buildVoxelMesh, folk } from './voxel.js';
import { Trail } from './trails.js';

export class AvatarRig {
  constructor(game) {
    this.game = game;
    this.trail = null; // what flies behind the explorer, one for each scene
  }

  // The equipped trail from the shop, behind the player while they hop. Called every
  // frame; costs nothing when no trail is equipped.
  updateTrail(dt) {
    const { profile, player, place, world, mode } = this.game, id = profile?.avatar.trail;
    if (!id || !player || !place?.group) { this.trail?.remove(); this.trail = null; return; }
    if (this.trail?.place !== place || this.trail.id !== id) {
      this.trail?.remove();
      this.trail = new Trail(place, id);
    }
    // Only the island keeps petals on the ground for a while: everywhere else things are counted.
    if (player.hopping) this.trail.follow(dt, player.mesh.position, place.worldPos(player.x, player.z).y, mode !== 'hub');
    this.trail.update(dt, world.camera.quaternion);
  }

  spawnAvatar() {
    const body = this.makeAvatarMesh(this.game.profile.avatar);
    this.game.player = new Player(body);
    this.game.player.headH = carryHeight(body);
  }

  // Build the player's full-size body for whichever creature they chose
  // (default monkey). Fur tints only fur-capable creatures (monkey/mimi share
  // the F/f slots); hats anchor only on hat-capable creatures (monkey). The
  // ':f' cache-key suffix keeps the full body distinct from the chibi (':s').
  makeAvatarMesh(avatar, look = this.game.profile?.groveLand, atlas = this.game.atlas) {
    const creature = getCreature(avatar?.creature || DEFAULT_CREATURE_ID);
    const fur = creature.fur ? (FURS.find((f) => f.id === avatar?.fur) || FURS[0]) : null;
    const body = atlas?.dressed(creature.full, look) || creature.full;
    // Dye combinations are personal and short lived in the mirror.
    const cacheKey = body === creature.full ? 'creature:' + creature.id + ':f' : null;
    const g = makeCharacter(body, 0.85, fur?.palette || null, cacheKey);
    const hat = creature.hat && avatar?.hat ? HATS.find((h) => h.id === avatar.hat) : null;
    if (hat) {
      const hm = buildVoxelMesh(hat.model, { cacheKey: 'hat:' + hat.id });
      const vs = g.userData.voxelScale;
      hm.scale.setScalar(vs);
      hm.position.y = ((creature.hatY ?? MONKEY_HAT_Y) + (hat.dy || 0)) * vs;
      g.add(hm);
    }
    atlas?.accessories(g, creature, avatar, look);
    return folk(g); // the hat and the coat too
  }

  refreshAvatar() {
    const game = this.game;
    if (!game.player || !game.place) return;
    // The camera and active hops track the player's group by identity.
    // Replace only the figure inside it, leaving its transform and cargo intact.
    const { player } = game;
    const body = this.makeAvatarMesh(game.profile.avatar);
    player.headH = carryHeight(body);
    const anchor = player.mesh;
    for (const child of [...anchor.children]) {
      if (child !== player.carrying) releaseBody(child);
    }
    anchor.add(...body.children);
    Object.assign(anchor.userData, body.userData);
    this.respawnPet();
  }

  spawnPet(near) {
    const game = this.game;
    const petId = game.profile.avatar.pet;
    if (!petId) { game.pet = null; return; }
    // A follower can never be the same creature you're playing as.
    if (petId === (game.profile.avatar.creature || DEFAULT_CREATURE_ID)) { game.pet = null; return; }
    const def = getCreature(petId);
    if (!def || def.id !== petId || !def.canBePet) { game.pet = null; return; }
    const mesh = makeCharacter(def.small, 0.45, null, 'creature:' + def.id + ':s');
    game.pet = new PetFollower(mesh, def.anim); // per-pet personality
    const spot = this.findFreeNear(near.x, near.z) || near;
    game.pet.setPlace(game.place, spot.x, spot.z);
  }

  respawnPet() {
    const game = this.game;
    if (game.pet) {
      game.pet.mesh.removeFromParent();
      game.pet.shadow?.removeFromParent();
      game.pet = null;
    }
    if (game.player) this.spawnPet({ x: game.player.x, z: game.player.z });
  }

  findFreeNear(x, z) {
    for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, -1]]) {
      const c = this.game.place.cellAt(x + dx, z + dz);
      if (c && c.walk) return { x: x + dx, z: z + dz };
    }
    return null;
  }
}

// Measure at the origin, before adding cargo or attaching to the island.
function carryHeight(body) {
  return Math.max(.95, new THREE.Box3().setFromObject(body).max.y);
}

// Shared body and shop hat geometry stay cached. Fitting room and worn
// outfit batches belong to a single instance.
export function releaseBody(mesh) {
  mesh.removeFromParent();
  mesh.traverse(o => {
    if (o.geometry && !o.geometry._cached) o.geometry.dispose();
  });
}
