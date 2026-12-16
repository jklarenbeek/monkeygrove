import { describe, expect, it } from 'vitest';
import { Rng } from '../src/rng.js';
import { advice, beat, built, chord, granted, groups, mood, pitch, quarters, rhythm, rounds, speeds, triad, wish, wishes } from '../src/houses/club/puzzles.js';
import { families, rhythms } from '../src/houses/club/rhythms.js';
import { readBeach, keep, played, readClub } from '../src/houses/ledger.js';
import { bits, groupOf, has, lay, players, rowOf, shown, stepAt, steps } from '../src/music/beach/floor.js';
import { grooves } from '../src/music/beach/grooves.js';
import { when } from '../src/music/beach/mixer.js';
import { player } from '../src/music/beach/player.js';
import { songs } from '../src/music/beach/songs.js';
import { pc } from '../src/music/beach/theory.js';

const levels = [0, 1, 2, 3];
const many = (level, check) => {
  for (let i = 0; i < 200; i++) check(new Rng(level * 1000 + i), i);
};

describe('the floor of the Crab Club', () => {
  it('shows what the band plays', () => {
    const ska = player(songs.find(s => s.id === 'pelican'), { seed: 2 }).bar(6);
    expect(steps(shown({ notes: ska })[3])).toEqual([1, 2, 3, 5, 6, 7]);
    const reggae = player(songs.find(s => s.id === 'hammock'), { seed: 2 }).bar(6);
    expect(has(shown({ notes: reggae }), 0, 0)).toBe(false);
    expect(has(shown({ notes: reggae }), 0, 4)).toBe(true);
  });

  it('has something to play on every step of every song, in tune with the chords', () => {
    for (const song of songs) {
      const p = player(song, { seed: 3 });
      for (let k = 4; k < 36; k++) {
        const chords = p.plan(k).chords.split(' ').map(p.look),
          notes = lay({ song, chords });
        for (let x = 0; x < 8; x++) for (let row = 0; row < 4; row++) expect(notes.some(e => e.row === row && e.x === x)).toBe(true);
        for (const e of notes) {
          expect(rowOf(e)).toBe(e.row);
          expect(Math.round(e.at)).toBe(e.x);
          const c = chords[e.x > 3 ? chords.length - 1 : 0];
          if (e.n) expect([...c.tones, pc(c.root + 7)], `${song.id} ${c.name} ${e.who}`).toContain(pc(e.n));
          if (e.who === 'bass') expect(e.n > 32 && e.n < 56).toBe(true);
        }
      }
    }
  });

  it('keeps the melody apart from the players', () => {
    for (const song of songs) for (const e of player(song, { seed: 1 }).bar(5)) {
      if (e.tune) expect([rowOf(e), groupOf(e)]).toEqual([-1, 'tune']);
      else if (!e.air) expect(groupOf(e)).not.toBe('tune');
    }
  });

  it('knows the step at any moment, also while the tempo slides', () => {
    for (const bar of [{ from: 0.2, to: 0.2 }, { from: 0.2, to: 0.3 }, { from: 0.31, to: 0.18 }]) for (let x = 0; x < 8; x += 0.5) expect(stepAt(bar, when(bar, x))).toBeCloseTo(x, 6);
  });
});

describe('Floor Band', () => {
  it.each(levels)('asks for a row that can be laid and explained, level %i', level => many(level, rng => {
    let drum = 0;
    for (let round = 0; round < rounds; round++) {
      const q = beat(rng, level, round, drum);
      expect(q.goal > 0 && q.goal < 255).toBe(true);
      expect(q.row).toBe(round);
      if (!level) expect(q.goal & 0b10101010).toBe(0);
      const [a, b] = q.numbers,
        on = steps(q.goal);
      if (q.kind === 'two') expect(on).toEqual([(a - 1) * 2, (b - 1) * 2]);
      if (q.kind === 'jump') {
        expect(on[0]).toBe(a - 1);
        on.slice(1).forEach((x, i) => expect(x - on[i]).toBe(b));
        expect(on.at(-1) + b).toBeGreaterThan(7);
      }
      if (q.kind === 'rest') expect(q.goal + drum).toBe(255);
      if (q.kind === 'back') expect(on).toEqual(steps(drum).map(x => 7 - x).reverse());
      if (q.kind === 'slide') expect(bits(steps(drum).map(x => (x + a) % 8))).toBe(q.goal);
      if (q.kind === 'fill') {
        expect(q.numbers.reduce((n, x) => n + x, 0)).toBe(8);
        expect([...on.slice(1), 8].map((x, i) => x - on[i])).toEqual(q.numbers);
      }
      if (!round) drum = q.goal;
    }
  }));
});

describe('Party Night', () => {
  it.each(levels)('has wishes that advice can always grant, level %i', level => many(level, rng => {
    const set = { drum: 2, bass: 2, guitar: 2, tune: 2, pace: 1 },
      used = [];
    for (let round = 0; round < rounds; round++) {
      const w = wish(rng, level, set, used);
      expect(w, 'a guest for round ' + round).toBeTruthy();
      used.push(w.id);
      expect(granted(w, set)).toBe(false);
      for (let i = 0; i < 6 && !granted(w, set); i++) {
        const [who, v] = advice(w, set);
        if (!level) expect([0, 2]).toContain(v);
        if (level < 2) expect(who).not.toBe('pace');
        set[who] = v;
      }
      expect(granted(w, set), w.id).toBe(true);
    }
  }));
  it('has a goal that fits its own rule', () => {
    for (const w of wishes.filter(x => x.goal)) expect(granted(w, { ...Object.fromEntries(groups.map((g, i) => [g, w.goal[i]])), pace: 1 })).toBe(true);
  });
  it('can take a quarter off the tempo without fractions', () => {
    const fit = songs.filter(quarters);
    expect(fit.length).toBeGreaterThan(4);
    for (const s of fit) for (const v of speeds) expect(Number.isInteger(s.bpm * v)).toBe(true);
  });
});

describe('Chord Dance', () => {
  it.each(levels)('can be solved and sounds like it says, level %i', level => many(level, rng => {
    for (let round = 0; round < rounds; round++) {
      const q = chord(rng, level, round),
        top = q.half ? 12 : 7;
      if (q.options) expect(q.options[q.answer] !== undefined || q.options.includes(q.answer)).toBe(true);
      if (q.kind === 'higher' || q.kind === 'lower') expect(q.tiles[q.answer]).toBe(Math[q.kind === 'higher' ? 'max' : 'min'](...q.tiles));
      if (q.kind === 'walk') {
        expect(q.tune.every(n => n >= 0 && n <= 7)).toBe(true);
        expect(q.tune.length).toBe(level ? 4 : 3);
        expect(q.tune.at(-1)).toBe(0);
        q.tune.slice(1).forEach((n, i) => expect(n).not.toBe(q.tune[i]));
      }
      if (q.goals) {
        for (const goal of q.goals) {
          expect(built(q, [...goal].reverse())).toBe(true);
          expect(goal.every(n => n >= 0 && n <= top)).toBe(true);
          expect(q.given.every(n => goal.includes(n))).toBe(true);
          if (q.want) expect(mood(goal.map(n => pitch(n, q.half)))).toBe(q.want);
        }
        if (q.start) {
          expect(built(q, q.start)).toBe(false);
          expect(q.start.filter(n => q.goals[0].includes(n))).toHaveLength(2);
        }
      }
      if (q.kind === 'mood') expect(mood(q.tiles.map(n => pitch(n)))).toBe(q.answer);
      if (q.kind === 'home') expect(q.options[q.answer]).toEqual([0, 4, 7]);
    }
  }));
  it('finds happy and sad chords by skipping tiles', () => {
    expect([0, 1, 2, 3].map(r => mood(triad(r).map(n => pitch(n))))).toEqual(['happy', 'sad', 'sad', 'happy']);
  });
});

describe('Which rhythm?', () => {
  it('knows every rhythm of the band and a song for each', () => {
    expect(rhythms.map(r => r.id).sort()).toEqual(Object.keys(grooves).sort());
    expect(families.flat().sort()).toEqual(rhythms.map(r => r.id).sort());
    for (const r of rhythms) expect(songs.find(s => s.id === r.song).style).toBe(r.id);
  });
  it('tells the truth about what you hear', () => {
    const on = (id, what) => grooves[id].drums[what] || '';
    expect(on('reggae', 'kick')[0]).toBe('.');
    expect(on('reggae', 'kick')[4]).not.toBe('.');
    expect(grooves.ska.comp.hits.startsWith('.8.8.8.8')).toBe(true);
    for (const id of ['merengue', 'swing']) expect(grooves[id].bass.map(bar => bar.map(n => n[0]))).toEqual([[0, 2, 4, 6], [0, 2, 4, 6]]);
    expect(on('zouk', 'rim').split('|')[0]).toMatch(/^\d\.\.\d\.\.\d\.$/);
    expect(grooves.mambo.bass[1][0][0]).toBe(3);
    expect(grooves.swing.swing).toBeGreaterThan(0.25);
  });
  it.each(levels)('gives one right answer and meets all twelve in three visits, level %i', level => many(level, rng => {
    let known = 0;
    for (let visit = 0; visit < 3; visit++) {
      const used = [];
      for (let i = 0; i < rounds; i++) {
        const q = rhythm(rng, level, known, used);
        expect(new Set(q.options).size).toBe([2, 3, 4, 4][level]);
        expect(q.options).toContain(q.answer);
        used.push(q.answer);
        known |= 1 << rhythms.findIndex(r => r.id === q.answer);
      }
    }
    expect(known).toBe(4095);
  }));
});

describe('what the club keeps', () => {
  it('has four rows, and forgets anything it does not know', () => {
    expect(players).toHaveLength(4);
    expect(readBeach({ plays: [1] })).toEqual({ plays: [1, 0, 0, 0, 0, 0, 0] });
    expect(readBeach({ club: { games: [2, 'x'], rhythms: 4096, beat: [1, 2, 3], more: 1 } }).club).toEqual({ games: [2, 0, 0, 0, 0], rhythms: 0 });
    expect(readBeach({ club: { beat: [0, 0, 0, 0] } }).club.beat).toBe(undefined);
    expect(readBeach({ club: { beat: [17, 255, 0, 256] } }).club.beat).toBe(undefined);
    expect(readBeach({ club: { beat: [17, 255, 0, 85] } }).club.beat).toEqual([17, 255, 0, 85]);
  });
  it('keeps a beat through another game', () => {
    const p = {};
    keep(p, { beat: [17, 0, 0, 0] });
    played(p, 0);
    keep(p, { rhythms: 5 });
    expect(readClub(p)).toEqual({ games: [0, 0, 0, 0, 0], rhythms: 5, beat: [17, 0, 0, 0] });
    expect(p.beach.plays[0]).toBe(1);
  });
});
