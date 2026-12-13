import * as T from 'three';
import { makeGlowSprite } from '../glow.js';
import { sculptor, duck } from './art.js';
import { leaves } from './coast.js';
import { lanternFrame } from './lantern-frame.js';

// Low evening sun, the first stars, then lights reflected in the bay.
// The camera looks almost straight through the rows so all counts line up.
function bay(art, scene) {
  const sky = art.gradient(scene,
    [0x062b3e, 0x104561, 0x387c93, 0xe39661, 0xffb378, 0xffdb94],
    [60, 6.6, 2.85, .56, -.97, -2.9], true);
  sky.position.z = -36;
  const sea = art.gradient(scene, [0xffab7b, 0x7bb8bc, 0x4288ac, 0x126580, 0x13435e, 0x0b2d42],
    [31, 21, 12, 0, -9, -60]);
  sea.position.y = -.52;
  const night = art.batch(scene, true);
  for (let i = 0; i < 194; i++) {
    const x = (i * 13.785 % 48) - 24, y = 2.8 + (i * 9.813 % 17);
    const size = i % 4 === 1 ? .071 : .035;
    night.box(0xffdfce, x, y, -34, size, size, .04);
    if (i % 7 === 0) {
      night.box(0xfffacb, x, y, -34, .058, .29, .06);
      night.box(0xfffacb, x, y, -34, .21, .061, .07);
    }
  }
  const moon = art.batch(scene, true);
  for (const [w, h] of [[.72, 1.65], [1.32, 1.3], [1.61, .75]]) {
    moon.box(0xffefb5, 0, 0, 0, w, h, .09);
  }
  for (let i = -8; i <= 8; i++) {
    const x = 4.1 * i + .54, y = 1.44 + Math.sin(i * 5 + 2.6);
    night.box(0xf09a67, x, y, -29, 2.67, .18, .19);
    night.box(0xffba87, x + .24, y + .17, -29, 1.45, .2, .22);
    night.box(0xffcf9a, x + .39, y + .34, -29, .67, .25, .26);
    for (let k = 0; k < 4; k++) {
      night.box(i % 2 ? 0x457d83 : 0x295a6a, 3.2 * i, -1.32 + k * .24 + Math.sin(i) * .32,
        -25 + i % 2, 4.82 - k * 1.15, .41, .47);
    }
  }
  night.finish();
  const waves = art.batch(scene, true);
  for (let i = 1; i < 207; i++) {
    const x = ((i * 3.7419) % 29) - 14.5, z = (i * 13.157 % 51) - 22;
    const colour = z < 0 && Math.abs(x - 2.86) < 1 ? 0xffc882 : z < -8 ? 0xaac7e3 : 0x538da8;
    waves.box(colour, x, -.5, z, .24 + .59 * Math.abs(Math.sin(i)), .017, .26);
  }
  return { waves: waves.finish(), moon: moon.finish() };
}

function jetty(art, scene) {
  const coast = art.batch(scene);
  for (const s of [-1, 1]) {
    const x = s * 7.2;
    coast.box(0xb35e64, x, -.42, -11, 5.67, .31, 3.3);
    coast.box(0xf7ba76, x, -.24, -11, 5.46, .22, 3.19);
    coast.box(0x348776, x, -.08, -11, 4.84, .25, 2.37);
    art.prop(scene, 'palm', x + .59, 0, -11, 4.87, s * .47);
    art.prop(scene, 'palmSmall', x + 1.94 * s, 0, -11, 3.12, -.46);
    art.prop(scene, 'bush', x - s * 1.53, 0, -10.3, .97, .44);
    art.prop(scene, 'bush', x - s * .41, 0, -10.22, 1.25, .33);
    art.prop(scene, 'flowerPink', x - s * 1.97, 0, -10.15, .55);
  }
  const tower = art.group(scene);
  art.prop(tower, 'lighthouse', 5.7, 0, -11.2, 3.41, -.27);
  const gleam = makeGlowSprite(0xffc457, 1.46, .59);
  gleam.position.set(5.7, 2.7, -10);
  tower.add(gleam);
  coast.box(0x662f4a, 0, -.38, 1.16, 10.1, .49, 5.61);
  for (let i = -8; i <= 8; i++) {
    coast.box(i % 2 ? 0xcd7453 : 0xe48b5d, i * .603, -.071, 1.16, .584, .142, 5.72);
    coast.box(0x713544, i * .603, .004, 3.53, .05, .02, .087);
  }
  coast.finish();
  return { tower, gleam };
}

function sparkle(art, scene) {
  const sparks = art.batch(scene, true);
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) {
    const x = s * (3.4 + (i % 4) * .42), y = .37 + i * .54;
    sparks.box(0xfff9ab, x, y, 1, .074, .315, .055);
    sparks.box(0xfff9ab, x, y, 1, .255, .078, .059);
  }
  return sparks.finish();
}

export class Twilight {
  constructor() {
    const scene = this.scene = new T.Scene();
    const art = this.art = sculptor();
    this.camera = new T.OrthographicCamera(-5, 5, 5, -5, .1, 180);
    const sunset = new T.DirectionalLight(0xffdbb0, 2.52);
    sunset.position.set(-5, 8, 6);
    scene.add(sunset, new T.HemisphereLight(0xe6f8ff, 0xffdac9, 1.56));
    this.fixedLight = 'dusk';
    this.time = 0;
    this.bay = bay(art, scene);
    this.jetty = jetty(art, scene);
    this.frame = lanternFrame();
    scene.add(this.frame.mesh);
    this.halos = Array.from({ length: 24 }, () => {
      const glow = makeGlowSprite(0xffffff, 1.16, .25);
      scene.add(glow);
      return glow;
    });
    this.stars = sparkle(art, scene);
    this.dot = duck(art, scene, -3.64, 0, true);
    this.dot.actor.position.z = 3.31;
    this.edges = [-1, 1].map((s) => leaves(art, scene, s));
  }

  resize(w, h, rect) {
    const scale = Math.max(1, Math.min(rect.width / 10.12, rect.height / 8.03, 113));
    const x = rect.left + rect.width * .5, y = rect.top + rect.height * .5 + 3.07 * scale;
    const c = this.camera;
    Object.assign(c, { left: -x / scale, right: (w - x) / scale, top: y / scale, bottom: (y - h) / scale });
    c.position.set(0, 9.8, 72);
    c.lookAt(0, 0, 0);
    c.updateProjectionMatrix();
    // Keep the sky clear behind Mimi and the buttons. Move the distant
    // lighthouse off the edge instead of showing half a lamp on a phone.
    this.jetty.tower.visible = c.right > 6.54;
    const moon = this.bay.moon;
    const wide = c.right > 7 && (c.right - .95) * scale > 324;
    moon.visible = wide || rect.height / scale > 10.1;
    moon.position.set(wide ? Math.min(c.right - 1.17, 8.53) : 2.86,
      wide ? 2.15 : (y - rect.top) / scale - 5.52, -32);
    moon.scale.setScalar(wide ? .95 : .79);
    this.edges.forEach((m, i) => m.position.set(i ? c.left : c.right, Math.max(-1, c.bottom + 2.4), 7));
  }

  sync({ board, paint, lit }, turning) {
    this.pattern = { board, paint, lit };
    this.turn = turning ? 1 : 0;
    this.hang();
    if (lit && !this.lit) this.wonAt = this.time;
    this.lit = this.stars.visible = lit;
  }

  hang() {
    const { board, paint, lit } = this.pattern;
    const ease = this.turn * this.turn * (3 - 2 * this.turn);
    const angle = (board.rows > board.each ? 1 : -1) * Math.PI / 2 * ease;
    let count = 0;
    // Vacate the lower-left lantern on a very full board.
    const crowded = board.rows >= 3 && board.each >= 5;
    this.dot.actor.position.x = crowded ? -4.43 : -3.64;
    this.dot.actor.scale.setScalar(crowded ? .37 : .51);
    this.frame.hang(board, paint, lit, (x, y, colour) => {
      const sp = this.halos[count++];
      sp.position.set(x, y, .185);
      sp.material.color.set(colour);
      sp.material.opacity = lit ? .59 : .27;
    }, angle);
    this.halos.forEach((sp, i) => { sp.visible = i < count; });
  }

  draw(renderer, dt, calm) {
    const time = this.time += calm ? 0 : dt;
    if (this.turn > 0) {
      this.turn = Math.max(0, this.turn - dt / .36);
      this.hang();
    }
    const elapsed = time - this.wonAt;
    this.stars.position.y = .16 * Math.sin(time * 2.8);
    this.bay.waves.position.x = .18 * Math.sin(time);
    const dot = this.dot;
    const jump = this.lit && !calm && elapsed < 1.08 ? Math.abs(Math.sin(elapsed * 5.82)) : 0;
    dot.actor.position.y = jump * .26;
    dot.head.rotation.y = .28 + .15 * Math.sin(time * 1.43);
    dot.head.rotation.z = .07 * Math.cos(time * 2);
    dot.eyes.visible = !this.lit;
    dot.smile.visible = this.lit;
    dot.eyes.scale.y = !calm && time % 4.26 > 4.13 ? .12 : 1;
    dot.wings.forEach((wing, i) => {
      wing.rotation.z = (i ? 1 : -1) * (this.lit ? 1.45 + jump * .58 : .22);
    });
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.art.dispose();
    for (const glow of [this.jetty.gleam, ...this.halos]) glow.material.dispose();
    const { mesh } = this.frame;
    mesh.dispose();
    mesh.geometry.dispose();
    mesh.material.dispose();
  }
}
