import { test } from 'vitest';
import assert from 'node:assert/strict';
import { themes } from '../src/music/themes.js';
import { playStep } from '../src/music/score.js';
import { phases, seasons, weatherTypes } from '../src/seasons.js';

const record = (song, sky, loops = 0) => {
  const events = [];
  const sound = (...args) => { events.push(args); };
  const tr = { loops, band: { note: sound, brush: sound, knock: sound } };
  let t = 0;
  for (let i = 0; i < 32; i++) t += playStep(tr, song, i, t, sky);
  assert.ok(t > 6 && t < 18);
  assert.ok(events.length && events.length < 190);
  return JSON.stringify(events);
};

test('seventeen distinct scores have four full bars and bounded parts', () => {
  assert.equal(new Set(Object.values(themes).map(s => JSON.stringify(s.line))).size, 17);
  for (const song of Object.values(themes)) {
    assert.equal(song.line.length, 4);
    for (const line of song.line) {
      assert.equal(line.length, 8);
      assert(line.every(n => [-1, 0].includes(n) || n >= 55 && n <= 86));
    }
    const climates = new Set();
    for (const season of seasons) for (const phase of phases) for (const weather of weatherTypes) {
      climates.add(record(song, { phase, season, weather }));
    }
    assert.equal(climates.size, seasons.length * phases.length * weatherTypes.length);
    assert.equal(new Set([0, 1, 2, 3].map(i => record(song, {}, i))).size, 4);
  }
});

test('a change in tempo waits for the next bar', () => {
  const sound = () => {};
  const tr = { loops: 0, band: { note: sound, brush: sound, knock: sound } };
  const tempo = (i, phase) => playStep(tr, themes.coast, i, 0, { phase });
  const daytime = tempo(0, 'day');
  assert.equal(tempo(7, 'night'), daytime);
  assert.ok(tempo(8, 'night') > daytime);
});
