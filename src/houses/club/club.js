// The Crab Club: five games, a studio and a book of rhythms around one dance floor.
// This file holds what they share: the beat on the floor, the sliders, the guests and the band.
import { open, button } from '../../ui.js';
import { say } from '../../atlas/paper.js';
import { audio } from '../../audio.js';
import { t } from '../../i18n.js';
import { prizeText } from '../../atlas/seedprize.js';
import { saveBeat } from '../../music/prize.js';
import { activeProfile, persistNow } from '../../state.js';
import { toast } from '../../hud.js';
import { songs } from '../../music/beach/songs.js';
import { has } from '../../music/beach/floor.js';
import { deal as oldDeal } from '../games.js';
import { keep, readClub } from '../ledger.js';
import { frame, levels, look, tile } from '../play.js';
import { band, games, pads, sheet } from './games.js';
import { beat, chord, groups, pitch, quarters, rhythm, rounds, speeds, wish } from './puzzles.js';
import { rhythms } from './rhythms.js';
import { guests, wishes } from './wishes.js';

// The order is the order in the save.
export const menu = [
  { id: 'beat', icon: '🕺', name: ['Vloerband', 'Floor Band'] },
  { id: 'party', icon: '🎚️', name: ['Feestavond', 'Party Night'] },
  { id: 'chord', icon: '🌈', name: ['Akkoordendans', 'Chord Dance'] },
  { id: 'rhythm', icon: '🥁', name: ['Welk ritme?', 'Which rhythm?'] },
  { id: 'song', icon: '👂', name: ['Raad het lied', 'Guess the song'] },
];
const volume = { drum: [0, 0.4, 1], bass: [0, 0.4, 1.1], guitar: [0, 0.4, 1.1], tune: [0, 0.35, 1] };
const even = () => ({ drum: 2, bass: 2, guitar: 2, tune: 2, pace: 1 });
const whole = beat => beat && (beat[0] || beat[1]) && beat[2] && beat[3];
const places = [[5.5, 5], [8.5, 4], [10, 6], [7, 6.2]];

export class Club {
  constructor(house) {
    this.house = house; // the controller, see ../houses.js
    this.own = [0, 0, 0, 0];
    this.set = even();
    this.laid = null;
    this.timers = new Set();
    this.friends = [];
  }

  get room() {
    return this.house.game.place;
  }
  get sound() {
    return !!audio.desk;
  }
  get bpm() {
    return (audio.desk?.now?.song || songs[0]).bpm;
  }
  get saved() {
    return readClub(this.house.profile).beat || null;
  }

  // ---- The band. The desk comes and goes with the music, so what we want is kept here.
  sync() {
    if (audio.desk === this.desk) return;
    this.desk = audio.desk;
    if (!this.desk) return;
    this.desk.open(true);
    this.apply();
  }
  apply() {
    const { desk, set } = this;
    if (!desk) return;
    desk.lay(this.laid);
    for (const g of groups) desk.mix(g, volume[g][set[g]]);
    desk.pace(speeds[set.pace]);
  }
  lay(beat) {
    this.laid = beat;
    audio.desk?.lay(beat);
  }
  slide(group, v) {
    this.set[group] = v;
    this.apply();
  }
  toggle(row, x) {
    this.receipt = null;
    this.own[row] ^= 1 << x;
    audio.sfx(has(this.own, row, x) ? 'pick' : 'drop');
  }
  show(change) {
    Object.assign(this.room.show, change);
  }
  drop() {
    return audio.desk ? audio.desk.drop() : 0.5;
  }
  after(seconds, job) {
    const id = setTimeout(() => {
      this.timers.delete(id);
      job();
    }, seconds * 1000);
    this.timers.add(id);
  }

  // ---- Notes of the chord floor. `gap` is the number of steps between two entries, 0 plays them together.
  sing(list, half, gap = 0) {
    const notes = list.flatMap((n, i) => [n].flat().map(t => ({ who: 'pan', n: (half ? 60 + t : pitch(t)) + 7, at: i * gap, d: gap ? Math.min(gap, 3) : 4, v: 0.62 })));
    if (audio.desk) audio.desk.sing(notes);
    else for (const e of notes) audio.note(e.n, e.at * 0.25);
  }
  stage(lit, half, look) {
    this.show({ notes: { lit, half, look } });
    this.room.cast(this.friends.map((f, i) => {
      const n = lit[i];
      return n === undefined ? { id: f.id, x: 12.1, z: 2.6 + i * 1.1 } : { id: f.id, x: 4 + (half && n > 7 ? n - 8 : n), z: half ? (n > 7 ? 5.5 : 3.5) : 4.5 };
    }));
  }

  // ---- Rhythms.
  hear(r, full) {
    this.slide('tune', full ? 2 : 0);
    const song = audio.desk && songs.find(s => s.id === r.song);
    if (song && !full) audio.desk.cut(song);
  }
  name(id) {
    const { profile } = this.house,
      known = readClub(profile).rhythms;
    keep(profile, { rhythms: known | (1 << rhythms.findIndex(r => r.id === id)) });
    persistNow();
  }

  // Everyone goes home and the band does as it likes.
  clear() {
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
    this.tapped = null;
    this.walk = false;
    this.set = even();
    this.laid = null;
    this.apply();
    const { room } = this;
    if (!room?.show) return;
    room.show = {};
    room.cast([]);
  }
  leave() {
    this.clear();
    audio.desk?.open(false);
    this.desk = null;
  }

  // ---- What you see.
  menu() {
    this.clear();
    const { house } = this,
      { games: counts, rhythms: known } = readClub(house.profile);
    const named = rhythms.filter((_, i) => (known >> i) & 1).length;
    return open(() => frame('🦀 ' + say(...house.house.name), '', [
      ['p', { class: 'hs-ask' }, say(...house.house.hello)],
      levels(house.level),
      ['div', { class: 'cl-menu' },
        menu.map((g, i) => ['button', { class: 'hs-tile', id: 'club-' + g.id, on: { click: { action: 'start', with: i } } }, ['span', {}, g.icon], say(...g.name), counts[i] ? ['small', { class: 'cl-star' }, '★ ' + counts[i]] : '']),
        ['button', { class: 'hs-tile studio', id: 'club-studio', on: { click: 'studio' } }, ['span', {}, '🎛️'], say('Studio', 'Studio')],
        ['button', { class: 'hs-tile studio', id: 'club-book', on: { click: 'book' } }, ['span', {}, '📖'], say('Ritmeboek', 'Rhythm book'), ['small', { class: 'cl-star' }, named + '/12']]],
    ]), {
      back: () => house.close(),
      level: n => house.choose(n),
      start: i => house.play(i),
      studio: () => (house.repaint = this.studio()),
      book: () => (house.repaint = this.book()),
    }, look);
  }

  // What ../play.js needs for game `i`.
  game(i) {
    this.receipt = null;
    this.clear();
    const { house } = this,
      { level, rng } = house,
      { id } = menu[i],
      used = [];
    const spec = { title: menu[i], rounds, make: (q, tools) => games[id](q, { ...tools, club: this }) };
    if (id === 'beat') {
      this.own = [0, 0, 0, 0];
      this.lay(this.own);
      spec.deal = round => beat(rng, level, round, this.own[0]);
    }
    if (id === 'party') {
      // The guests dance to the beat of the explorer, if there is something for everyone in it.
      if (whole(this.saved)) this.lay(this.saved);
      const tune = level === 3 && audio.desk && !quarters(audio.desk.now?.song || songs[0]) && rng.pick(songs.filter(quarters));
      if (tune) audio.desk.cut(tune);
      const crowd = rng.shuffle(guests);
      spec.deal = round => {
        const w = wish(rng, level, this.set, used);
        used.push(w.id);
        const guest = crowd[round];
        this.room.cast(crowd.slice(0, round + 1).map((g, k) => ({ id: g.id, x: places[k][0], z: places[k][1] })));
        return { wish: w, guest, level, words: wishes[w.id] };
      };
    }
    if (id === 'chord') {
      this.friends = rng.shuffle(guests).slice(0, 3);
      this.set = { drum: 1, bass: 0, guitar: 0, tune: 0, pace: 1 };
      this.apply();
      let last;
      spec.deal = round => {
        for (let k = 0; ; k++) {
          const q = { ...chord(rng, level, round), easy: level === 0 },
            key = JSON.stringify([q.want, q.root, q.tiles, q.tune]);
          if (key === last && k < 9) continue;
          last = key;
          return q;
        }
      };
    }
    if (id === 'rhythm') {
      spec.deal = () => {
        const q = rhythm(rng, level, readClub(house.profile).rhythms, used);
        used.push(q.answer);
        return q;
      };
    }
    if (id === 'song') {
      spec.make = undefined;
      spec.deal = () => {
        let q;
        do q = oldDeal.crab(rng, level);
        while (used.includes(q.answer));
        used.push(q.answer);
        return q;
      };
    }
    return spec;
  }

  // After the Floor Band you can keep what you made. Everybody dances to it.
  finish(i) {
    const spec = { title: menu[i], away: say('Andere spelletjes', 'Other games') };
    if (menu[i].id !== 'beat') return spec;
    this.room.cast(guests.map((g, k) => ({ id: g.id, x: places[k][0], z: places[k][1] })));
    return { ...spec, extra: () => [this.keeper('sun')], acts: { keep: () => this.keep() } };
  }
  keeper(kind) {
    if (!this.kept()) {
      const retry = this.receipt === false;
      const label = retry ? t('result.retry') : say('Bewaar mijn ritme', 'Keep my beat');
      return [null, retry ? ['p', { role: 'alert' }, t('garden.reward_error')] : '',
        button('club-keep', kind, 'keep', '💾 ' + label, { disabled: !this.own.some(Boolean) })];
    }
    const prize = this.receipt?.prize;
    return [null, ['p', { class: 'hs-tell won', role: 'status' }, prize ? prizeText(prize) :
      '✓ ' + say('Bewaard! De band speelt dit buiten op het strand.', 'Saved! The band plays this outside on the beach.')],
    prize?.seed != null ? button('club-plant', 'green', 'plant', '🌱 ' + t('result.plant')) : ''];
  }
  kept() {
    return this.saved?.join() === this.own.join();
  }
  current() {
    const { game, profile } = this.house;
    return game.scene === this.house && !game.transitioning && game.profile === profile && profile === activeProfile();
  }
  keep(studio = false) {
    if (!this.current() || this.kept() || !this.own.some(Boolean)) return;
    this.receipt = saveBeat(this.house.profile, this.own, studio && this.own.join() !== this.baseBeat, persistNow) || false;
    if (!this.receipt) return;
    this.baseBeat = this.own.join();
    this.house.game.refreshHudCounts();
    audio.dance(this.saved);
    audio.sfx('sparkle');
    this.room.cheer();
  }
  preset(beat) {
    this.own = [...beat];
    this.baseBeat = this.own.join();
    this.receipt = null;
  }

  // `fresh` starts with the beat that was kept, otherwise you go on with what lies on the floor.
  studio(fresh = true, row = 0) {
    this.clear();
    const { house } = this,
      { rng } = house;
    let mixing = false;
    this.song = null;
    if (fresh) this.preset(this.saved || this.heard());
    const play = () => {
      this.lay(this.own);
      this.show({ beat: this.own });
    };
    const song = by => {
      if (!audio.desk) return;
      const now = songs.indexOf(songs.find(s => s.id === this.song) || audio.desk.now?.song || songs[0]);
      this.song = songs[(now + by + songs.length) % songs.length].id;
      audio.desk.cut(songs.find(s => s.id === this.song));
    };
    play();
    const draw = open(() => {
      const r = rhythms.find(x => x.song === (this.song || audio.desk?.now?.song.id || 'crab'));
      return frame('🎛️ ' + say('Studio', 'Studio'), '', [
        ['div', { class: 'cl-song' }, ['button', { class: 'hs-tile', id: 'song-back', 'aria-label': say('Vorig ritme', 'Previous rhythm'), disabled: !this.sound, on: { click: { action: 'song', with: -1 } } }, '◀'],
          ['b', { role: 'status' }, r.icon + ' ' + say(...r.name)],
          ['button', { class: 'hs-tile', id: 'song-next', 'aria-label': say('Volgend ritme', 'Next rhythm'), disabled: !this.sound, on: { click: { action: 'song', with: 1 } } }, '▶']],
        ...(mixing ? sheet(this.set, null, true, 0, 'mix') : [
          ['div', { class: 'cl-tabs', role: 'group' }, band.map((p, i) => ['button', { class: 'hs-tile row' + i + (i === row ? ' on' : ''), 'aria-pressed': String(i === row), 'aria-label': say(...p.name), on: { click: { action: 'row', with: i } } }, p.icon])],
          pads({ mask: this.own[row], row, count: true })]),
        ['div', { class: 'cl-tools' },
          [['mixer', '🎚️', say('Mengpaneel', 'Mixing panel'), mixing], ['walk', '👣', say('Op de vloer', 'On the floor')], ['dice', '🎲', say('Verras me', 'Surprise me')], ['band', '🦀', say('Ritme van de band', 'The beat of the band')], ['empty', '🧽', say('Leeg', 'Empty')]]
            .map(([action, icon, label, on]) => ['button', { class: 'hs-tile' + (on ? ' on' : ''), id: 'tool-' + action, title: label, 'aria-label': label, 'aria-pressed': on === undefined ? null : String(on), on: { click: action } }, icon])],
        mixing ? '' : this.keeper('green'),
      ]);
    }, {
      back: () => house.open(),
      song,
      row: i => (row = i),
      go: x => {
        this.toggle(row, x);
        play();
      },
      mix: ([g, v]) => this.slide(g, v),
      mixer: () => (mixing = !mixing),
      dice: () => {
        audio.sfx('sparkle');
        this.preset([beat(rng, 2, 0).goal, beat(rng, 2, 1, 1).goal, rng.pick([0b00010001, 0b01001001, 0b01010101, 0b00110001]), rng.pick([0b10101010, 0b01000100, 0b10010010, 0b11001100])]);
        play();
      },
      band: () => {
        this.preset(this.heard());
        play();
      },
      empty: () => {
        this.preset([0, 0, 0, 0]);
        play();
      },
      keep: () => this.keep(true),
      plant: () => {
        if (!this.current() || this.receipt?.prize?.seed == null || !this.kept()) return;
        house.game.gardenAfterHub = { profile: house.profile, seed: this.receipt.prize.seed + 1 };
        house.leave();
      },
      walk: () => this.stroll(),
    }, look);
    this.tapped = ({ row: r, x }) => {
      row = r;
      this.toggle(r, x);
      play();
      draw();
    };
    return draw;
  }
  // What the band plays in this bar, or a simple beat without sound.
  heard() {
    return audio.desk?.clock()?.bar.shows || [0b00010001, 0b01000100, 0b01010101, 0b10101010];
  }

  // Compose on your feet: a tap or the button switches the tile under you.
  stroll() {
    this.walk = true;
    this.house.ground();
    toast('👣 ' + say('Tik op een tegel, of ga erop staan en stamp!', 'Tap a tile, or stand on it and stamp!'));
  }
  stamp(x, z) {
    const at = this.room.tile(x, z);
    if (!at) return false;
    this.toggle(at.row, at.x);
    this.lay(this.own);
    this.show({ beat: this.own });
    return true;
  }

  book() {
    this.clear();
    const { house } = this;
    let now = null;
    return open(() => {
      const known = readClub(house.profile).rhythms,
        r = now && rhythms.find(x => x.id === now);
      return frame('📖 ' + say('Ritmeboek', 'Rhythm book'), '', [
        ['p', { class: 'hs-tell', role: 'status' }, r ? [null, ['b', {}, `${say(...r.name)} · ${say(...r.from)}`], ' ', say(...r.listen)] : say('Tik op een ritme. Een ster krijg je als je het herkent in het spel.', 'Tap a rhythm. You earn a star when you recognise it in the game.')],
        ['div', { class: 'cl-book' }, rhythms.map((x, i) => tile(x.id, 'house' + (now === x.id ? ' on' : ''), [null, ['span', {}, x.icon, (known >> i) & 1 ? ['b', { class: 'cl-star' }, '★'] : ''], say(...x.name)], { 'aria-pressed': String(now === x.id) }))],
      ]);
    }, {
      back: () => house.open(),
      go: id => {
        now = id;
        const song = songs.find(s => s.id === rhythms.find(x => x.id === id).song);
        audio.desk?.cut(song);
      },
    }, look);
  }

  // Once per frame: take over a desk that has just started, and light the button of the step that sounds.
  update() {
    this.sync();
    const list = document.querySelectorAll('.cl-pad');
    if (!list.length) return;
    const step = Math.floor(this.room.clock().x);
    if (step === this.step) return;
    this.step = step;
    for (const b of list) b.classList.toggle('now', Number(b.dataset.step) === step);
  }
}
