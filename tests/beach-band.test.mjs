// The beach band on paper: every song, also the ones it writes itself, must fit its chords,
// its instruments and its rhythm. The Funny Crab stays the song that was chosen as the main tune.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { songs } from '../src/music/beach/songs.js';
import { player, plan } from '../src/music/beach/player.js';
import { compose } from '../src/music/beach/composer.js';
import { mixer, span } from '../src/music/beach/mixer.js';
import { chord, pc } from '../src/music/beach/theory.js';
import { grooves } from '../src/music/beach/grooves.js';
import { weathered } from '../src/music/beach/sky.js';

const crab = JSON.parse(readFileSync(new URL('./fixtures/funny-crab.json', import.meta.url)));
const set = ['tune', 'solo', 'trade'];
const written = Array.from({ length: 300 }, (_, i) => compose(i + 1));
const all = [...songs, ...written];
const song = id => songs.find(s => s.id === id);
const melodic = ['pan', 'flute', 'trumpet', 'melodica', 'marimba'];

describe('The Funny Crab', () => {
  it('keeps the tune, the chords and the order of players', () => {
    crab.forEach(([chords, part, lead, line], k) => {
      const bar = plan(songs[0], k, set);
      expect([bar.chords, bar.part, bar.lead, bar.part === 'tune' ? bar.line.join(' ') : null], 'bar ' + k).toEqual([chords, part, lead, line]);
    });
  });

  it('keeps its rhythm section', () => {
    const p = player(songs[0], { seed: 5 }), fifth = n => n > 43 ? n - 5 : n + 7;
    const steps = list => list.map(e => Math.round(e.at * 2 - (Math.round(e.at) % 2 ? .1 : 0)) / 2).sort((a, b) => a - b);
    for (let k = 0; k < 100; k++) {
      const notes = p.bar(k), who = id => notes.filter(e => e.who === id), odd = k % 2;
      if (k < 4) continue;
      const [a, b = a] = plan(songs[0], k, set).chords.split(' ').map(c => p.look(c).bass);
      const next = p.look(plan(songs[0], Math.min(99, k + 1), set).chords.split(' ')[0]).bass;
      expect(steps(who('kick'))).toEqual([0, 3, 4, 7]);
      expect(steps(who('rim'))).toEqual(odd ? [2, 5] : [0, 3, 6]);
      const bass = who('bass').sort((x, y) => x.at - y.at).map(e => e.n), last = bass.pop();
      expect(bass).toEqual(a === b ? [a, fifth(a), fifth(a)] : [a, b]);
      expect(odd ? Math.abs(last - next) : last).toBe(odd ? 1 : b);
    }
  });
});

describe('the song book and the composer', () => {
  it('fits every tune to its bars, chords and range', () => {
    let strong = 0, good = 0;
    for (const s of all) for (const [id, part] of Object.entries(s.parts)) {
      expect([part.chords.length, part.line.length]).toEqual([8, 8]);
      let last = null;
      part.line.forEach((row, b) => {
        const here = part.chords[b].split(' ').map(x => chord(x, s.key, s.minor));
        expect(row).toHaveLength(8);
        expect(row[0]).not.toBe(0);
        row.forEach((n, x) => {
          if (n <= 0) return;
          const c = here[x > 3 ? here.length - 1 : 0];
          if (!c.scale.includes(pc(n))) throw new Error(`${s.id} ${id}${b + 1}: ${n} is not in ${c.name}`);
          if (x % 4 === 0) { strong++; good += c.tones.includes(pc(n)); }
          if (n < 60 || n > 91 || (last && Math.abs(n - last) > 12)) throw new Error(`${s.id} ${id}${b + 1}: ${last} to ${n}`);
          last = n;
        });
      });
    }
    expect(good / strong).toBeGreaterThan(.9);
  });

  it('keeps solos, second voices and the bass with the chord', () => {
    for (const s of all.slice(0, 60)) {
      const p = player(s, { seed: 5 });
      for (let k = 0; k < p.length; k++) {
        const here = p.plan(k).chords.split(' ').map(p.look);
        const next = p.plan(Math.min(k + 1, p.length - 1)).chords.split(' ').map(p.look)[0];
        for (const e of p.bar(k)) {
          const tell = `${s.id} bar ${k} ${JSON.stringify(e)}`;
          if (!(e.at >= 0 && e.at < 8.3 && e.v > 0 && e.v < 1.01)) throw new Error(tell);
          if (melodic.includes(e.who) && (e.n < 55 || e.n > 93 || !here.some(c => c.scale.includes(pc(e.n))))) throw new Error(tell);
          if (e.who !== 'bass') continue;
          const steps = [...here.flatMap(c => [...c.tones, pc(c.root + 7)]), next.root];
          // The last note of a bar may step into the next chord.
          if (e.n < 33 || e.n > 59 || (e.at < 5.9 && !steps.includes(pc(e.n)))) throw new Error(tell);
        }
      }
    }
  });

  it('writes the same song for the same number, and many different ones', () => {
    expect(compose(12)).toEqual(compose(12));
    const tunes = new Set(written.map(s => JSON.stringify(s.parts.A.line.map(r => r.map(n => n > 0 ? n - s.key : n)))));
    expect(tunes.size).toBeGreaterThan(285);
  });

  it('gives every rhythm two full bars', () => {
    for (const g of Object.values(grooves)) for (const row of [g.comp.hits, g.second?.hits, ...Object.values(g.drums), ...Object.values(g.more)]) {
      if (row) expect(row.split('|').map(r => [8, 16].includes(r.length))).toEqual([true, true]);
    }
  });
});

describe('the mixer', () => {
  it('stays with one song in the Crab Club for as long as a child needs, and wanders on afterwards', () => {
    for (const s of songs) {
      const m = mixer({ home: s });
      m.hold(true);
      for (let i = 0; i < 400; i++) {
        const bar = m.bar();
        expect(bar.song).toBe(s);
        expect(bar.chords?.length, 'the floor can follow the chords').toBeGreaterThan(0);
      }
      m.hold(false);
      const heard = new Set();
      for (let i = 0; i < 250; i++) heard.add(m.bar().song);
      expect(heard.size).toBeGreaterThan(1);
    }
  });
  const run = (m, until, most = 400) => { let n = 0; while (!until(m.bar()) && n < most) n++; return n; };

  it('plays for hours without a silent bar or the same rhythm twice in a row', () => {
    const m = mixer({ seed: 3 }), list = [];
    let time = 0;
    for (let i = 0; i < 6000; i++) {
      const bar = m.bar();
      expect(bar.notes.length).toBeGreaterThan(0);
      time += span(bar);
      if (bar.part === 'intro' && bar.song !== list.at(-1)) {
        if (list.length) expect(bar.song.style).not.toBe(list.at(-1).style);
        list.push(bar.song);
      }
    }
    expect(time).toBeGreaterThan(2 * 3600);
    for (const s of songs) expect(list, s.title).toContain(s);
    for (let i = 3; i < list.length; i++) expect(list.slice(i - 3, i)).not.toContain(list[i]);
  });

  it('turns to the song of a place within three bars, with a sliding tempo', () => {
    const m = mixer({ home: song('crab') });
    for (let i = 0; i < 13; i++) m.bar();
    m.go(song('hammock'));
    const a = m.bar(), b = m.bar(), c = m.bar();
    expect([a.part, b.part, c.part, c.song.id]).toEqual(['crossing', 'crossing', 'intro', 'hammock']);
    expect(a.from).toBeCloseTo(30 / 132);
    expect(a.to).toBeCloseTo(b.from);
    expect(b.to).toBeCloseTo(30 / 142, 3);
  });

  it('stays with the song when you turn back in time, and follows when you do not', () => {
    const m = mixer({ home: song('crab') });
    for (let i = 0; i < 9; i++) m.bar();
    m.go(song('mango'));
    m.go(song('crab'));
    expect(m.bar()).toMatchObject({ part: 'tune', song: song('crab') });
    // Halfway the crossing to Mango Market the explorer walks on to the pier, and then home.
    m.go(song('mango'));
    expect(m.bar().part).toBe('crossing');
    m.go(song('pier'));
    expect(run(m, x => x.part === 'intro' && x.song === song('pier'))).toBeLessThan(5);
    m.go(song('crab'));
    expect(run(m, x => x.part === 'intro' && x.song === song('crab'))).toBeLessThan(4);
  });

  it('returns to the song of the place after every other song', () => {
    const m = mixer({ seed: 5, home: song('crab') }), list = [];
    for (let i = 0; i < 1500; i++) {
      const bar = m.bar();
      if (bar.part === 'intro' && bar.song !== list.at(-1)) list.push(bar.song);
    }
    expect(list.length).toBeGreaterThan(8);
    list.forEach((s, i) => expect(s === song('crab')).toBe(i % 2 === 0));
  });

  it('plays a bar of the explorer at the end of a phrase', () => {
    const own = [72, 74, -1, 76, 0, 79, 81, 0], m = mixer({ home: song('crab') });
    const mine = (s, p) => s === song('crab') && p.part === 'tune' && p.i === 7 ? own : null;
    for (let i = 0; i < 11; i++) m.bar(mine);
    const lead = m.bar(mine).notes.filter(e => e.tune).sort((a, b) => a.at - b.at).map(e => e.n);
    expect(lead).toEqual([72, 74, 76, 79, 81]);
  });

  it('plays slower and softer at night, and adds a voice of the season', () => {
    const m = mixer({ home: song('crab') });
    for (let i = 0; i < 4; i++) m.bar();
    const day = m.bar(), night = weathered(day, { phase: 'night', weather: 'clear', season: 'winter' });
    const kick = bar => bar.notes.find(e => e.who === 'kick').v;
    expect(night.from).toBeGreaterThan(day.from);
    expect(kick(night)).toBeLessThan(kick(day));
    expect(night.notes.filter(e => e.who === 'bell' && e.n)).toHaveLength(1);
    expect(weathered(day, { phase: 'day', weather: 'clear', season: 'summer' }).notes).toEqual(day.notes);
  });
});
