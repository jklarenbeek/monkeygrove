// The story of the title. The Crab King flies ahead of the parrot in a tub with a propeller, and
// a sack full of numbers. Where he passes, the colours go. The numbers fall out of the sack one by
// one. Whoever taps them gets them back, and with every number some colour. With all ten the
// island is whole again. Only a play before the game: nothing of it is saved, and Play never waits.
import * as THREE from 'three';
import { buildVoxelMesh } from './voxel.js';
import { makeCharacter } from './entities.js';
import { CHARS } from './models.js';
import { audio } from './audio.js';
import { settings } from './state.js';
import { drain } from './drain.js';

const LAST = 10; // the numbers of the first lessons
const FONT = [
  ['###', '#.#', '#.#', '#.#', '###'], ['.#.', '##.', '.#.', '.#.', '###'], ['###', '..#', '###', '#..', '###'],
  ['###', '..#', '###', '..#', '###'], ['#.#', '#.#', '###', '..#', '..#'], ['###', '#..', '###', '..#', '###'],
  ['###', '#..', '###', '#.#', '###'], ['###', '..#', '..#', '.#.', '.#.'], ['###', '#.#', '###', '#.#', '###'],
  ['###', '#.#', '###', '..#', '###'],
];
const inks = { Y: '#ffd23f', O: '#e8902a' };
export function figure(n) {
  const rows = [0, 1, 2, 3, 4].map(r => [...String(n)].map(d => FONT[d][r]).join('.'));
  // Two blocks deep, a darker one behind, from the lowest row up.
  return { palette: inks, layers: rows.reverse().map(r => [r.replaceAll('#', 'O'), r.replaceAll('#', 'Y')]) };
}

const wood = { W: '#b4773f', w: '#8f5a2c', B: '#f2b53a' };
const ring = (a, b = a) => ['..' + a.repeat(5) + '..', '.' + b.repeat(7) + '.', ...Array(5).fill(a.repeat(9)), '.' + b.repeat(7) + '.', '..' + a.repeat(5) + '..'];
const tub = { palette: wood, layers: [ring('w'), ring('W', 'w'), ring('B')] };
const pole = { palette: { w: '#8f5a2c' }, layers: Array(10).fill(['w']) };
const rotor = { palette: { R: '#ff6b5e', W: '#fff4e6', B: '#f2b53a' }, layers: [
  ['.....RRR.....', '.....WWW.....', '.....RRR.....', '......W......', '......W......', 'RWR...B...RWR', 'RWRWWBBBWWRWR', 'RWR...B...RWR', '......W......', '......W......', '.....RRR.....', '.....WWW.....', '.....RRR.....'],
] };
const cloth = { S: '#d8b98a', s: '#b9966a', r: '#c4453c' };
const sack = { palette: cloth, layers: [
  ['..sss..', '.sssss.', 'sssssss', 'sssssss', 'sssssss', '.sssss.', '..sss..'],
  ...Array(4).fill(['.SSSSS.', 'SSSSSSS', 'SSSSSSS', 'SSSSSSS', 'SSSSSSS', 'SSSSSSS', '.SSSSS.']),
  ['.......', '..SSS..', '.SSSSS.', '.SSSSS.', '.SSSSS.', '..SSS..', '.......'],
  ['.......', '.......', '..rrr..', '..rrr..', '..rrr..', '.......', '.......'],
  ['.......', '..S.S..', '.S...S.', '.......', '.S...S.', '..S.S..', '.......'],
] };

const LOW = 3.4; // he flies over the roofs of the stalls, never through the ground
const soft = x => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const AHEAD = 9, FLOAT = 7, REST = 2300; // how far he flies ahead, how many seconds a number floats, and the pause between two
// He and the numbers keep their colours, and are easy to find by night too.
const bright = emissive => Object.assign(new THREE.MeshLambertMaterial({ vertexColors: true, emissive }), { defines: { KEEPS_COLOUR: '' } });
const gold = bright(0x4a3000), royal = bright(0x1c1208);

export class Chase {
  constructor(game, flight) {
    Object.assign(this, { game, flight, time: 0, wait: 3600, loose: [], back: new Set(), over: 0, grey: 0 });
    const { group } = flight.place;
    const thing = (model, key, size, x, y, z, parent) => {
      const mesh = buildVoxelMesh(model, { cacheKey: 'chase:' + key });
      mesh.scale.setScalar(size); mesh.position.set(x, y, z); parent.add(mesh);
      return mesh;
    };
    const king = this.king = new THREE.Group();
    king.userData.alive = true;
    thing(tub, 'tub', .15, 0, 0, 0, king);
    this.crab = makeCharacter(CHARS.crabKing, 1.3, null, 'char:crabKing');
    this.crab.position.set(-.1, .3, .1);
    king.add(this.crab);
    this.sack = thing(sack, 'sack', .125, .5, .4, -.5, king);
    thing(pole, 'pole', .15, -.15, .4, -.55, king);
    this.rotor = thing(rotor, 'rotor', .15, -.15, 1.9, -.55, king);
    king.traverse(o => { if (o.isMesh) o.material = royal; });
    king.visible = false;
    group.add(king);
    this.at = new THREE.Vector3(); this.way = new THREE.Vector3(); this.spot = new THREE.Vector3();
  }

  // The buttons belong to the page, and a change of language draws that page anew.
  page() {
    if (this.layer?.isConnected) return this.layer;
    const shell = document.querySelector('.attract-shell');
    if (!shell) return null;
    this.play = shell.querySelector('.attract-bottom');
    this.names = [...shell.querySelectorAll('.attract-logo, .attract-tagline')];
    this.layer = document.createElement('div');
    this.layer.className = 'chase';
    this.layer.setAttribute('aria-hidden', 'true');
    this.layer.addEventListener('mousedown', e => e.preventDefault()); // Play keeps the keyboard
    this.look = -1;
    this.row = document.createElement('div');
    this.row.className = 'chase-row';
    this.row.setAttribute('aria-hidden', 'true');
    this.row.innerHTML = Array.from({ length: LAST }, (_, i) => `<i${this.back.has(i + 1) ? ' class="back"' : ''}>${i + 1}</i>`).join('');
    shell.prepend(this.layer);
    shell.querySelector('.attract-top').append(this.row);
    for (const it of this.loose) this.button(it);
    return this.layer;
  }

  button(it) {
    const b = it.button = document.createElement('button');
    b.type = 'button'; b.tabIndex = -1; b.hidden = true;
    b.setAttribute('aria-label', String(it.n));
    b.addEventListener('click', (e) => { e.stopPropagation(); this.take(it); });
    this.layer.append(b);
  }

  // The lowest number that is neither back nor in the air.
  drop() {
    for (let n = 1; n <= LAST; n++) {
      if (this.back.has(n) || this.loose.some(it => it.n === n)) continue;
      const mesh = buildVoxelMesh(figure(n), { cacheKey: 'chase:n' + n });
      mesh.material = gold;
      mesh.userData.alive = true;
      this.flight.place.group.add(mesh);
      const it = { n, mesh, age: 0, lane: [-.55, .5, -.1, .68, -.68, .2][(n + this.loose.length) % 6], fall: 0 };
      this.loose.push(it);
      this.button(it);
      this.jolt = 1;
      return;
    }
  }

  take(it) {
    if (it.taken || !this.loose.includes(it)) return;
    it.taken = true;
    this.back.add(it.n);
    audio.init(); audio.setSfx(settings().sfx);
    audio.comboTone(this.back.size);
    this.game.particles?.emit(it.mesh.position, 26, { speed: 2.4, up: 2.4, life: 800, spread: .4 });
    this.row?.children[it.n - 1]?.classList.add('back');
    this.leave(it);
    if (this.back.size === LAST) { this.over = 1; this.row?.classList.add('won'); audio.sfx('chest'); }
  }

  leave(it) {
    it.button?.remove(); it.mesh.removeFromParent();
    this.loose.splice(this.loose.indexOf(it), 1);
  }

  update(dt) {
    const { flight, king, at, way, spot } = this, { world } = this.game;
    if (this.game.mode !== 'title' || world.flight !== flight) return this.end();
    const s = Math.min(dt, 60) / 1000;
    if (!this.page()) { // the settings or another page is open: the island behind it is as always
      king.visible = false;
      for (const it of this.loose) it.mesh.visible = false;
      drain.value.w = this.grey *= Math.exp(-s * 3);
      return;
    }
    this.time += s;
    const t = this.time, lane = Math.sin(t * .83) * .42;
    at.copy(flight.bird.position);
    flight.along(flight.u, .02, way);

    // Where the page leaves the sky free: below the name and above Play. He and the numbers stay
    // in there, on every screen and for both views of the flight.
    if (!(this.look = (this.look + 1) % 30 || 0)) {
      const h = this.layer.clientHeight; // on a phone held sideways the row of numbers is beside the name, see style.css
      this.sky = { w: this.layer.clientWidth, h, low: this.play.offsetTop - 8,
        top: Math.max(...this.names.map(e => e.offsetTop + e.offsetHeight)) + (h < 430 ? 4 : 48) };
    }
    const { w, h, top, low } = this.sky, small = Math.min(1, (low - top) / h / .42), free = (part) => 1 - 2 * (top + (low - top) * part) / h;
    const { camera } = world;
    camera.updateMatrixWorld(); // the flight has just moved it
    const near = camera.position.distanceTo(at);
    const put = (thing, x, y, far) => thing.position.copy(spot.set(x, y, .5).unproject(camera).sub(camera.position).normalize()).multiplyScalar(far + near).add(camera.position);

    // He overtakes the bird from behind, looks round and laughs. Without numbers he takes off.
    const come = soft((t - 1.1) / 2.3);
    if (this.over) this.over += s;
    const off = soft((this.over - 1.6) / 3);
    const room = low - top > 90; // with the largest letters on a small phone there is no sky left
    if (this.row.hidden === room) this.row.hidden = !room;
    king.visible = room && come > 0 && off < 1;
    if (king.visible) {
      put(king, king.userData.x = lane * come - (1 - come) * 1.5, free(.47 + Math.sin(t * 1.3) * .05) + (1 - come) * .7 + off * 1.5, 2.5 + (AHEAD - 2.5) * come + off * 22);
      // Where the picture looks steeply down, he comes nearer along the same line and is as much smaller.
      const deep = camera.position.y - king.position.y, high = camera.position.y - LOW, size = deep > high ? Math.max(.25, high / deep) : 1;
      king.position.lerpVectors(camera.position, spot.copy(king.position), size);
      king.scale.setScalar(1.3 * size * small);
      king.position.y -= .9 * size * small; // the place is that of his face
      this.jolt = Math.max(0, (this.jolt || 0) - s * 2.5);
      king.rotation.set(0, Math.atan2(-way.x, -way.z) + (this.over ? this.over * 5 : 0), Math.cos(t * .83) * .16 + Math.sin(this.jolt * 14) * .16 * this.jolt);
      this.rotor.rotation.y = t * 17;
      const laugh = Math.abs(Math.sin(t * 7)) * (Math.sin(t * .9) > .1 ? 1 : 0);
      this.crab.position.y = .3 + laugh * .12;
      this.crab.rotation.z = Math.sin(t * 7) * .05 * laugh;
      const left = 1 - this.back.size / LAST;
      this.sack.visible = left > 0;
      this.sack.scale.setScalar(.125 * (.55 + .45 * left));
    }

    // The colours go with him, and come back with the numbers.
    const wish = !room || this.over || come < .6 ? 0 : .92;
    this.grey += (wish - this.grey) * (1 - Math.exp(-s * 1.6));
    Object.assign(drain.value, { x: king.position.x, y: king.position.z, z: 10.5 - this.back.size * .7, w: this.grey });

    this.wait -= dt;
    if (this.wait < 0 && room && !this.over && this.loose.length < 3) { this.wait = REST; this.drop(); }
    for (const it of [...this.loose]) {
      it.age += s; it.mesh.visible = true;
      const out = soft(it.age / .9), on = it.age / FLOAT, { mesh, button } = it;
      if (on > 1) it.fall += s;
      const x = king.userData.x * (1 - out) + it.lane * out, y = free(.42 + .43 * on) + Math.sin(Math.PI * out) * .12;
      put(mesh, x + Math.sin(it.age * 1.3) * .05, y - it.fall * it.fall * 2.4, AHEAD - .8 - 3.2 * on);
      const px = (spot.copy(mesh.position).project(camera).x + 1) / 2 * w, py = (1 - spot.y) / 2 * h;
      mesh.position.y -= .42 * out; // its middle, not its feet
      mesh.scale.setScalar(.17 * out);
      mesh.rotation.set(0, Math.atan2(-way.x, -way.z) + Math.sin(it.age * 1.9) * .22, Math.sin(it.age * 2.7) * .1);
      if (it.fall > .9) { this.leave(it); continue; }
      const here = it.age > .3 && py > top && py < low;
      if (button.hidden === here) button.hidden = !here;
      if (here) button.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`;
    }
  }

  // Play, or another page: nobody else ever finds the land grey.
  end() {
    drain.value.w = 0;
    this.layer?.remove(); this.row?.remove();
    this.layer = null;
  }
}
