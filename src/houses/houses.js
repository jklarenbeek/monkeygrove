// The houses on Music Beach: walk in, help the one who lives there and hear its tune.
import { mountPlace } from '../scenes/mount.js';
import { touchFriend } from '../tricks.js';
import { houses } from '../atlas/strand.js';
import { say } from '../atlas/paper.js';
import { schoolStage } from '../curriculum/placement.js';
import { activeProfile, persistNow } from '../state.js';
import { saveBeachRound } from './reward.js';
import { prizeText } from '../atlas/seedprize.js';
import { closeScreen } from '../screens/core.js';
import { audio } from '../audio.js';
import { Rng } from '../rng.js';
import { Room, gifts } from './rooms.js';
import { deal, rounds } from './games.js';
import { readBeach } from './ledger.js';
import { welcome, play, party } from './play.js';
import { Club } from './club/club.js';
import { ClubRoom } from './club/room.js';
import './houses.css';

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
    if (this.house.id === 'crab') this.club = new Club(this);
  }

  get plays() {
    return readBeach(this.profile.beach).plays[this.index];
  }
  get level() {
    return chosen.get(this.profile) ?? levelFor(this.profile.curriculum);
  }

  choose(level) {
    chosen.set(this.profile, level);
  }

  enter() {
    const g = this.game;
    mountPlace(g, () => new (this.club ? ClubRoom : Room)(g.world, this.house, this.plays), {
      music: 'beach:' + this.house.id,
      spawn: room => room.spawn,
      zoom: Math.max(g.input.sceneZoom('hub'), innerHeight > innerWidth * 1.2 ? 1.9 : 1),
      onBump: (x, z) => this.touch(x, z),
    });
    const arrive = g.player.onArrive;
    g.player.onArrive = (x, z) => {
      arrive(x, z);
      const { door } = g.place;
      if (g.scene === this && !this.repaint && x === door.x && z === door.z) this.leave();
    };
    return true;
  }

  touch(x, z) {
    if (!this.game.place?.isTable?.(x, z)) return false;
    // A swipe during a game may bump into the table.
    if (this.repaint) return true;
    this.open();
    return true;
  }
  // While a panel is open only the dance floor listens.
  onTap(x, z) {
    const { club } = this;
    if (this.repaint) {
      const at = club?.tapped && this.game.place.tile(x, z);
      if (at) club.tapped(at);
      return true;
    }
    if (club?.walk && club.stamp(x, z)) {
      this.game.player.pathTo(x, z);
      return true;
    }
    return this.touch(x, z);
  }
  // The explorer, the pet and the animals answer a finger (tricks.js), but never during a game.
  onBody(x, y) { return this.game.mode === 'houses' && !this.repaint && !this.club?.walk && touchFriend(this.game, x, y); }
  near() {
    const { player, place } = this.game;
    // The whole club is one dance floor.
    if (this.club) return true;
    return [[0, -1], [1, 0], [-1, 0], [0, 1], [0, -2]].some(([dx, dz]) => place?.isTable?.(player.x + dx, player.z + dz));
  }
  onAction() {
    const { x, z } = this.game.player;
    if (this.club?.walk) this.club.stamp(x, z) || (this.repaint = this.club.studio(false));
    else if (this.near()) this.open();
    return true;
  }
  onHint() {
    return true;
  }
  controlPrompt() {
    const { player, place } = this.game;
    if (this.club?.walk) return place.tile(player.x, player.z) ? { icon: '👣', label: say('Stamp!', 'Stamp!') } : { icon: '🎛️', label: say('Studio', 'Studio') };
    return this.near() ? { icon: this.house.icon, label: say('Speel mee', 'Join in') } : null;
  }
  leave() {
    const g = this.game;
    if (!g.transitioning) g.transitionTo(() => g.startHub(), { kind: 'portal' });
  }

  // Back to walking around.
  ground() {
    this.repaint = null;
    closeScreen();
  }
  close() {
    this.ground();
    this.club?.clear();
    if (this.club) audio.walking('beach:crab');
  }

  open() {
    audio.sfx('click');
    this.game.player.stop();
    this.aside();
    if (this.club) return (this.repaint = this.club.menu());
    const onBack = () => this.close();
    this.repaint = welcome(this.house, {
      level: this.level,
      plays: this.plays,
      onBack,
      onLevel: n => this.choose(n),
      onPlay: () => this.play(),
    });
  }

  // Nobody should stand in front of the dance floor.
  aside() {
    const { player } = this.game;
    if (this.club && player.x > 2 && player.x < 13) player.pathTo(2, 5);
  }

  // `i` is the game of the club.
  play(i) {
    const { id } = this.house,
      g = this.game;
    this.earnings = 0;
    this.seedReward = null;
    this.gift = false;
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
      onWin: attempt => this.reward(i, attempt),
      onDone: () => g.afterResult(() => this.celebrate(i)),
      onBack: () => (this.club ? this.open() : this.close()),
      ...this.club?.game(i),
    });
  }

  reward(i, attempt) {
    const p = this.profile, g = this.game;
    if (p !== activeProfile() || g.profile !== p || g.scene !== this || g.transitioning) return null;
    const saved = saveBeachRound(p, this.index, i, attempt, persistNow);
    if (!saved) return null;
    const { prize, plays } = saved;
    this.earnings += prize.bananas;
    if (attempt.done) this.seedReward = prize;
    g.refreshHudCounts();
    audio.sfx('correct');
    g.place.cheer?.();
    this.gift = gifts.includes(plays);
    if (this.gift) g.place.present(plays);
    return prizeText(prize, true, true);
  }

  celebrate(i) {
    if (this.game.scene !== this) return;
    audio.sfx('sparkle');
    const reward = this.seedReward;
    this.repaint = party(this.house, { bananas: this.earnings, seed: prizeText(reward, false), gift: this.gift,
      onGarden: reward?.seed == null ? null : () => {
        const { game, profile } = this;
        if (game.scene !== this || game.transitioning || game.profile !== profile || activeProfile() !== profile) return;
        game.gardenAfterHub = { profile, seed: reward.seed + 1 };
        this.leave();
      },
      onAgain: () => this.play(i), onBack: () => (this.club ? this.open() : this.close()), ...this.club?.finish(i) });
  }

  // The room makes way for the panel, at the bottom of a phone and on the right of a wide screen.
  frame(dt) {
    const { world, place, player } = this.game,
      box = document.querySelector('.hs-panel')?.getBoundingClientRect(),
      wide = box && box.left > innerWidth * 0.3;
    const want = { right: wide ? 1 - box.left / innerWidth : 0, bottom: box && !wide ? Math.min(0.7, 1 - box.top / innerHeight) : 0 };
    world.followObj = box ? place.stage : player.mesh;
    // A wide screen shows the whole room, and follows nobody. Beside a panel it looks at the table and the friend.
    world.followMode = box ? 'always' : 'zoomed';
    const { right, bottom } = world.cover,
      k = Math.min(1, dt / 180);
    if (this.club) {
      // Turn to face the dance floor, with all eight steps in view, and turn back afterwards.
      const open = box || this.club.walk,
        wide = (world.baseVSpan * world.aspect * (1 - want.right)) / 10.2,
        high = (world.baseVSpan * (1 - want.bottom)) / 6.2;
      for (const s of place.labels) s.visible = !box;
      if (open) {
        world.followObj = place.stage;
        this.before ??= { zoom: world.zoom, orbit: world.orbit };
      }
      const to = open ? { zoom: Math.max(1.06, Math.min(wide, high)), orbit: Math.PI / 4 } : this.before;
      if (to) {
        world.setOrbit(world.orbit + (to.orbit - world.orbit) * k);
        world.setZoom(world.zoom + (to.zoom - world.zoom) * k);
        if (!open && Math.abs(to.orbit - world.orbit) < 0.004) this.before = null;
      }
    }
    if (Math.abs(want.right - right) + Math.abs(want.bottom - bottom) < 0.002) return;
    world.uncover(right + (want.right - right) * k, bottom + (want.bottom - bottom) * k);
  }

  update(dt) {
    this.frame(dt);
    this.club?.update();
    // The studio shows what the band is playing now.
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
    this.club?.leave();
    this.game.world.setOrbit(0);
    this.game.world.uncover();
  }
}
