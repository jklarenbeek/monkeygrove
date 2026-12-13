import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Box3, Group, Vector3 } from 'three';
import { spendBananas } from '../src/state.js';
import { readGrove } from '../src/atlas/grove.js';
import { dressed } from '../src/atlas/terrain.js';
import { AvatarRig, releaseBody } from '../src/avatar.js';
import { accessories } from '../src/dress/art.js';
import { base, rack, slots, change, outfits, item } from '../src/dress/catalog.js';
import {
  wearing, wear, favourites, toggleHeart, quote, pigments, shuffle, encodeLook, decodeLook,
} from '../src/dress/look.js';
import { AVATAR_CREATURES, HATS, TRAILS, FURS } from '../src/models.js';

const start = (bananas = 8) => ({
  bananas, avatar: { creature: 'monkey', hat: null, fur: 'classic', trail: null, pet: 'duckling' },
  owned: { hats: [], furs: ['classic'], trails: [] }, groveLand: readGrove({ stars: 4, sales: 11 }),
});
const save = () => true;
const chef = outfits[4].look;

test('all starter outfits are previewable. Four are free and every playable creature has a style', () => {
  const p = start(0), before = structuredClone(p);
  assert.deepEqual(outfits.map(o => o.look.creature).sort(), AVATAR_CREATURES.map(x => x.id).sort());
  assert.equal(outfits.filter(o => !quote(p, o.look).total).length, 4);
  const clothes = slots.flatMap(k => rack[k].filter(it => it.bag === 'costumes'));
  assert.equal(new Set(clothes.map(c => c.id)).size, 32);
  for (const { look } of outfits) {
    assert.deepEqual(decodeLook(encodeLook(look)), look);
    for (const k of slots) assert(look[k] === null || item(k, look[k]));
  }
  for (let i = 0; i < 50; i++) assert.equal(quote(p, shuffle(p, () => i / 50)).total, 0);
  assert.deepEqual(p, before);
});

test('one banana short, invalid balances, wrong totals and stale prices never buy even a partial set', () => {
  for (const bananas of [7, 0, -1, NaN, Infinity, '8', 8.5, 1e17]) {
    const p = start(bananas), before = structuredClone(p);
    let writes = 0;
    assert.equal(wear(p, chef, 8, () => ++writes), false);
    assert.equal(spendBananas(p, 8), false);
    assert.deepEqual(p, before);
    assert.equal(writes, 0);
  }
  const p = start(20);
  for (const n of [-1, NaN, 0.1, '4', null, Infinity]) assert.equal(spendBananas(p, n), false);
  assert.equal(p.bananas, 20);
  assert.equal(wear(p, chef, 0, save), false);
  assert.equal(wear(p, chef, 7, save), false);
  p.owned.costumes = ['stack'];
  assert.equal(wear(p, chef, 8, save), false);
  assert.equal(quote(p, chef).total, 4);
  p.bananas = 3;
  assert.equal(wear(p, chef, 4, save), false);
  assert.deepEqual(p.owned.costumes, ['stack']);
});

test('a set charges just once, saves at zero and never spends another player’s bananas', () => {
  const p = start(), other = start();
  assert.equal(wear(p, chef, 8, save), true);
  assert.equal(p.bananas, 0);
  assert.deepEqual(wearing(p), chef);
  assert.deepEqual(p.owned.costumes.sort(), ['mariner', 'stack']);
  assert.equal(wear(p, chef, 8, save), false);
  assert.equal(wear(p, chef, 0, save), true);
  assert.equal(quote(p, { ...base, hat: 'stack' }).total, 0);
  assert.deepEqual(other, start());
  assert.equal(quote(other, chef).total, 8);
  assert.equal(wear(p, outfits[7].look, 0, save), false);
  assert.equal(p.avatar.pet, 'duckling');
  assert.equal(wear(p, { ...base, creature: 'duckling' }, 0, save), true);
  assert.equal(p.avatar.pet, null);
  assert.deepEqual(p.groveLand, other.groveLand);
});

test('failed write, quota exception and missing storage restore the exact pre-checkout profile', () => {
  for (const fail of [() => false, () => { throw Error('quota'); }, undefined]) {
    const p = start(12);
    const original = structuredClone(p);
    assert(!wear(p, { ...chef, paint: 'sea' }, 12, fail));
    assert.deepEqual(p, original);
    assert(!toggleHeart(p, base, fail));
    assert.deepEqual(p, original);
  }
});

test('old shop ownership and shared pigments work in both directions', () => {
  const p = start(4);
  Object.assign(p.avatar, { hat: 'cap', fur: 'snow', trail: 'bubble' });
  p.owned = { hats: ['cap'], furs: ['classic', 'snow'], trails: ['bubble'] };
  Object.assign(p.groveLand, { dyes: 5, scarf: 2, paint: 0 });
  const old = wearing(p);
  assert.deepEqual(old, { ...base, hat: 'cap', fur: 'snow', trail: 'bubble', scarf: 'berry', paint: 'sun' });
  assert.equal(quote(p, old).total, 0);
  const dyed = { ...old, scarf: 'sea', paint: 'sea' };
  assert.equal(quote(p, dyed).total, 4);
  assert(wear(p, dyed, 4, save));
  assert.equal(p.groveLand.dyes, 7);
  assert.deepEqual(pigments(dyed), { scarf: 1, paint: 1 });
  assert.equal(quote(p, { ...old, paint: 'sea' }).total, 0);
  assert.equal(change(old, 'creature', 'bunny').hat, null);
  assert.equal(change(old, 'creature', 'bunny').fur, 'classic');
  assert.equal(change(old, 'creature', 'mimi').fur, 'snow');
  for (const [k, list, bag] of [['hat', HATS, 'hats'], ['trail', TRAILS, 'trails'], ['fur', FURS, 'furs']]) {
    for (const it of list) {
      const q = start(it.price);
      assert(wear(q, { ...base, [k]: it.id }, it.price, save));
      assert(q.owned[bag].includes(it.id));
      assert.equal(q.bananas, 0);
    }
  }
});

test('hearts are bounded local combinations. Unaffordable, corrupt or duplicate entries cannot grant gear', () => {
  const p = start();
  assert(!toggleHeart(p, chef, save));
  p.outfits = ['?', encodeLook(chef), encodeLook(base), encodeLook(base)];
  assert.deepEqual(favourites(p), [encodeLook(base)]);
  for (const row of outfits.slice(0, 4)) assert(toggleHeart(p, row.look, save));
  assert(toggleHeart(p, { ...base, face: 'blush' }, save));
  assert.equal(favourites(p).length, 6);
  assert(!toggleHeart(p, { ...base, face: 'shades' }, save));
  assert(toggleHeart(p, base, save));
  assert.equal(favourites(p).length, 5);
  assert.equal(p.bananas, 8);
  assert.deepEqual(wearing(p), base);
});

test('a presentation is bounded, canonical and contains only validated catalogue IDs', () => {
  const text = encodeLook(chef), data = JSON.parse(text);
  assert.deepEqual(data, { v: 1, kind: 'look', parts: chef });
  assert.equal(encodeLook(Object.fromEntries(Object.entries(chef).reverse())), text);
  for (const invalid of [{ ...data, v: 2 }, { ...data, kind: 'dish' }, { ...data, name: 'child' },
    { ...data, parts: [] }, { ...data, parts: { ...base, coat: 'cap' } }, { ...data, parts: { ...base, price: 0 } }]) {
    assert.equal(decodeLook(JSON.stringify(invalid)), null);
  }
  for (const parts of [null, {}, start(), { ...base, creature: null }, { ...base, fur: 'unknown' },
    { ...base, face: ['blush'] }, { ...chef, hat: 'cap' }, { ...base, hat: '__proto__' },
    { ...base, scarf: 'blue' }, { ...base, id: 'secret' }, { ...base, bananas: 2 }]) {
    assert.equal(encodeLook(parts), null);
    assert.equal(quote(start(), parts), null);
    assert.equal(wear(start(), parts, 0, save), false);
  }
  for (const bad of [null, 1, '{', [], ' '.repeat(320) + text]) assert.equal(decodeLook(bad), null);
});

test('all 32 accessories make finite wearable geometry on every body and release it without damaging the cache', () => {
  const rig = new AvatarRig({ atlas: { dressed, accessories } });
  for (const { id, full } of AVATAR_CREATURES) {
    const original = structuredClone(full);
    for (const k of slots) for (const gear of rack[k].filter(it => it.bag === 'costumes')) {
      const look = { ...base, creature: id, [k]: gear.id };
      const mesh = rig.makeAvatarMesh(look, pigments(look));
      assert.equal(mesh.children.length, 2, id + ' ' + gear.id);
      const [body, extra] = mesh.children;
      const bounds = new Box3().setFromObject(extra);
      assert(!bounds.isEmpty() && [...bounds.min, ...bounds.max].every(Number.isFinite));
      assert(bounds.min.y >= -.01 && bounds.max.y < 1.65, id + ' ' + gear.id);
      let disposed = 0;
      body.geometry.addEventListener('dispose', assert.fail);
      extra.geometry.addEventListener('dispose', () => disposed++);
      releaseBody(mesh);
      assert.equal(disposed, 1);
      body.geometry.removeEventListener('dispose', assert.fail);
    }
    assert.deepEqual(full, original);
  }
});

test('dressing keeps the camera target, position, carried object and a single pet shadow', () => {
  const profile = start();
  profile.avatar.pet = null;
  const place = { group: new Group(), worldPos: (x, z) => new Vector3(x, 0, z), cellAt: () => ({}) };
  const game = { atlas: { dressed, accessories }, profile, place };
  const rig = new AvatarRig(game);
  rig.spawnAvatar();
  const player = game.player;
  player.setPlace(place, 2, 4);
  const target = player.mesh;
  const parcel = new Group();
  player.carry(parcel, { value: 3 });
  const petShadow = new Group();
  game.pet = { mesh: new Group(), shadow: petShadow };
  place.group.add(petShadow);
  for (const index of [2, 6, 0]) {
    const look = outfits[index].look;
    profile.avatar = { ...look, pet: null };
    rig.refreshAvatar();
    assert(player.mesh === target && target.parent === place.group, 'camera still follows the moving group');
    assert.deepEqual(target.position.toArray(), [2, 0, 4]);
    assert(parcel.parent === target);
    assert.equal(petShadow.parent, null);
    assert.equal(target.children.length, 3);
    const fresh = rig.makeAvatarMesh(look);
    assert(player.headH >= new Box3().setFromObject(fresh).max.y);
    releaseBody(fresh);
  }
  player.setPlace(place, 8, 34);
  assert.deepEqual(target.position.toArray(), [8, 0, 34]);
});
