// A visit to one island of the growing sea (scenes/registry.js): walk around, change it, sail home.
import { say as s } from '../atlas/paper.js';
import { readGrove } from '../atlas/grove.js';
import { audio } from '../audio.js';
import { TILE } from '../config.js';
import * as hud from '../hud.js';
import { character } from '../i18n.js';
import { mountPlace } from '../scenes/mount.js';
import { profiles } from '../state.js';
import { touchFriend } from '../tricks.js';
import { goods, partners } from '../town/order-lines.js';
import { build } from './build.js';
import { numberOf, served } from './deals.js';
import { orders } from './orders.js';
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
    const g = this.game, p = profiles().find(one => one.id === this.owner), isle = p && readSea(p).isles[this.n], land = isle?.land;
    if (!land?.some(Boolean)) return false;
    this.mine = p === g.profile;
    g.isle = this; // debug surface, like g.farm
    audio.ambience('hub');
    const number = numberOf(isle), guests = this.mine && Number.isInteger(number) ? goods.map((want, who) => [who, served(p, number, who) ? '' : want]) : [];
    mountPlace(g, () => new IslePlace(g.world, land, { number, guests, plot: readGrove(p.groveLand).plots.home }), { music: 'town', spawn: place => place.spawn, onBump: (x, z) => this.onTap(x, z) });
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

  // Standing beside a neighbour, the button is for a talk. Everywhere else it is the hammer.
  _near() {
    const { player, place } = this.game;
    return place?.guests?.find(({ x, z }) => Math.abs(x - player.x) + Math.abs(z - player.z) === 1);
  }
  controlPrompt() {
    if (!this.mine) return null;
    const guest = this._near();
    return guest ? { icon: '💬', label: character(partners[guest.who]) } : { icon: '🔨', label: s('Bouwen', 'Build') };
  }
  onAction() {
    const guest = this.mine && this._near();
    if (guest) orders(this, guest.who);
    else if (this.mine) this.change();
    return true;
  }
  onHome() { this.leave(); return true; }

  onTap(x, z) {
    const { mode, place } = this.game, boat = mode === 'isle' && place?.boat;
    const guest = boat && place.guests?.find(one => one.x === x && one.z === z);
    if (guest) {
      orders(this, guest.who);
      return true;
    }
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

  leave(then) {
    const g = this.game;
    audio.sfx('swoosh');
    g.transitionTo(() => g.startHub(), { kind: 'portal' }).then(() => { if (g.mode === 'hub' && !document.querySelector('#screens .screen')) (then || (() => openSea(g)))(); });
  }
}
