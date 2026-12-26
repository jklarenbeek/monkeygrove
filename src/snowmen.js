// One snowman on every island, in winter. He is only company: he fills no cell and has no
// task. Whoever walks into him sees him hop aside and look around.
import * as THREE from 'three';
import { buildVoxelMesh, withPalette } from './voxel.js';
import { makeContactShadow } from './blobshadow.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { lawn, openSpots } from './playthings.js';

const SNOWMAN = {
  palette: { W: '#ffffff', w: '#dbe8f5', K: '#26303f', O: '#f2872e', S: '#e5484d', B: '#7d5138' },
  layers: [
    ['..www..', '.wwwww.', 'wwwwwww', 'wwwwwww', 'wwwwwww', '.wwwww.', '..www..'],
    ['..WWW..', '.WWWWW.', 'WWWWWWW', 'WWWWWWW', 'WWWWWWW', '.WWWWW.', '..WWW..'],
    ['.......', '..WWW..', '.WWWWW.', '.WWWWW.', '.WWWWW.', '..WKW..', '.......'],
    ['.......', '..WWW..', '.WWWWW.', '.WWWWW.', '.WWWWW.', '..WWW..', '.......'],
    ['.......', '..WWW..', '.WWWWW.', 'BWWWWWB', '.WWWWW.', '..WKW..', '.......'],
    ['.......', '..SSS..', '.SSSSS.', '.SSSSS.', '.SSSSS.', '..SSS..', '....S..'],
    ['.......', '..WWW..', '.WWWWW.', '.WWWWW.', '.WWWWW.', '..WWW..', '.......'],
    ['.......', '..WWW..', '.WWWWW.', '.WWWWW.', '.WWWWW.', '..WWW..', '...O...'],
    ['.......', '..WWW..', '.WWWWW.', '.WWWWW.', '.WWWWW.', '..KWK..', '.......'],
    ['.......', '..SSS..', '.SSSSS.', '.SSSSS.', '.SSSSS.', '..SSS..', '.......'],
    ['.......', '.......', '..SSS..', '..SSS..', '..SSS..', '.......', '.......'],
    ['.......', '.......', '.......', '...W...', '.......', '.......', '.......'],
  ],
};
// A scarf and a woolly hat in the colour of the island.
const SCARVES = {
  home: '#e5484d', tide: '#2aa7c9', garden: '#f2b632', stump: '#e07a3a', vines: '#8a5fd0', coast: '#ffb52b',
  moon: '#4b7fd1', mill: '#14acb4', bloom: '#ff6fa3', cape: '#6d4bc4', stars: '#5a5fd0',
};
const HIGH = 1.15;
const pick = (x, z) => { const s = Math.sin(x * 41.3 + z * 289.1) * 9157.31; return s - Math.floor(s); };

// The same open lawn on each island every winter.
export const snowSpots = place => openSpots(place, { islands: SCARVES });

export function snowmen(place) {
  let men = null;
  const stand = ({ id, x, z }) => {
    const group = new THREE.Group(), body = buildVoxelMesh(withPalette(SNOWMAN, { S: SCARVES[id] }), { cacheKey: 'snowman:' + id });
    body.scale.setScalar(HIGH / SNOWMAN.layers.length);
    group.add(body, makeContactShadow({ radius: .42 }));
    group.position.copy(place.worldPos(x, z));
    group.rotation.y = Math.PI / 4 + (pick(z, x) - .5) * .8; // he looks towards the child on this side of the screen
    group.userData.alive = true; // settle.js never joins him, so he hops at once
    place.group.add(group);
    return { x, z, group, body, hop: null };
  };
  const build = () => snowSpots(place).map(stand);
  const free = (x, z, h) => {
    const c = place.cellAt(x, z);
    return lawn(c) && c.h === h && !men.some(m => m.x === x && m.z === z);
  };
  return {
    get men() { return men; },
    // One that a child rolled (snowballs.js) jumps up out of the snow.
    welcome(spot) {
      const man = stand(spot), at = man.group.position.clone(), { y } = man.group.rotation;
      if (!reducedMotion()) man.hop = { k: 0, from: at, to: at, turn: y - Math.PI * 2, face: y };
      men.push(man);
    },
    update(dt) {
      const winter = place.season === 'winter';
      if (winter) men ??= build();
      for (const man of men || []) {
        man.group.visible = winter;
        if (!man.hop) continue;
        const k = man.hop.k = Math.min(1, man.hop.k + dt / .42);
        man.group.position.lerpVectors(man.hop.from, man.hop.to, k);
        man.body.position.y = Math.sin(k * Math.PI) * .5;
        man.group.rotation.y = man.hop.turn + (man.hop.face - man.hop.turn) * k;
        if (k === 1) man.hop = null;
      }
    },
    // The explorer lands on (x, z), coming from `from`.
    step(x, z, from) {
      if (place.season !== 'winter') return false;
      const man = men?.find(m => m.x === x && m.z === z), c = place.cellAt(x, z);
      if (!man || !c) return false;
      const [dx, dz] = from ? [Math.sign(x - from.x), Math.sign(z - from.z)] : [0, 1];
      // First to a side, then ahead. Never back to where the child came from.
      const way = [[dz, -dx], [-dz, dx], [dx + dz, dz - dx], [dx - dz, dz + dx], [dx, dz]]
        .map(([a, b]) => [Math.sign(a), Math.sign(b)]).find(([a, b]) => (a || b) && free(x + a, z + b, c.h));
      if (!way) return false;
      man.x = x + way[0];
      man.z = z + way[1];
      const to = place.worldPos(man.x, man.z), turn = man.group.rotation.y;
      // He turns to look at whoever that was, the short way round.
      let face = Math.atan2(-way[0], -way[1]);
      face = turn + Math.atan2(Math.sin(face - turn), Math.cos(face - turn));
      if (reducedMotion()) {
        man.group.position.copy(to);
        man.group.rotation.y = face;
      } else man.hop = { k: 0, from: man.group.position.clone(), to, turn, face };
      audio.sfx('hop');
      return true;
    },
  };
}
