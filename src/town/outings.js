import { say as s } from '../atlas/paper.js';
import { villages } from '../villages/atlas.js';
import { resting } from '../seasons.js';
import { working, address } from './life.js';

const pools = ['shower', 'spa', 'pool', 'fountain'];
const plants = ['wood', 'park', 'garden'];

export function invitation(d, i, now) {
  const stop = d.stops.find(item => item.i === i);
  if (!stop || !now || now.shelter || !working(d.tiles, d.info, i)) return null;
  const { id } = stop;
  const action = pools.includes(id) ? s('Spetter met ', 'Splash with ') :
    id === 'wheel' ? s('Rondje met ', 'Ride with ') :
      plants.includes(id) ? s('Zoek bloemen met ', 'Find flowers with ') :
        id === 'shop' || id === 'factory' ? s('Proef ijs met ', 'Taste ice cream with ') :
          s('Dans met ', 'Dance with ');
  const preferred = plants.includes(id) || id === 'shop' ? 1 : 0;
  const awake = j => !resting(villages[j].friend, now);
  const who = [preferred, 1 - preferred, 2].find(awake);
  return who == null ? null : { who, stop, action };
}

// A real gondola, bath or front step. Place the visitor on the moving part
// while keeping the animal upright. Never change the occupant of a walk tile.
export function enjoy(place, d, visitor, calm, time, arriving) {
  const { hero, stop } = visitor;
  const { id, i } = stop;
  const { x, z } = address(d.index, i);
  const water = pools.includes(id);
  const wave = calm ? 0 : Math.sin(time / 300);
  if (water) {
    hero.position.copy(place.worldPos(x, z, (id === 'spa' ? .34 : .12) + .05 * wave));
    hero.position.z += id === 'fountain' ? .56 : .17;
    hero.scale.setScalar(.66);
  } else if (id === 'wheel') {
    const angle = place.gondolas.get(i).rotation.z;
    hero.position.copy(place.worldPos(x, z, (35 + 22 * Math.cos(angle)) / 32));
    hero.position.x -= 22 * Math.sin(angle) / 32;
    hero.position.z += .27;
    hero.scale.setScalar(.51);
  } else {
    hero.position.y = .035 + .28 * Math.abs(wave);
    hero.rotation.z = .18 * wave;
  }
  hero.rotation.y = .62 + .24 * wave;
  if (!calm && arriving) {
    if (water) place.fx?.splash(hero.position, 23);
    else place.fx?.confetti(hero.position, 18);
  }
}
