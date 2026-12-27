// The birthday of the explorer. Only where a parent has entered the date, on every quality tier: for
// one day a cake floats on the pond beside the arrival, with a candle for every year. For whoever comes
// near, or touches it, the birthday song plays and the candles go out. After a while they burn again.
// In the evening a rocket writes the age (fireworks.js). Nothing is counted, paid, saved or sent.
import * as THREE from 'three';
import { buildVoxelMesh } from './voxel.js';
import { ageOnDate } from './curriculum/placement.js';
import { activeProfile } from './state.js';
import { reducedMotion } from './a11y.js';
import { makeGlowSprite } from './glow.js';
import { bits } from './playthings.js';
import { pondNear } from './festivetree.js';
import { audio } from './audio.js';

// Three layers, so that the candles stand above the roofs of the shops around the pond.
const WIDE = 17, MID = 8, S = 2.1 / WIDE, TIERS = [7.3, 6.2, 5.2], EACH = 5, TOP = 2 + EACH * TIERS.length;
const MOST = 16, DARK = 14; // candles, and seconds until they burn again
const WAX = [0x5cc8ff, 0xffd84a, 0x7ddc6f, 0xff8a5c, 0xb98cff];
const PAPER = [0xff5f7e, 0xffd84a, 0x5cc8ff, 0x7ddc6f, 0xffffff];

// How old the explorer has become today, or 0 on every other day. Born on 29 February: on 1 March.
export function birthdayAge(birthDate, now = new Date()) {
  const day = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const age = birthDate ? ageOnDate(birthDate, day(now)) : 0;
  const before = birthDate ? ageOnDate(birthDate, day(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 12))) : 0;
  return age > 0 && age !== before ? age : 0;
}

function model() {
  const layers = [], cake = ['CDL', 'KDL', 'CDL'];
  for (let y = 0; y <= TOP; y++) layers.push(Array.from({ length: WIDE }, (_, z) => Array.from({ length: WIDE }, (_, x) => {
    const far = Math.hypot(x - MID, z - MID), turn = Math.round((Math.atan2(z - MID, x - MID) / Math.PI + 1) * 20);
    if (y === 0) return far < 8.4 ? (z % 3 === 2 ? 'p' : 'P') : '.';
    if (y === 1) return far < 8.1 ? 'W' : '.';
    const tier = Math.floor((y - 2) / EACH), k = (y - 2) % EACH, r = TIERS[tier], below = TIERS[tier - 1];
    // Dots of cream on every edge, and strawberries in between on the top.
    if (k === 0 && below && far > r + .2 && far < below - .1) return turn % 4 < 2 ? 'W' : '.';
    if (y === TOP) return far < 1.4 ? 'R' : '.';
    if (far > r) return '.';
    // The icing runs down here and there.
    if (k === EACH - 1 || (k === EACH - 2 && turn % 5 < 2)) return cake[tier][2];
    return k === 1 ? cake[tier][1] : cake[tier][0];
  }).join('')));
  return { palette: { P: '#a8703f', p: '#8a5930', W: '#fffaf0', C: '#f3cf90', K: '#8a5a3c', D: '#d9486b', L: '#ff9fc4', R: '#e5484d' }, layers };
}

// The song, in beats: when a note begins and how high it is.
export const SONG = [];
{
  let beat = 0;
  for (const line of [[67, 67, 69, 67, 72, 71], [67, 67, 69, 67, 74, 72], [67, 67, 79, 76, 72, 71, 69], [77, 77, 76, 72, 74, 72]]) {
    line.forEach((note, i) => { SONG.push([beat, note]); beat += [.75, .25][i] ?? (i === line.length - 1 ? 3 - (line.length - 5) : 1); });
  }
}
const BEAT = .34, LEAD = .6, LONG = LEAD + 23 * BEAT; // the band falls silent first
const AGAIN = 6e5; // so long nobody hears it again without asking, also after a lesson
let sung = -Infinity;

export function birthdayCake(place, age = birthdayAge(activeProfile()?.curriculum?.birthDate)) {
  const spot = age > 0 && pondNear(place);
  if (!spot) return null;
  const count = Math.min(MOST, age), group = new THREE.Group(), cake = buildVoxelMesh(model(), { cacheKey: 'birthday-cake' });
  cake.scale.setScalar(S);
  group.add(cake);
  const stick = (h, light) => {
    const mat = light ? new THREE.MeshBasicMaterial({ color: 0xffc44d, toneMapped: false }) : new THREE.MeshLambertMaterial();
    mat._owned = true;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(S, h, S), mat, count);
    group.add(mesh);
    return mesh;
  };
  const m = new THREE.Matrix4(), c = new THREE.Color(), high = S * 4.4, wax = stick(high), flames = stick(S * 1.9, true);
  // All round the strawberry, the first one in front, so that every candle can be counted.
  const at = Array.from({ length: count }, (_, i) => {
    const a = Math.PI / 4 + (i + (count % 2 ? 0 : .5)) / count * Math.PI * 2, r = S * (count < 4 ? 2.8 : 4.1);
    return new THREE.Vector3(Math.cos(a) * r, TOP * S, Math.sin(a) * r);
  });
  at.forEach((p, i) => {
    wax.setMatrixAt(i, m.makeTranslation(p.x, p.y + high / 2, p.z));
    wax.setColorAt(i, c.set(WAX[i % WAX.length]));
  });
  const shine = makeGlowSprite(0xffb84d, .5, .4);
  shine.position.y = TOP * S + high;
  group.add(shine);
  const home = place.worldPos(spot.x, spot.z);
  group.position.set(home.x, -.2, home.z);
  group.userData.alive = true;
  place.group.add(group);
  const paper = bits(place.group), over = new THREE.Vector3();
  let song = -1, from = 0, next = 0, dark = 0, near = false, tick = 1, lit = 1;
  const sing = () => {
    if (song >= 0 || dark > 0) return false;
    song = next = 0;
    from = sung = performance.now();
    audio.overlay('quiet');
    return true;
  };
  // By the real clock, so that a slow device keeps time. Every note is planned just before it sounds:
  // whoever walks into a shop halfway does not take the song along.
  const play = () => {
    song = (performance.now() - from) / 1000;
    for (; next < SONG.length && LEAD + SONG[next][0] * BEAT < song + .3; next++) {
      const wait = LEAD + SONG[next][0] * BEAT - song;
      if (wait > -.05) audio.note(SONG[next][1], Math.max(0, wait));
    }
  };
  return {
    group, spot, age, sing,
    get burning() { return lit; },
    update(dt, time, night = 0) {
      const calm = reducedMotion();
      if (!calm) group.position.y = -.2 + Math.sin(time * 1.1) * .02;
      // A page or a shop has music of its own: then the song is over at once, and the candles stay lit.
      if (song >= 0 && audio.borrowed !== 'quiet') song = -1;
      if (song >= 0) play();
      if (song > LONG) {
        song = -1;
        dark = DARK;
        if (!calm) paper.burst(over.set(home.x, TOP * S + .3, home.z), false, 22, PAPER);
        audio.sfx('sparkle');
        audio.overlay();
      } else if (dark > 0) dark -= dt;
      paper.update(dt);
      // During the last line they go out, one after another.
      const left = song >= 0 ? Math.ceil(count * Math.min(1, (LONG - song) / (6 * BEAT))) : dark > 0 ? 0 : count;
      shine.material.opacity = (.25 + .4 * night) * left / count;
      if ((tick += dt) < .08 && left === lit) return;
      tick = 0;
      lit = left;
      at.forEach((p, i) => {
        const burns = i < left ? (calm ? 1 : .85 + .25 * Math.sin(time * 9 + i * 2.3)) : 0;
        flames.setMatrixAt(i, m.makeScale(burns, burns, burns).setPosition(p.x, p.y + high + S * burns, p.z));
      });
      flames.instanceMatrix.needsUpdate = true;
    },
    // Somebody lands on (x, z). Not the monkey of the title, and not in the middle of a story.
    step(x, z) {
      const close = Math.hypot(x - spot.x, z - spot.z) < 3.2;
      if (close && !near && place.mayBoard?.() && performance.now() - sung > AGAIN) sing();
      near = close;
    },
    // A finger on the cake. The land behind it is so near that input.js would take it for a tap on the ground.
    touch({ world }, x, y) {
      const [top, foot, side] = [[0, (TOP + 5) * S, 0], [0, .9, 0], [.8, .9, -.8]].map(([a, h, b]) => world.screenPos(over.set(home.x + a, h, home.z + b)));
      if (y < top.y - 8 || y > foot.y || Math.abs(x - foot.x) > Math.max(24, side.x - foot.x)) return false;
      if (!sing()) audio.note(84);
      return true;
    },
  };
}
