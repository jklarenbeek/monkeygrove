// Five animals make music on the sand of Music Beach. Each has its own song of the beach band and
// tells which rhythm it is.
import { makeTextSprite } from '../entities.js';
import { audio } from '../audio.js';
import { reducedMotion } from '../a11y.js';
import { rhythms } from '../houses/club/rhythms.js';
import { blob } from './facades.js';
import { say } from './paper.js';

// `id` is the song. `x`, `z` is the cell of the animal.
export const buskers = [
  { id: 'firefly', x: 47, z: 66, face: '🐞' },
  { id: 'turtle', x: 26, z: 69, face: '🐢' },
  { id: 'parrot', x: 31, z: 69, face: '🦜' },
  { id: 'octopus', x: 43, z: 69, face: '🐙' },
  { id: 'pelican', x: 50, z: 69, face: '🐦' },
];
// Whose song do you hear at this spot?
export const busker = ({ x, z }) => buskers.find(b => Math.hypot(b.x - x, b.z - z) < 2.6);

const eyes = (b, y, z, gap = 0.13, size = 0.1) => {
  for (const s of [-1, 1]) {
    b.box(0x2b2230, s * gap, y, z, size, size * 1.3, 0.03);
    b.box(0xffffff, s * gap + 0.02, y + 0.03, z + 0.015, size * 0.35, size * 0.4, 0.02);
  }
};
// `b` is the body, which dances, and `lamp` shines. The front looks at the sea road, to the north.
const art = {
  turtle(b) {
    blob(b, [0x2f8f4e, 0x3fae5f, 0x58c777], 0, 0.5, -0.05, 0.86, 0.8, 0.8, 7);
    for (const [x, y] of [[-0.2, 0.62], [0.2, 0.62], [0, 0.82]]) b.box(0xffd76a, x, y, 0.24, 0.16, 0.14, 0.06);
    b.box(0xffe9bd, 0, 0.42, 0.28, 0.5, 0.44, 0.1);
    blob(b, 0x9ad877, 0, 1.06, 0.14, 0.5, 0.46, 0.46, 6);
    eyes(b, 1.1, 0.37);
    b.box(0x2b2d42, 0, 1.32, 0.12, 0.6, 0.06, 0.56);
    b.box(0x2b2d42, 0, 1.44, 0.1, 0.4, 0.2, 0.38);
    b.box(0xf25c54, 0, 1.37, 0.1, 0.42, 0.06, 0.4);
    for (const s of [-1, 1]) b.box(0x9ad877, s * 0.28, 0.1, 0.1, 0.22, 0.2, 0.3);
    // A double bass.
    b.box(0xb5651d, 0.56, 0.42, 0.2, 0.4, 0.62, 0.2);
    b.box(0xb5651d, 0.56, 0.8, 0.2, 0.3, 0.2, 0.18);
    b.box(0x4a2c17, 0.56, 1.2, 0.22, 0.07, 0.8, 0.08);
    b.box(0x4a2c17, 0.56, 1.64, 0.22, 0.14, 0.12, 0.12);
  },
  parrot(b) {
    blob(b, [0xd93a3a, 0xe5484d, 0xf0605c], 0, 0.56, 0, 0.56, 0.86, 0.52, 7);
    b.box(0xffd23c, 0, 0.46, 0.22, 0.3, 0.36, 0.1);
    blob(b, 0xe5484d, 0, 1.12, 0.04, 0.5, 0.46, 0.48, 6);
    b.box(0xfffaf2, 0, 1.14, 0.26, 0.4, 0.2, 0.04);
    eyes(b, 1.16, 0.29);
    b.box(0x35302c, 0, 1.02, 0.34, 0.16, 0.16, 0.16);
    [0x2a7fb8, 0xffd23c, 0x2fbf71].forEach((c, i) => b.box(c, (i - 1) * 0.1, 1.42 - Math.abs(i - 1) * 0.06, -0.02, 0.08, 0.24, 0.08));
    for (const s of [-1, 1]) {
      b.box(0x2a7fb8, s * 0.34, 0.62, 0, 0.14, 0.46, 0.34);
      b.box(0x2fbf71, s * 0.36, 0.4, 0, 0.12, 0.16, 0.3);
      b.box(0xf2a900, s * 0.12, 0.08, 0.06, 0.12, 0.16, 0.2);
      // Two congas.
      b.box(0xb5651d, s * 0.2, 0.3, 0.56, 0.32, 0.5, 0.32);
      b.box(0xfff3d9, s * 0.2, 0.57, 0.56, 0.34, 0.06, 0.34);
      b.box(0xffc93c, s * 0.2, 0.46, 0.56, 0.35, 0.05, 0.35);
    }
    b.box(0x2a7fb8, 0, 0.26, -0.34, 0.2, 0.12, 0.46);
  },
  firefly(b, lamp) {
    blob(b, [0x4a3a6b, 0x5a4780], 0, 0.72, 0, 0.5, 0.56, 0.46, 6);
    blob(lamp, [0xfff3a0, 0xffe04a], 0, 0.44, -0.12, 0.46, 0.5, 0.44, 5);
    blob(b, 0x6a5596, 0, 1.12, 0.06, 0.48, 0.42, 0.44, 6);
    eyes(b, 1.14, 0.29);
    b.box(0xff8fa3, 0, 1.03, 0.29, 0.12, 0.04, 0.03);
    for (const s of [-1, 1]) {
      b.box(0xd5ecff, s * 0.36, 0.92, -0.14, 0.4, 0.5, 0.05);
      b.box(0x4a3a6b, s * 0.12, 1.4, 0.06, 0.04, 0.22, 0.04);
      lamp.box(0xffe04a, s * 0.12, 1.53, 0.06, 0.1, 0.1, 0.1);
      b.box(0x4a3a6b, s * 0.12, 0.1, 0, 0.08, 0.24, 0.08);
    }
    // A keyboard on a stand.
    b.box(0x2b2d42, 0, 0.5, 0.52, 1, 0.1, 0.3);
    b.box(0xffffff, 0, 0.56, 0.54, 0.92, 0.03, 0.2);
    for (let i = 0; i < 6; i++) b.box(0x2b2d42, -0.38 + i * 0.15, 0.585, 0.49, 0.06, 0.03, 0.1);
    for (const s of [-1, 1]) b.box(0x8b98a5, s * 0.36, 0.24, 0.52, 0.06, 0.48, 0.06);
  },
  octopus(b) {
    blob(b, [0x8f6be0, 0xa481ee, 0xb99bff], 0, 0.86, 0, 0.86, 0.96, 0.8, 8);
    eyes(b, 0.86, 0.39, 0.16, 0.14);
    b.box(0x5a3f9e, 0, 0.68, 0.39, 0.16, 0.05, 0.04);
    for (const s of [-1, 1]) b.box(0xff8fd0, s * 0.3, 0.72, 0.34, 0.1, 0.06, 0.04);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.4;
      b.box(0x8f6be0, Math.cos(a) * 0.34, 0.26, Math.sin(a) * 0.32, 0.18, 0.42, 0.18);
      b.box(0xb99bff, Math.cos(a) * 0.5, 0.08, Math.sin(a) * 0.48, 0.22, 0.14, 0.22);
    }
    b.box(0xfff3d9, 0, 1.36, 0, 0.8, 0.06, 0.74);
    b.box(0xfff3d9, 0, 1.46, 0, 0.46, 0.18, 0.42);
    b.box(0xe5484d, 0, 1.41, 0, 0.48, 0.06, 0.44);
    // Maracas, a scraper and a drum: plenty of arms.
    for (const s of [-1, 1]) {
      b.box(0x9b6b43, s * 0.56, 0.82, 0.22, 0.06, 0.3, 0.06);
      blob(b, s < 0 ? 0xff8a3c : 0x2fbf71, s * 0.56, 1.06, 0.22, 0.24, 0.28, 0.24, 4);
    }
    b.box(0xc7d3de, 0.1, 0.36, 0.5, 0.5, 0.16, 0.16);
    for (let i = 0; i < 5; i++) b.box(0x8b98a5, -0.08 + i * 0.09, 0.45, 0.5, 0.03, 0.03, 0.16);
  },
  pelican(b) {
    blob(b, [0xeaf2f7, 0xffffff], 0, 0.6, -0.06, 0.72, 0.74, 0.76, 7);
    b.box(0xffffff, 0, 1, 0.12, 0.24, 0.42, 0.24);
    blob(b, 0xffffff, 0, 1.3, 0.14, 0.46, 0.4, 0.44, 6);
    eyes(b, 1.34, 0.35);
    b.box(0xffb52b, 0, 1.2, 0.52, 0.2, 0.08, 0.5);
    b.box(0xff8a3c, 0, 1.1, 0.48, 0.18, 0.16, 0.38);
    for (const s of [-1, 1]) {
      b.box(0xd5e2ea, s * 0.38, 0.64, -0.08, 0.12, 0.44, 0.5);
      b.box(0xff8a3c, s * 0.14, 0.1, 0.02, 0.1, 0.2, 0.1);
      b.box(0xff8a3c, s * 0.14, 0.03, 0.12, 0.2, 0.06, 0.26);
    }
    b.box(0x2b2d42, 0, 1.52, 0.12, 0.6, 0.05, 0.56);
    b.box(0x2b2d42, 0, 1.61, 0.1, 0.4, 0.16, 0.38);
    for (let i = 0; i < 4; i++) b.box(i % 2 ? 0xffffff : 0x2b2d42, -0.15 + i * 0.1, 0.82, 0.3, 0.1, 0.1, 0.06);
    // A guitar.
    b.box(0xf25c54, -0.06, 0.5, 0.42, 0.46, 0.34, 0.12);
    b.box(0x2b2230, -0.06, 0.5, 0.485, 0.14, 0.14, 0.02);
    b.box(0x9b6b43, 0.42, 0.6, 0.42, 0.6, 0.08, 0.08);
  },
};
const rhythmOf = id => rhythms.find(r => r.song === id);

export function settleBuskers(place, sculpt) {
  const calm = reducedMotion();
  for (const [i, who] of buskers.entries()) {
    const at = place.worldPos(who.x, who.z),
      outer = sculpt.group(place.group, at.x, 0, at.z),
      body = sculpt.group(outer),
      b = sculpt.batch(body),
      lamp = who.id === 'firefly' ? sculpt.batch(body, true) : null;
    art[who.id](b, lamp);
    b.finish();
    lamp?.finish();
    outer.rotation.y = Math.PI / 4;
    place.cellAt(who.x, who.z).walk = false;
    place.addGroundShadow(who.x, who.z, { radius: 0.6 });
    place.landmarks.set(who.x + ',' + who.z, { x: who.x, z: who.z, kind: 'busker', id: who.id });
    place.registerPickable(outer, { x: who.x, z: who.z }, { anchorY: 0.8, magnet: 30 });
    let sprite;
    const draw = () => {
      if (sprite) {
        place.group.remove(sprite);
        sprite.material.map?.dispose();
        sprite.material.dispose();
      }
      const r = rhythmOf(who.id);
      sprite = makeTextSprite(`${r.icon} ${say(...r.name)}`, { scale: 0.78, bg: '#fff7de', fontSize: 42, named: true });
      sprite.position.set(at.x, 2.2, at.z);
      place.group.add(sprite);
    };
    draw();
    place.dockLabels.push(draw);
    if (calm) continue;
    let t = i;
    place.addEntity({
      // On the real beat when the band plays this song, and otherwise softly by itself.
      update(dt) {
        const clock = audio.desk?.clock(),
          mine = clock?.bar.song.id === who.id;
        t = mine ? clock.x / 2 : t + dt / 550;
        const k = Math.PI * t;
        body.position.y = Math.abs(Math.sin(k)) * (mine ? 0.15 : 0.05);
        body.rotation.z = Math.sin(k) * (mine ? 0.1 : 0.04);
      },
    });
  }
}

// What an animal tells when you visit it.
export const tell = id => {
  const r = rhythmOf(id);
  return { face: buskers.find(b => b.id === id).face, html: `<b>${r.icon} ${say(...r.name)} · ${say(...r.from)}</b><br>${say(...r.listen)}` };
};
export const greet = id => ({ icon: buskers.find(b => b.id === id).face, label: say('Wat speel je?', 'What are you playing?') });
