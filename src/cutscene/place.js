// CutscenePlace — a small story diorama built from a scene's ASCII rows, with
// one extra trick the story needs: a whole-island gray↔colour dial (the theft
// drains the grove; the reveal washes colour back in). Same recipe as the
// hub's applyBloom, but uniform — cutscene dioramas have no portal regions.
import * as THREE from 'three';
import { makeProp } from '../entities.js';
import { PROPS } from '../models.js';
import { Place } from '../chamber/index.js';
import { PALETTE } from '../config.js';
import { tween, ease } from '../anim.js';
import { RIM, surround } from '../chamber/land.js';

// Kiki's drum and the boat the Crab King could not finish exist only in the story.
const OWN = {
  boat: {
    palette: { B: '#8a5a34', b: '#b57c48', M: '#6d4527' },
    layers: [['..BBBBBB...', '.BBBBBBBBB.', '.BBBBBBBBB.', '.BBBBBBBBB.', '..BBBBBB...'],
      ['..bbbbbbb..', 'b.........b', 'b...M.....b', 'b.........b', '..bbb.bb...'],
      ['..BBBB.....', 'B..........', 'B...M.....B', 'B.........B', '..B.B......'],
      ['..bb.......', '...........', '....M......', '...........', '...........'],
      ['...........', '...........', '....M......', '...........', '...........']],
  },
  drum: {
    palette: { R: '#d9543f', Y: '#ffcf5c', W: '#fff3dc' },
    layers: [['.RRR.', 'RRRRR', 'RRRRR', 'RRRRR', '.RRR.'], ['.YRY.', 'YRRRY', 'RRRRR', 'YRRRY', '.YRY.'],
      ['.RYR.', 'RRRRR', 'YRRRY', 'RRRRR', '.RYR.'], ['.WWW.', 'WWWWW', 'WWWWW', 'WWWWW', '.WWW.']],
  },
};
export const propModel = key => OWN[key] || PROPS[key];

// Scripts are written on their own small stage. The country around it adds a rim on
// every side, so every written cell moves along with it.
const isCell = v => Array.isArray(v) && v.length === 2 && v.every(Number.isFinite);
const move = v => isCell(v) ? [v[0] + RIM, v[1] + RIM] : v;
export function roomy(scene) {
  if (!scene.place) return scene;
  const { rows, theme = 'hub', seed = 4242, props = [] } = scene.place;
  const shift = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, move(v)]));
  // Nobody stands with their legs in a tuft of grass, on a spot the camera looks at.
  const stands = [...scene.actors.map(a => a.at), ...scene.beats.filter(b => b.walk).map(b => b.to)].filter(isCell);
  return {
    ...scene,
    place: { ...scene.place, clear: new Set(stands.map(at => move(at).join())), board: rows, rows: surround(rows, theme, seed), props: props.map(([key, x, z, ...rest]) => [key, x + RIM, z + RIM, ...rest]) },
    camera: shift(scene.camera), actors: scene.actors.map(shift), beats: scene.beats.map(shift),
  };
}

export class CutscenePlace extends Place {
  constructor(world, spec = {}) {
    super(world, spec.theme || 'hub');
    this.tidy = spec.tidy; // where something is counted, no grass or stones in between
    this.clear = spec.clear;
    this.buildFrom(spec.rows, { seed: spec.seed ?? 4242, board: spec.board });
    this.light = spec.light || { phase: 'day' }; // read by climate.js
    this.sets = {};
    for (const [key, x, z, height, name] of spec.props || []) {
      const prop = makeProp(propModel(key), height, 'prop:' + key);
      if (name) (this.sets[name] ||= []).push(prop);
      prop.position.copy(this.worldPos(x, z));
      if (key === 'sprout') {
        this.seedling = prop;
        this.grown = prop.scale.x;
        prop.scale.setScalar(this.grown * .12);
      }
      this.group.add(prop);
    }
    this._bloom = 1;
    this._bloomTween = null;
    if (spec.startGray) this.setBloom(0);
  }

  // 0 = the stolen island (almost pure gray), 1 = full colour. A floor of
  // 0.15 keeps a whisper of the palette even at 0 so the gray reads sad,
  // never dead — matching the hub's unbloomed look.
  setBloom(p) {
    this._bloom = Math.max(0, Math.min(1, p));
    if (this.seedling) this.seedling.scale.setScalar(this.grown * (.12 + .88 * this._bloom));
    const gray = new THREE.Color(PALETTE.gray);
    const color = new THREE.Color();
    for (const it of this.floorList) {
      color.setHex(this._floorColors(it.c, it.x, it.z, {}));
      color.lerpColors(gray, color, 0.15 + 0.85 * this._bloom);
      this.floor.setColorAt(it.c.instanceId, color);
    }
    if (this.floor.instanceColor) this.floor.instanceColor.needsUpdate = true;
  }

  // A story keeps the colours it was painted in, whatever the season outside.
  dress() {}

  // Eased glide to a bloom level; returns the tween so the director can
  // cancel it on dispose/skip.
  bloomTo(p, ms = 1200) {
    this._bloomTween?.cancel?.();
    const from = this.seedling ? 0 : this._bloom;
    this._bloomTween = tween({
      ms, ease: ease.inOutQuad,
      onUpdate: (v, k) => this.setBloom(from + (p - from) * k),
      onDone: () => { this._bloomTween = null; },
    });
    return this._bloomTween;
  }

  _scatter(opts) { if (!this.tidy) super._scatter(opts); }

  setLight(light) { this.light = light; }

  // The sea comes in and goes out again.
  tideTo(level, ms) {
    this._tide?.cancel?.();
    const sea = this.water.group.position, from = sea.y;
    if (!ms) { sea.y = level; return; }
    this._tide = tween({ ms, ease: ease.inOutQuad, onUpdate: (v, k) => { sea.y = from + (level - from) * k; } });
  }

  // Take a named set of props away (a heap that has been shared out).
  clearSet(name, ms) {
    const props = this.sets[name] || [];
    delete this.sets[name];
    if (!ms) { for (const prop of props) prop.removeFromParent(); return; }
    const sizes = props.map(prop => prop.scale.x);
    this._clear?.cancel?.();
    this._clear = tween({
      ms, onUpdate: (v, k) => props.forEach((prop, i) => prop.scale.setScalar(Math.max(.001, sizes[i] * (1 - k)))),
      onDone: () => props.forEach(prop => prop.removeFromParent()),
    });
  }

  dispose() {
    this._tide?.cancel?.();
    this._clear?.cancel?.();
    this._bloomTween?.cancel?.();
    super.dispose();
  }
}
