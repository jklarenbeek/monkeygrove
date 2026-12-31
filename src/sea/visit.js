// A visit to one island of the growing sea (scenes/registry.js): walk around, change it, sail home.
import { say as s } from '../atlas/paper.js';
import { audio } from '../audio.js';
import { TILE } from '../config.js';
import * as hud from '../hud.js';
import { mountPlace } from '../scenes/mount.js';
import { profiles } from '../state.js';
import { touchFriend } from '../tricks.js';
import { build } from './build.js';
import { readSea } from './save.js';
import { IslePlace } from './scene.js';
import { five, openSea, settle } from './sea.js';

export class Visit {
  constructor(game, n = 0, owner) {
    this.game = game;
    this.n = n;
    this.owner = owner || game.profile.id;
  }

  enter() {
    const g = this.game, p = profiles().find(one => one.id === this.owner), land = p && readSea(p).isles[this.n]?.land;
    if (!land?.some(Boolean)) return false;
    this.mine = p === g.profile;
    g.isle = this; // debug surface, like g.farm
    audio.ambience('hub');
    mountPlace(g, () => new IslePlace(g.world, land), { music: 'town', spawn: place => place.spawn, onBump: (x, z) => this.onTap(x, z) });
    this._closer();
    hud.toast(this.mine ? s('Welkom op je eigen eiland!', 'Welcome to your own island!') : s('Je bent op bezoek!', 'You are visiting!'));
    return true;
  }

  // An island is much wider than the walk to its next house. The short side of the screen shows twelve steps,
  // and more on a large screen. Pinching out still shows all of it.
  _closer() {
    const w = this.game.world, short = Math.min(window.innerWidth, window.innerHeight);
    const tall = Math.max(12, short / 56) * TILE * window.innerHeight / short;
    w.defaultZoom = Math.max(w.defaultZoom, w.baseVSpan / tall);
    w.resetCamera();
  }

  controlPrompt() { return this.mine ? { icon: '🔨', label: s('Bouwen', 'Build') } : null; }
  onAction() {
    if (this.mine) this.change();
    return true;
  }
  onHome() { this.leave(); return true; }

  onTap(x, z) {
    const boat = this.game.mode === 'isle' && this.game.place?.boat;
    if (!boat || boat.x !== x || boat.z !== z) return false;
    this.leave();
    return true;
  }

  onBody(x, y) { return this.game.mode === 'isle' && !!this.game.place && touchFriend(this.game, x, y); }

  // After building the island stands there as it was saved. One that went back into the mist cannot be walked on.
  change() {
    const g = this.game, p = g.profile, seat = settle(profiles()).get(p);
    g.player.stop();
    build(g, this.n, five(seat)[this.n], () => {
      if (readSea(p).isles[this.n]?.land.some(Boolean)) return g.switchTo('isle', { n: this.n });
      this.leave();
    });
  }

  leave() {
    const g = this.game;
    audio.sfx('swoosh');
    g.transitionTo(() => g.startHub(), { kind: 'portal' }).then(() => { if (g.mode === 'hub' && !document.querySelector('#screens .screen')) openSea(g); });
  }
}
