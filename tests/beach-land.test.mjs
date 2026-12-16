import { describe, expect, it } from 'vitest';
import { archipelago as islands, readGrove } from '../src/atlas/grove.js';
import { bridge, houses, strand, tune } from '../src/atlas/strand.js';
import { buskers } from '../src/atlas/buskers.js';
import { TEMPLATES, parseLayout } from '../src/chamber/index.js';
import { applyIslandRows, BUILDS } from '../src/island.js';
import { district, join } from '../src/town/life.js';
import { readTown, starter } from '../src/town/plan.js';
import { saveCoast } from '../src/town/hex.js';
import { mixer } from '../src/music/beach/mixer.js';
import { songs } from '../src/music/beach/songs.js';

const lit = () => {
  const p = { bananas: 0, town: { ...readTown(), districts: [starter(0)], current: 0 }, groveLand: readGrove() };
  for (const move of [[10, 0, 0], [5, 1, 0], [13, 2, 5], [11, 0, 0]]) expect(saveCoast(p, p.town, p.coasts, move, () => true)).toBe(true);
  return district(p);
};
const builds = [[], ['westbridge'], ['bridge'], BUILDS.map(b => b.id)];
const towns = () => [null, { index: 0 }, lit()];

describe('the land of Music Beach', () => {
  it('keeps every cell of the old island, with and without a town and a coast', () => {
    expect(lit().coast).toBeTruthy();
    for (const built of builds) for (const d of towns()) {
      const base = islands(applyIslandRows(TEMPLATES.hub[0], built));
      const old = join(base, d),
        now = join(strand(base), d);
      old.forEach((row, z) => [...row].forEach((ch, x) => {
        const bridged = x === bridge.x && z > bridge.edge && z < bridge.to;
        if (!bridged) expect(now[z][x], `${x},${z}`).toBe(ch);
        else expect(ch, `water under the bridge at ${z}`).toBe('#');
      }));
      expect(new Set(now.map(row => row.length)).size).toBe(1);
    }
  });

  it('can be walked from the start to every door', () => {
    for (const built of builds) for (const d of towns()) {
      const { cells, markers } = parseLayout(join(strand(islands(applyIslandRows(TEMPLATES.hub[0], built))), d));
      const queue = [...markers.P], seen = new Set();
      for (const { x, z } of queue) {
        if (seen.has(x + ',' + z)) continue;
        seen.add(x + ',' + z);
        for (const [a, b] of [[x - 1, z], [x + 1, z], [x, z + 1], [x, z - 1]]) {
          const c = cells[b]?.[a];
          if (c?.walk && Math.abs(c.h - cells[z][x].h) <= 1) queue.push({ x: a, z: b });
        }
      }
      for (const h of houses) expect(seen.has(h.x + ',' + h.z), h.id).toBe(true);
      for (const b of buskers) expect(seen.has(b.x + ',' + (b.z - 1)), b.id).toBe(true);
    }
  });
});

describe('the tunes of Music Beach', () => {
  it('gives every song of the band a house or an animal on the sand', () => {
    expect([...houses, ...buskers].map(h => h.id).sort()).toEqual(songs.map(s => s.id).sort());
  });
  it('plays the song of an animal next to it, and never lets it stand in a doorway', () => {
    for (const b of buskers) for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1]]) expect(tune({ x: b.x + dx, z: b.z + dz })).toBe('beach:' + b.id);
    for (const h of houses) for (const b of buskers) expect(Math.hypot(h.x - b.x, h.z - b.z)).toBeGreaterThan(2.6);
  });
  it('plays the song of the house in front of its door', () => {
    // The club plays the beat that was kept there, on the song of the crab.
    for (const h of houses) expect(tune(h)).toBe(h.id === 'crab' ? 'beach:club' : 'beach:' + h.id);
  });
  it('is silent on the old island and beside the bridge', () => {
    expect(tune({ x: 19, z: bridge.edge })).toBe(null);
    expect(tune({ x: 18, z: 33 })).toBe(null);
    expect(tune({ x: 19, z: 33 })).toBe('beach:crab');
  });
});

it('follows a child who runs past all houses, and ends with the last song', () => {
  const song = id => songs.find(s => s.id === id);
  const desk = mixer({ seed: 3, home: song('crab') });
  for (let i = 0; i < 6; i++) desk.bar();
  for (const h of houses.slice(1)) {
    desk.go(song(h.id));
    expect(desk.bar().notes.length).toBeGreaterThan(0);
  }
  for (let i = 0; i < 8; i++) desk.bar();
  expect(desk.song.id).toBe('coconut');
  expect(desk.next).toBe(null);
});
