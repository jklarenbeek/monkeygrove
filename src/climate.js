import * as T from 'three';
import { islandTime, phases, routine, islandDay, forecast, afterRain, sunCourse, sunWay } from './seasons.js';
import { audio } from './audio.js';
import { reducedMotion } from './a11y.js';
import { GFX, GFX_TUNING } from './gfx.js';
import { renderSettings } from './state.js';
import { warmth } from './voxel.js';
import { mist } from './mist.js';

// Sky, horizon, direct light, sky fill, water tint, sea, deep sea, intensity, stars.
const lights = [
  [0x59bed1, 0xffd5a5, 0xffdaa4, 0xfff0dc, 0xffedc9, 0x54b8bf, 0x246079, .96, 0],
  [0x80d4f7, 0xffefc6, 0xfff2d8, 0xeaf6ff, 0xffffff, 0x54c5c6, 0x196399, 1, 0],
  [0xefa85c, 0xffbd73, 0xffb16f, 0xffe6cc, 0xffdfae, 0x38848a, 0x16465b, .96, 0],
  [0x093441, 0x28627a, 0x8bc4dc, 0x93c6dc, 0x76bfdb, 0x124f64, 0x071f30, .75, 1],
];
// How brightly lamps and windows burn at dawn, by day, at dusk and at night.
const lamps = [.35, 0, .7, 1];
// The path of light on the sea: how bright, and how far it leans to the left or the right.
const glints = [[.55, -.16], [0, 0], [.8, .16], [.5, -.08]];
// How low the sun stands. Orange light makes green land golden but white snow brown, so in
// winter a low sun turns rosy, with lilac in the shade.
const lows = [1, 0, 1, 0];
const rosy = new T.Color(0xffa69c), lilac = new T.Color(0xc3c4ff);
const mirror = new T.Color().setRGB(2.4, .56, .98), cream = new T.Color(0xfff0ea);
// Leaf colour, light and dark turf, airborne detail.
const tints = {
  spring: [0xff91b5, 0xacf07d, 0x80cf68, 0xffb3d3],
  summer: [0x60be43, 0x91d860, 0x6bbd54, 0xffea65],
  autumn: [0xff8628, 0xe8b558, 0xd89044, 0xff9b3b],
  winter: [0xf2fbff, 0xf5fbff, 0xbcdff6, 0xffffff],
};

// The ground keeps some green under the autumn leaves.
const painted = { autumn: [0xb4c45c, 0x93ae50] };

// Overcast scenes lose some direct light but retain readable foregrounds.
const skies = {
  rain: [0x426e85, 0x92b5c5, .61], snow: [0xa2c6d6, 0xe9f7ff, .67],
  wind: [0x4ea7be, 0xe1eccc, .25], fog: [0xacc3ca, 0xd7e3e3, .83],
  storm: [0x244a5c, 0x628797, .84],
};

const moonlit = new T.Color(0x24697f);
export function palette({ season, phase, blend, weather = 'clear', washed = false }) {
  const i = phases.indexOf(phase);
  // Blend night → dawn → day, then day → dusk → night. Both halves
  // meet at the preview colour. Day and night stay on their own palette.
  const a = lights[blend < .5 ? (i + 3) % 4 : i];
  const b = lights[blend < .5 ? i : (i + 1) % 4];
  const t = T.MathUtils.smoothstep(blend * 2 - (blend < .5 ? 0 : 1), 0, 1);
  const [sky, rim, sun, fill, water, sea, deep, power, stars] = b.map((val, k) =>
    k < 7 ? new T.Color(a[k]).lerp(new T.Color(val), t) : T.MathUtils.lerp(a[k], val, t));
  const late = T.MathUtils.lerp(lamps[blend < .5 ? (i + 3) % 4 : i], lamps[blend < .5 ? i : (i + 1) % 4], t);
  const [leaf, grass, shade, particle] = tints[season];
  const [high, pale, overcast = 0] = skies[weather] || [];
  const [g, h] = [glints[blend < .5 ? (i + 3) % 4 : i], glints[blend < .5 ? i : (i + 1) % 4]];
  const glint = sun.clone().lerp(new T.Color(0xffffff), .4 * stars).multiplyScalar(T.MathUtils.lerp(g[0], h[0], t) * (1 - overcast));
  const low = T.MathUtils.lerp(lows[blend < .5 ? (i + 3) % 4 : i], lows[blend < .5 ? i : (i + 1) % 4], t) * (1 - overcast * .5);
  const lean = T.MathUtils.lerp(g[1], h[1], t);
  if (overcast) {
    const light = 1 - .8 * stars;
    // By night clouds and mist are blue in the light of the moon, not grey.
    const grey = new T.Color(pale).multiplyScalar(light).lerp(moonlit, .7 * stars);
    sky.lerp(new T.Color(high).multiplyScalar(light).lerp(moonlit, .45 * stars), overcast);
    rim.lerp(grey, overcast);
    sun.lerp(grey, overcast * .64);
    water.lerp(grey, overcast * .57);
    sea.lerp(grey, overcast * .72);
    deep.lerp(grey, overcast * .4);
  }
  // Clouds hide the stars, yet the night below them stays a night. A grey day has the lamps lit too.
  const night = stars * (1 - overcast * .35), lamp = Math.max(late, overcast > .5 ? .45 : 0);
  // A rainbow needs a sun that is not too low.
  const rainbow = !washed || overcast > .5 ? 0 : { day: 1, dusk: Math.max(0, 1 - blend * 4), dawn: Math.max(0, blend * 4 - 3) }[phase] || 0;
  return { season, phase, night, lamp, rainbow, low, glint, lean, sky, rim, sun, fill, water, sea, deep, power: power * (1 - overcast * .37),
    stars: stars * (1 - overcast), aurora: season === 'winter' ? stars * (1 - overcast) : 0, leaf, grass, shade, particle, weather };
}

// Snow lies on whatever looks up, from a third of the height of a house upwards.
const white = new T.Color(0xf6fbff);
export function snowed(source) {
  const geo = source.clone(), { position, normal, color } = geo.attributes, tint = new T.Color();
  source.computeBoundingBox();
  const { min, max } = source.boundingBox, high = max.y - min.y, from = min.y + high * .3;
  // Four corners make one side of a block. On a low step of a roof the snow hangs over the edge,
  // but a wall of small blocks stays a wall: only right below snow that lies there.
  // A place as one number, a hundred steps in a tile: many times quicker than as text.
  const step = v => Math.round(v * 100) + 32768, spot = i => (step(position.getX(i)) * 65536 + step(position.getY(i))) * 65536 + step(position.getZ(i)), lies = new Set();
  for (let i = 0; i < color.count; i++) if (normal.getY(i) > .7) lies.add(spot(i));
  for (let i = 0; i < color.count; i += 4) {
    const ys = [0, 1, 2, 3].map(k => position.getY(i + k)), top = Math.max(...ys), tall = top - Math.min(...ys);
    const up = normal.getY(i) > .7;
    if (top < from || normal.getY(i) < -.7 || (!up && (tall > high * .09 || ![0, 1, 2, 3].every(k => ys[k] < top || lies.has(spot(i + k)))))) continue;
    for (let k = 0; k < 4; k++) {
      const much = up ? .88 : ys[k] === top ? .8 : .25;
      tint.fromBufferAttribute(color, i + k).lerp(white, much);
      color.setXYZ(i + k, tint.r, tint.g, tint.b);
    }
  }
  geo._cached = source._cached; // the shape of one house leaves with its scene
  return geo;
}

// On Low it falls after the arrival, on one roof at a time (`flurry`).
const bareRoofs = [];
function snowOn(mesh, season, late = false) {
  if (!mesh.snow) return;
  if (!GFX.toneMap && !late && season === 'winter' && !mesh.white) { bareRoofs.push(mesh); return; }
  mesh.bare ??= mesh.geometry;
  if (season === 'winter' && !mesh.white) mesh.white = mesh.bare._cached ? shared(mesh.bare) : snowed(mesh.bare);
  mesh.geometry = season === 'winter' ? mesh.white : mesh.bare;
}
function flurry() {
  const mesh = bareRoofs.shift();
  if (!mesh?.parent) return;
  const { bare = mesh.geometry } = mesh;
  snowOn(mesh, 'winter', true);
  if (!bare._cached) bare.dispose(); // only its copy on the graphics card
}
const roofs = new WeakMap();
const shared = geo => roofs.get(geo) || roofs.set(geo, snowed(geo)).get(geo);

const trees = new WeakMap(), fir = new T.Color(0x6fae9f), rose = new T.Color(0xf0a3c4);
// No two leaves turn at the same moment: each block of a crown picks its own.
const blends = {
  spring: [0xff91b5, 0xff91b5, 0xffadc8, 0xf77fa8].map(c => new T.Color(c)),
  autumn: [0xff8628, 0xff8628, 0xf9a834, 0xec5f2c].map(c => new T.Color(c)),
};
// The leaves of a blossom tree turn red.
const cherry = [0xe2473c, 0xe2473c, 0xf0703a, 0xc4364a].map(c => new T.Color(c));
const dice = n => { const v = Math.sin(n * 91.7 + 4.1) * 43758.5453; return v - Math.floor(v); };
function colourPlants(group, sky) {
  bareRoofs.length = 0;
  group.traverse((mesh) => {
    if (mesh.seasons) mesh.visible = mesh.seasons.includes(sky.season);
    snowOn(mesh, sky.season);
    mesh.wear?.(sky.season); // the town and the coast of the child (town/wear.js)
    const source = mesh.foliage;
    if (!source) return;
    if (sky.season === 'summer' || (mesh.evergreen && sky.season !== 'winter')) { mesh.geometry = source; return; }
    // Never mutate cached models, or recolour another scene's plant in place.
    if (!trees.has(source)) trees.set(source, {});
    const variants = trees.get(source);
    if (!variants[sky.season]) {
      const geo = source.clone();
      geo._cached = true;
      const col = geo.attributes.color;
      for (let i = 0; i < col.count; i++) {
        const r = col.getX(i), g = col.getY(i), b = col.getZ(i);
        const pink = sky.season !== 'spring' && b > g * 1.15 && r > b * 1.2;
        const frost = sky.season === 'winter', ear = frost && mesh.straw && geo.attributes.normal.getY(i) > .7 && dice(i >> 2) > .3;
        if (pink || ear || (g > r * 1.15 && g > b * 1.2)) {
          // In winter snow lies on every branch and most ears, and below it the green stays cold and dark.
          const cold = frost && geo.attributes.normal.getY(i) < .7;
          const mixed = pink && !frost ? cherry : blends[sky.season];
          const tint = new T.Color(cold ? pink ? rose : fir : mixed ? mixed[Math.floor(dice(i >> 2) * mixed.length)] : sky.leaf).multiplyScalar(cold ? .62 + g * .9 : frost ? .82 + g * .4 : .49 + g * .8);
          col.setXYZ(i, tint.r, tint.g, tint.b);
        }
      }
      variants[sky.season] = geo;
    }
    mesh.geometry = variants[sky.season];
  });
}

const moon = new T.Color(0x2c4a7c), evening = new T.Color(0xffd2a0);
// Blue moonlight makes the sand of a lesson look like grey clay. So there the light of the night is warm.
export function warmEvening({ sun, hemi }, night) {
  sun.color.lerp(evening, night * .5);
  hemi.color.lerp(evening, night * .3);
}
function applyWorld(world, place, p) {
  const base = world.mood;
  world.sun.color.copy(p.sun);
  world.sun.intensity = GFX_TUNING.sunIntensity * p.power * (base?.sunMul ?? 1);
  world.hemi.color.copy(p.fill);
  // Only where snow lies.
  const snowy = p.season === 'winter' && !place.indoors;
  const frost = snowy ? p.low : 0;
  world.sun.color.lerp(rosy, frost * .7);
  world.hemi.color.lerp(lilac, frost * .75);
  world.hemi.groundColor.setHex(p.season === 'winter' ? 0xddeff7 : base?.hemiGround ?? 0xcdeac0);
  // With graded colours a night may really fall: moonlight, stars in the sea and
  // pools of lamplight. Low has lamps on the island and in a yard only. Its nights are lighter.
  const night = world.toneMap ? p.night : place.lawns ? p.night * .8 : place.yard ? p.night * .5 : 0;
  place.night = world.toneMap ? p.stars : 0;
  place.lamp = world.toneMap || place.lawns || place.yard ? p.lamp : 0;
  world.hemi.intensity = GFX_TUNING.hemiIntensity * (1 - .3 * night + .16 * frost);
  world.sun.intensity *= 1 - .12 * night;
  // The island may be dark between its lamps. Where there is work to do, everybody and
  // every tile stays easy to see: a bright moon.
  if (world.toneMap && !place.lawns) {
    world.hemi.intensity *= 1 + .75 * p.night;
    world.sun.intensity *= 1 + .35 * p.night;
  }
  if (place.lesson) warmEvening(world, p.night * (snowy ? .8 : 1)); // snow stays blue
  world.hemi.groundColor.lerp(moon, night * .7);
  warmth(world, p.lamp, world.folk);
  // Where there is work to do the northern lights are only a glimmer.
  place.water?.setNight?.(place.night, world.toneMap ? p.aurora * (place.lawns ? .9 : .4) : 0);
  if (world.toneMap) place.water?.setGlint?.(p.glint, p.lean);
  if (world.fog) world.fog.color.copy(p.rim);
  if (world.sky) {
    const { color, position } = world.sky.geometry.attributes;
    const c = new T.Color();
    for (let i = 0; i < color.count; i++) {
      c.copy(p.rim).lerp(p.sky, Math.max(0, position.getY(i) / 160) ** .7);
      color.setXYZ(i, c.r, c.g, c.b);
    }
    color.needsUpdate = true;
  }
  document.body.style.setProperty('--sky-top', '#' + p.sky.getHexString());
  document.body.style.setProperty('--sky-base', '#' + p.sea.getHexString());
  document.body.style.background = `linear-gradient(#${p.sky.getHexString()},#${p.rim.getHexString()})`;
  // Blue water under orange light turns green. A real sea mirrors the sky: rose and violet.
  // On Low the foam is part of the picture, so there the sea turns less.
  const dusky = p.low * (world.toneMap ? 1 : .6);
  place.water?.setMood?.(p.water.clone().lerp(mirror, dusky * .75), p.water.clone().lerp(cream, dusky * .7));
  if (place.season === p.season) return;
  const turf = painted[p.season] || [p.grass, p.shade];
  if (place.theme === 'hub' && place.applyBloom) {
    place.season = p.season;
    place.turf = turf;
    place.applyBloom(place.bloomLevels);
  } else place.dress?.(p.season, turf);
}

// All airborne details share one recyclable instanced mesh. Snow and
// streaks cross the island in world space. Close-ups reserve the middle
// for the maths. Fog uses a few slow, translucent banks at the horizon.
function dust() {
  const mesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, opacity: .8, fog: false,
  }), 152);
  mesh.frustumCulled = false;
  const m = new T.Matrix4(), scale = new T.Vector3(), colour = new T.Color();
  let n = 0, banks = null;
  function block(hex, x, y, z, w, h, angle = 0) {
    m.makeRotationZ(angle).scale(scale.set(w, h, .038));
    m.setPosition(x, y, z);
    mesh.setMatrixAt(n, m);
    mesh.setColorAt(n++, colour.setHex(hex));
  }
  return (parent, p, time, follow, calm) => {
    if (mesh.parent !== parent) parent.add(mesh);
    mesh.visible = !calm;
    const low = !calm && follow && p.weather === 'fog';
    if (low) banks ??= mist();
    if (banks) {
      if (low && banks.mesh.parent !== parent) parent.add(banks.mesh);
      banks.mesh.visible = !!low;
      if (low) banks.update(p, time, follow);
    }
    if (calm) return;
    n = 0;
    const { weather, season, particle } = p;
    const storm = weather === 'storm', rain = storm || weather === 'rain';
    const wind = weather === 'wind', fog = weather === 'fog', snow = weather === 'snow';
    const motes = !snow && !wind && (season === 'summer' || season === 'winter');
    const count = fog ? (follow ? 0 : 13) : (GFX.tier === 'low' ? 19 : 38) * (rain ? 3 : snow ? 2 : 1);
    mesh.material.opacity = fog ? .16 : rain ? .55 : .86;
    const width = follow ? 19.7 : 12;
    for (let i = 0; i < count; i++) {
      const drift = time * .8 + i * 2.4;
      const size = (.048 + i % 5 * .012) * (follow ? 1 : 1.22);
      let x = i * 7.61 % width - width * .5;
      const z = follow ? 13.41 * i % 18 - 9 : 2;
      if (fog) {
        block(0xf3ffff, x + Math.sin(drift * .3), (i % 5) * .59 - .35, -6, 4 + i % 3, .56);
      } else if (rain) {
        const d = (time * (storm ? 9 : 6.7) + i * 3.893) % 12;
        x = (x + width * .5 + d * (storm ? .38 : .16)) % width - width * .5;
        if (follow || Math.abs(x) > 2.95 || 8 - d > 3.55) {
          block(0xc0eaff, x, 8 - d, z, .032, size * (storm ? 5 : 3.3), storm ? .38 : .16);
        }
      } else if (wind) {
        x = (x + width * .5 + time * 4.7) % width - width * .5;
        const y = 5.2 - (i * 3.82 % 7) + .36 * Math.sin(drift * 2);
        if (follow || Math.abs(x) > 3 || y > 3.4) {
          block(i % 3 ? p.leaf : 0xe1ffff, x, y, z, i % 3 ? .22 : .87, i % 3 ? .109 : .04, i % 3 ? drift * 3 : 0);
        }
      } else {
        if (!follow) x = (i % 2 ? 1 : -1) * (3.4 + (i * .71 % 4));
        const y = motes ? 1.3 + Math.sin(drift) * .75 : 7 - (time * (snow ? 1.29 : .72) + 12.24 * i) % 10;
        block(snow ? 0xfaffff : particle, x + .47 * Math.sin(drift), y, z, size, size * (snow || motes ? 1 : .68), drift);
      }
    }
    // A little fork of light in the far cloud. Never flash the screen.
    if (storm && !follow) {
      const x = -2.96 + .28 * Math.sin(time * .36);
      for (let i = 0; i < 3; i++) block(i === 0 ? 0x42697f : 0x678e9d, x, 3.06 + i * .29, -4, 3.7 - i * .96, .36);
      const pulse = Math.sin(time * .83) > .5 ? 0xffe691 : 0xd2ebf5;
      for (let i = 0; i < 7; i++) block(pulse, x - .093 * i + (i >= 3 ? .36 : 0), 2.87 - i * .14, -3.9, i === 3 ? .55 : .23, .153);
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; // none yet when the first day is a foggy one
    if (follow) mesh.position.copy(follow);
    else mesh.position.set(0, 0, 0);
  };
}

// A story scene brings its own hour and weather, whatever the clock says.
const scenes = new Map();
function sceneSky({ phase = 'day', weather = 'clear', season = 'summer', blend = .5 }) {
  const key = phase + weather + season + blend;
  if (!scenes.has(key)) scenes.set(key, palette({ season, phase, weather, blend }));
  return scenes.get(key);
}

export class IslandClock {
  tick(game, dt) {
    const scene = game.scene;
    const host = game.place || scene?.shore || scene?.landscape || (scene?.world?.art ? scene.world : null);
    if (!host || host.rising) return;
    const second = Math.floor(Date.now() / 1000);
    const s = renderSettings();
    const world = game.world;
    if (second !== this.second || s.phase !== this.phase || s.season !== this.season || s.weather !== this.weather) {
      this.second = second;
      this.phase = s.phase;
      this.weather = s.weather;
      this.season = s.season;
      const date = new Date();
      const reading = islandTime(date, s);
      reading.weather = forecast(date, reading.season, s.weather);
      if (reading.weather !== this.today?.weather || reading.phase !== this.today.phase || reading.season !== this.today.season || islandDay(date) !== this.today.day) {
        this.today = routine(date, reading);
      }
      reading.washed = afterRain(date, reading.season, s.weather);
      if (reading.weather !== this.sky?.weather || reading.washed !== this.washed || reading.phase !== this.sky.phase || reading.season !== this.sky.season || reading.blend !== this.blend) {
        this.blend = reading.blend;
        this.washed = reading.washed;
        this.sky = palette(reading);
        this.dry = reading.weather === 'clear' ? this.sky : palette({ ...reading, weather: 'clear' });
      }
    }
    if (bareRoofs.length && (this.flakes = (this.flakes || 0) + dt) > 260) { this.flakes = 0; flurry(); }
    const calm = reducedMotion(s);
    // Walkable shops and the stage reuse the hub terrain. Keep them dry.
    const outside = game.place ? host.theme === 'hub' && (game.mode === 'hub' || game.mode === 'title')
      : !host.fixedLight && !host.indoors;
    // The title is a curated sunny spring postcard. The playable island still follows local time.
    const title = game.mode === 'title';
    const sky = title ? (this.attract ??= { ...palette({ season: 'spring', phase: 'day', blend: .5 }), sky: new T.Color(0x4fb4ee), rim: new T.Color(0xcdeefb) })
      : host.light ? sceneSky(host.light) : outside ? this.sky : this.dry;
    if (outside && game.place) host.routine = title ? (this.attractRoutine ??= routine(new Date(), sky)) : this.today;
    if (game.place) host.calm = calm;
    const root = game.place ? host.group : host.scene;
    world.setMist?.(sky.weather === 'fog' && !s.highContrast);
    // Cloud shadows drift over land and sea. Lessons keep them faint, rooms have none.
    world.shade = host.indoors || !world.toneMap ? 0 : !outside ? .07
      : sky.weather === 'clear' || sky.weather === 'wind' ? .2 * (1 - sky.stars) : 0;
    world.gust = sky.weather === 'wind' || sky.weather === 'storm';
    if (this.active !== host || this.applied !== sky || this.mood !== world.mood) {
      if (this.active !== host || this.applied?.season !== sky.season) colourPlants(root, sky);
      audio.weather(sky.weather, host.fixedLight || sky.phase, sky.season);
      game.canvas.dataset.weather = outside ? sky.weather : 'indoors';
      // The sun keeps its place while a scene is open, or every shadow on the island would creep.
      // The next scene finds it a little further on its way.
      const chosen = title ? 'day' : host.light ? host.light.phase || 'day' : s.phase;
      if (this.active !== host || this.chosen !== chosen || this.applied?.season !== sky.season)
        world.sunWay = sunWay(sunCourse(new Date(), { phase: chosen }), sky.season);
      this.chosen = chosen;
      this.active = host;
      this.applied = sky;
      this.mood = world.mood;
      if (game.place) {
        applyWorld(world, host, sky);
        if (host.indoors) {
          // Evening comes indoors too, so that the oven, the candles and the lamps give light.
          const day = s.highContrast ? 1 : sky.phase === 'night' ? .76 : sky.phase === 'dusk' ? .88 : 1;
          world.folk.setScalar(1.25 / Math.sqrt(day)); // the lamps stand above them, their faces lie in the shade
          world.sun.color.setHex(0xffe6be);
          world.hemi.color.setHex(0xfff4e1);
          world.hemi.groundColor.setHex(0xefbd92);
          world.sun.intensity = GFX_TUNING.sunIntensity * day;
          world.hemi.intensity *= day;
        }
      }
      else host.art.climate(sky, host.fixedLight);
      game.canvas.dataset.season = sky.season;
      game.canvas.dataset.phase = host.fixedLight || sky.phase;
    }
    this.particles ??= dust();
    this.time = (this.time || 0) + dt / 1000;
    this.particles(game.place ? world.scene : root, sky, this.time, game.place ? world.target : null,
      calm || s.highContrast || !outside);
  }
}
