import { enjoy } from './outings.js';
import { makeTextSprite } from '../entities.js';
import { reducedMotion } from '../a11y.js';
import { resting } from '../seasons.js';
import { villages } from '../villages/atlas.js';
import { destination, journey, earned, pier } from './life.js';
import { limit } from './plan.js';

export const partners = ['Tuk', 'Pip', 'Olli'];
export const goods = ['🚌', '🌷', '🍦'];

// A village keeps its own stop, flower stand or ice cart after its first
// order, even after the explorer redesigns the district or visits another.
export function keepsakes(place, art, p) {
  const built = new Set();
  place.deliver = () => {
    let mask = 0;
    for (let n = 0; n < limit; n++) mask |= earned(p, n);
    villages.forEach(({ x, z }, i) => {
      if (!(mask & (1 << i)) || built.has(i)) return;
      built.add(i);
      const stand = art.group(place.group);
      stand.position.copy(place.worldPos(x + 1, z));
      const { box, finish } = art.batch(stand);
      box(0xad6032, 0, .23, 0, .86, .32, .5);
      box(0xffc653, 0, .39, 0, .93, .08, .58);
      if (i === 0) {
        box(0x1d626b, 0, .49, 0, .8, .14, .2);
        box(0xf78635, .29, .72, 0, .08, .78, .08);
        box(0xffce39, .29, 1.09, 0, .4, .33, .09);
        box(0x287a8a, .29, 1.1, .05, .28, .13, .04);
      } else {
        for (const n of [-1, 0, 1]) {
          box(i === 1 ? 0x359456 : 0xe7a454, n * .26, .54, 0, .09, .26, .09);
          box([0xff715d, 0xffe26b, 0xff97ab][n + 1], n * .26, .71, 0, .22, .2, .22);
        }
        for (const side of [-.35, .35]) box(0x175776, side, .65, -.19, .06, 1, .06);
        for (let j = -2; j < 3; j++) box(j % 2 ? 0xfff3ce : i === 1 ? 0x26bf74 : 0xf76458, j * .2, 1.13, 0, .2, .16, .7);
      }
      finish();
      place.cellAt(x + 1, z).walk = false;
      place.registerPickable(stand, { x: x + 1, z }, { magnet: 14 });
      place.landmarks.set((x + 1) + ',' + z, { x: x + 1, z, kind: 'partner', who: i });
    });
  };
  place.deliver();
}

function settleHome(place, resident, who) {
  const { hero, shadow } = resident;
  const { x, z } = villages[who];
  resident.away = false;
  resident.stop = null;
  resident.x = x;
  resident.z = z;
  hero.scale.setScalar(1);
  hero.rotation.z = 0;
  hero.position.copy(place.worldPos(x, z));
  if (shadow) {
    shadow.visible = true;
    shadow.position.set(hero.position.x, .02, hero.position.z);
  }
}

function track(place, resident) {
  const pos = resident.hero.position;
  if (resident.shadow) resident.shadow.position.set(pos.x, .04, pos.z);
  resident.x = Math.round(pos.x + place.size.w / 2 - .5);
  resident.z = Math.round(pos.z + place.size.d / 2 - .5);
}

function stride(place, hero, a, b, next, dt, request) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const speed = request ? (a.x < pier.x ? .017 : .0065) : .0026 * place.routine.pace;
  next = Math.min(1, next + dt * speed / (Math.abs(dx) + Math.abs(dz)));
  hero.rotation.y = Math.atan2(dx, dz);
  hero.position.copy(place.worldPos(a.x, a.z));
  hero.position.x += dx * next;
  hero.position.z += dz * next;
  hero.position.y = .03 + .11 * Math.abs(Math.sin(Math.PI * next));
  return next;
}

function parcel(hero, who) {
  const sprite = makeTextSprite(goods[who], { fontSize: 44, bg: '#fff9e2', scale: .73 });
  hero.add(sprite);
  sprite.position.y = 1.48;
  sprite.visible = false;
  return sprite;
}

function standing(resident) {
  resident.hero.scale.setScalar(.79);
  resident.hero.rotation.z = 0;
  if (resident.shadow) resident.shadow.visible = true;
}

const same = (a, b) => a && b && a.x === b.x && a.z === b.z;

// Reuse the original character and shadow. Their paths never reserve street
// tiles, so a parade cannot trap the player. A resting partner leaves orders
// at the noticeboard. Motion-reduced players meet everyone at a stop.
function traveller(place, d, resident, who) {
  const { hero, shadow } = resident;
  const { friend } = villages[who];
  let calm = reducedMotion();
  const bubble = parcel(hero, who);
  let points, step, wait, next, returning, request, turn, outing = false, first = true;
  function home() {
    request = null;
    bubble.visible = false;
    settleHome(place, resident, who);
  }
  home();
  hero.userData.pickCell = () => resident;
  function leave(now) {
    const stop = request?.stop || destination(d, who, now, outing);
    if (!stop && (now.shelter || now.weather === 'rain')) return;
    resident.stop = stop;
    resident.away = true;
    hero.rotation.x = hero.rotation.z = 0;
    hero.scale.setScalar(.79);
    points = journey(d, who, stop);
    step = calm || first && who !== 1 ? points.length - 1 : first ? points.findIndex(pt => pt.x === pier.x - 4) : 0;
    first = returning = false;
    wait = 0;
    next = 0;
    hero.position.copy(place.worldPos(points[step].x, points[step].z));
  }
  // An invitation can redirect a visitor from another street. Retrace
  // their saved road only as far as the fork shared by the two paths.
  resident.invite = stop => {
    request = { stop, path: journey(d, who, stop) };
    turn = 0;
    if (!resident.away) leave(place.routine);
    if (!resident.away) return;
    if (!calm) {
      while (turn < step && same(points[turn + 1], request.path[turn + 1])) turn++;
    } else turn = step;
    returning = step > turn;
    next = 0;
    wait = 0;
    standing(resident);
    bubble.visible = false;
  };
  function move(dt) {
    if (request?.path && step === turn) {
      resident.stop = request.stop;
      points = request.path;
      request.path = null;
      if (calm) step = points.length - 1;
      hero.position.copy(place.worldPos(points[step].x, points[step].z));
      returning = false;
    }
    const end = returning ? 0 : points.length - 1;
    if (step === end) {
      if (returning) {
        home();
        wait = 2200 + who * 800;
        outing = !outing;
        return;
      }
      const arrived = !wait;
      if (arrived) wait = 10500 + who * 1200;
      bubble.visible = !request;
      hero.rotation.y = calm ? .68 : .68 + Math.sin(wait / 1800) * .35;
      if (request || outing && resident.stop) {
        enjoy(place, d, resident, calm, wait, arrived);
        if (shadow) shadow.visible = false;
      }
      if (calm) return;
      wait -= dt;
      if (wait <= 0) {
        returning = true;
        request = null;
        standing(resident);
      }
      return;
    }
    const to = points[step + (returning ? -1 : 1)];
    next = stride(place, hero, points[step], to, next, dt, request);
    if (next === 1) {
      step += returning ? -1 : 1;
      next = 0;
    }
  }
  let period;
  place.addEntity({ update(dt) {
    const now = place.routine;
    if (!now) return;
    calm = place.calm ?? calm;
    const key = now.phase + now.weather + now.season + calm;
    if (key !== period) {
      home();
      period = key;
      first = true;
      wait = 0;
    }
    if (!resident.away) {
      wait -= dt;
      if (wait > 0 || resting(friend, now)) return;
      leave(now);
    }
    if (!resident.away) return;
    move(dt);
    if (!resident.away) return;
    track(place, resident);
  } });
}

export function commute(place, d) {
  place.residents.forEach((resident, i) => traveller(place, d, resident, i));
}
