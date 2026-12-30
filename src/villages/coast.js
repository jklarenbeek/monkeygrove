import { makeCharacter, makeTextSprite } from '../entities.js';
import { getCreature } from '../models.js';
import { reducedMotion } from '../a11y.js';
import { resting } from '../seasons.js';
import { t } from '../i18n.js';
import { sculptor } from '../grove/sculptor.js';
import { cottage, planter } from './cottages.js';
import { activities, villages, cottages, countAt, stopIndex, readPost, paint, yard } from './atlas.js';

// The gate of Tuk's farm, in the wheat behind Reedmill.
function farmGate(place, art, doors) {
  const mill = villages.find(v => v.id === 'mill'), cell = { x: mill.x, z: mill.z + 5 };
  if (!place.cellAt(cell.x, cell.z)?.walk) return;
  place.cellAt(cell.x, cell.z).walk = false;
  doors.set(cell.x + ',' + cell.z, { ...cell, kind: 'farm' });
  const gate = art.group(place.group), b = art.batch(gate);
  for (const s of [-1, 1]) {
    b.box(0x8c5230, s * .72, .7, 0, .17, 1.4, .17);
    b.box(0xffd451, s * .72, 1.45, 0, .24, .12, .24);
    b.box(0xe9bd4f, s * .72, .2, .3, .42, .34, .3);
    b.box(0xb98a2e, s * .72, .2, .3, .08, .35, .31);
  }
  b.box(0xa8683c, 0, 1.2, 0, 1.75, .3, .12);
  for (const [i, tint] of [0xf4c95d, 0xe8432e, 0xff8a2b, 0x6a3fc0].entries()) b.box(tint, -.45 + i * .3, 1.2, .08, .2, .18, .04);
  for (const y of [.25, .5]) b.box(0xfff6ea, 0, y, 0, 1.3, .08, .07);
  b.finish();
  gate.position.copy(place.worldPos(cell.x, cell.z));
  place.registerPickable(gate, cell, { anchorY: .7, magnet: 24 });
  const label = makeTextSprite('🚜 ' + t('farm.title'), { bg: '#fff8ec', fontSize: 42, scale: 1, named: true });
  label.position.copy(place.worldPos(cell.x, cell.z, 1.85));
  place.group.add(label);
  place.registerPickable(label, cell, { magnet: 0 });
}

export function settleCoast(place, value) {
  const post = readPost(value), art = sculptor(), calm = reducedMotion();
  const doors = place.villageDoors = new Map();
  place.residents = [];
  farmGate(place, art, doors);
  for (const original of villages) {
    const plot = yard(post, original.id);
    const town = paint(original, plot);
    const { x, z, id, friend } = town;
    function put(mesh, dx, dz, lift = 0) {
      const cell = { x: x + dx, z: z + dz };
      place.cellAt(cell.x, cell.z).walk = false;
      doors.set(cell.x + ',' + cell.z, { ...cell, kind: 'village', id });
      mesh.position.copy(place.worldPos(cell.x, cell.z, lift));
      place.group.add(mesh);
      place.registerPickable(mesh, cell, { anchorY: .72, magnet: 20 });
    }
    cottages.forEach(([dx, dz], i) => {
      const lit = post.plays[stopIndex(id, activities[i])] > 0;
      const { group, wheel } = cottage(art, place.group, town, i, lit);
      group.rotation.y = .27;
      group.scale.setScalar(i === 1 ? .93 : .81);
      put(group, dx, dz);
      place.addGroundShadow(x + dx, z + dz, { radius: .84 });
      if (wheel && !calm) place.addEntity({ update(dt) { wheel.rotation.z -= .00063 * dt * (place.routine?.breeze ? 3 : 1); } });
    });
    const flowers = planter(art, place.group, plot);
    flowers.scale.setScalar(.68);
    flowers.position.copy(place.worldPos(x - 1, z - 1));
    const hero = makeCharacter(getCreature(friend).full, 1.06, null, 'creature:' + friend + ':f');
    hero.rotation.y = .64;
    put(hero, 0, 0);
    // A saved neighbourhood can borrow this very mesh. The label and houses
    // keep their village doors while their owner walks across the bridge.
    const resident = { hero, shadow: place.addGroundShadow(x, z, { radius: .43 }) };
    place.residents.push(resident);
    let time = 0;
    place.addEntity({ update(dt) {
      const now = place.routine;
      if (!now || resident.away) return;
      if (!calm) time += dt * .002 * now.pace;
      const asleep = resting(friend, now) || now.shelter;
      hero.rotation.z = now.breeze ? .27 : 0;
      hero.scale.y = asleep ? .76 : now.weather === 'rain' ? .88 : 1;
      hero.rotation.x = asleep ? .38 : now.phase === 'dawn' ? -.19 : .05;
      hero.rotation.y = now.phase === 'dusk' ? -.26 : .48 + (asleep ? 0 : .38 * Math.sin(time));
    } });
    const label = makeTextSprite((countAt(post, id) === 3 ? '★ ' : '') + t('village.' + id),
      { bg: '#fff8ec', fontSize: 44, scale: 1.03, named: true });
    put(label, 0, 0, 1.53);
    for (const sign of [-1, 1]) {
      const spot = place.worldPos(x + 3 * sign, z - 1);
      const bush = art.prop(place.group, 'bush', spot.x, spot.y, spot.z, .66);
      bush.rotation.y = sign * .22;
      art.prop(place.group, id === 'cape' ? 'flowerBlue' : id === 'mill' ? 'flowerYellow' : 'flowerPink',
        spot.x, .14, spot.z + .37, .6);
    }
  }
}
