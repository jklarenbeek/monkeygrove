// The houses on Music Beach: walk in, help the one who lives there and hear its tune.
import { mountPlace } from '../scenes/mount.js';
import { houses } from '../atlas/strand.js';
import { say } from '../atlas/paper.js';
import { schoolStage } from '../curriculum/placement.js';
import { persistNow, addBananas, addEggPoints } from '../state.js';
import { closeScreen } from '../screens/core.js';
import { audio } from '../audio.js';
import { Rng } from '../rng.js';
import { Room, gifts } from './rooms.js';
import { deal, rounds } from './games.js';
import { played, readBeach } from './ledger.js';
import { welcome, play, party, mix } from './play.js';
import './houses.css';

const prize = 3;
export const levelFor = curriculum => {
  const group = Number(schoolStage(curriculum)?.split('_')[1]) || 4;
  return group < 3 ? 0 : group < 5 ? 1 : group < 7 ? 2 : 3;
};
// What a child chose instead lasts until the game closes.
const chosen = new WeakMap();

export class Houses {
  constructor(game, id) {
    this.game = game;
    this.profile = game.profile;
    this.index = Math.max(0, houses.findIndex(h => h.id === id));
    this.house = houses[this.index];
    this.rng = new Rng((Math.random() * 2 ** 31) >>> 0);
  }

  get plays() {
    return readBeach(this.profile.beach).plays[this.index];
  }
  get level() {
    return chosen.get(this.profile) ?? levelFor(this.profile.curriculum);
  }

  enter() {
    const g = this.game;
    mountPlace(g, () => new Room(g.world, this.house, this.plays), {
      music: 'beach:' + this.house.id,
      spawn: room => room.spawn,
      zoom: Math.max(g.input.sceneZoom('hub'), innerHeight > innerWidth * 1.2 ? 1.9 : 1),
      onBump: (x, z) => this.touch(x, z),
    });
    const arrive = g.player.onArrive;
    g.player.onArrive = (x, z) => {
      arrive(x, z);
      const { door } = g.place;
      if (g.scene === this && x === door.x && z === door.z) this.leave();
    };
    return true;
  }

  touch(x, z) {
    if (!this.game.place?.isTable?.(x, z)) return false;
    this.open();
    return true;
  }
  onTap(x, z) {
    return this.touch(x, z);
  }
  near() {
    const { player, place } = this.game;
    return [[0, -1], [1, 0], [-1, 0], [0, 1], [0, -2]].some(([dx, dz]) => place?.isTable?.(player.x + dx, player.z + dz));
  }
  onAction() {
    if (this.near()) this.open();
    return true;
  }
  onHint() {
    return true;
  }
  controlPrompt() {
    return this.near() ? { icon: this.house.icon, label: say('Speel mee', 'Join in') } : null;
  }
  leave() {
    const g = this.game;
    if (!g.transitioning) g.transitionTo(() => g.startHub(), { kind: 'portal' });
  }

  // Back to walking around. A child who muted someone in the band gets everybody back.
  close() {
    this.repaint = null;
    closeScreen();
    this.settle();
  }
  settle() {
    const desk = audio.desk;
    if (!desk || this.house.id !== 'crab') return;
    for (const who of ['drum', 'shaker', 'bell', 'guitar', 'organ', 'bass', 'pan', 'flute', 'trumpet', 'melodica', 'marimba']) desk.level(who, 1);
    audio.walking('beach:crab');
  }

  open() {
    audio.sfx('click');
    this.game.player.stop();
    const onBack = () => this.close();
    this.repaint = welcome(this.house, {
      level: this.level,
      plays: this.plays,
      onBack,
      onLevel: n => chosen.set(this.profile, n),
      onPlay: () => this.play(),
      onMix: this.house.id === 'crab' ? () => (this.repaint = mix(this.house, { houses, onBack: () => this.open() })) : null,
    });
  }

  play() {
    const { id } = this.house,
      g = this.game;
    let last;
    this.repaint = play(this.house, {
      rounds: rounds[id],
      houses,
      // Not the same question twice in a row.
      deal: () => {
        let puzzle;
        for (let i = 0; i < 5; i++) {
          puzzle = deal[id](this.rng, this.level);
          const key = JSON.stringify(puzzle.answer ?? puzzle.goal ?? puzzle.first);
          if (key !== last || key === undefined) {
            last = key;
            break;
          }
        }
        return puzzle;
      },
      onWin: done => {
        audio.sfx('correct');
        g.place.cheer?.();
        if (done) this.reward();
      },
      onDone: () => g.afterResult(() => this.celebrate()),
      onBack: () => this.close(),
    });
  }

  // Paid at the last right answer, in the same step as the count, so a reload cannot pay twice.
  reward() {
    const n = played(this.profile, this.index);
    addBananas(this.profile, prize);
    addEggPoints(this.profile, 1);
    persistNow();
    this.game.refreshHudCounts();
    this.gift = gifts.includes(n);
    if (this.gift) this.game.place.present(n);
  }

  celebrate() {
    if (this.game.scene !== this) return;
    audio.sfx('sparkle');
    this.repaint = party(this.house, { bananas: prize, gift: this.gift, onAgain: () => this.play(), onBack: () => this.close() });
  }

  // The room makes way for the panel, at the bottom of a phone and on the right of a wide screen.
  frame(dt) {
    const { world, place, player } = this.game,
      box = document.querySelector('.hs-panel')?.getBoundingClientRect(),
      wide = box && box.left > innerWidth * 0.3;
    const want = { right: wide ? 1 - box.left / innerWidth : 0, bottom: box && !wide ? Math.min(0.7, 1 - box.top / innerHeight) : 0 };
    world.followObj = box ? place.stage : player.mesh;
    const { right, bottom } = world.cover,
      k = Math.min(1, dt / 180);
    if (Math.abs(want.right - right) + Math.abs(want.bottom - bottom) < 0.002) return;
    world.uncover(right + (want.right - right) * k, bottom + (want.bottom - bottom) * k);
  }

  update(dt) {
    this.frame(dt);
    // The mixing desk shows what the band is playing now.
    const now = audio.desk?.now?.song.id + ' ' + audio.desk?.next?.id;
    if ((this.wait = (this.wait || 0) + dt) < 250 || now === this.heard) return;
    this.wait = 0;
    this.heard = now;
    this.repaint?.();
  }

  refreshLanguage() {
    this.game.place?.refreshLanguage?.();
    this.repaint?.();
  }

  exit() {
    this.settle();
    this.game.world.uncover();
  }
}
