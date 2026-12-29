// @vitest-environment happy-dom
// Real-DOM coverage of the music-stage panels: render each song panel, click through it,
// and assert it submits the exact action the engine grades (gradeStageRound). Mirrors
// tests/business-panels.dom.test.mjs — the DOM layer the source-based tests can't reach.
import { test, beforeEach, vi } from 'vitest';
import assert from 'node:assert/strict';
import { setLang } from '../src/i18n.js';
import {
  showStageSongs, showStageEcho, showStageCount, showStageBeat, showStagePrize,
} from '../src/screens/stage.js';

const host = () => document.getElementById('screens');
const q = (sel) => host().querySelector(sel);
const qa = (sel) => [...host().querySelectorAll(sel)];

beforeEach(() => {
  document.body.innerHTML = '<div id="screens"></div>';
  setLang('en');
});

test('song menu: playable songs are tappable, locked songs show their grade', () => {
  let played = null;
  let exited = false;
  showStageSongs({
    songs: [
      { id: 'echo', titleKey: 'stage.song.echo', face: '🎵', unlocked: true, unlocksStage: 'grade_1' },
      { id: 'beat', titleKey: 'stage.song.beat', face: '🥁', unlocked: false, unlocksStage: 'grade_5' },
    ],
    gradeLabel: (stageId) => stageId,
    onPlay: (id) => { played = id; },
    onExit: () => { exited = true; },
  });
  assert.ok(q('[data-song="echo"]'), 'the unlocked song has a Play button');
  assert.equal(q('[data-song="beat"]'), null, 'the locked song has no Play button');
  assert.equal(qa('.stage-picture path').length > 0, true, 'every song shows its instrument');
  assert.ok(host().textContent.includes('grade_5'), 'the locked song shows the grade it unlocks in');

  q('[data-song="echo"]').click();
  assert.equal(played, 'echo');
  q('#stage-close').click();
  assert.equal(exited, true);
});

test('Kiki offers the story separately from graded songs and identifies the current screen', () => {
  const story = vi.fn();
  const play = vi.fn();
  setLang('nl');
  showStageSongs({ songs: [], onStory: story, onPlay: play });
  const button = q('#stage-story');
  assert.match(button.textContent, /De zevende stem/);
  const menu = q('.screen');
  button.click();
  assert.equal(story.mock.calls[0][0], menu);
  assert.equal(play.mock.calls.length, 0);
  showStageSongs({ songs: [] });
  assert.equal(menu.isConnected, false);
  assert.equal(q('#stage-story'), null);
});

test('echo: tapping the pads builds the sequence and submits {sequence}', () => {
  let submitted = null;
  showStageEcho({
    round: { mode: 'echo', sequence: [0, 2, 1], length: 3 },
    onNote: () => {},
    onSubmit: (a) => { submitted = a; return { correct: true }; },
    onClose: () => {},
  });
  assert.equal(qa('.stage-pad').length, 4, 'four coloured pads');
  q('[data-pad="0"]').click();
  q('[data-pad="2"]').click();
  q('[data-pad="1"]').click();
  assert.equal(q('#stage-echo-count').textContent, '3', 'the tap count updates');
  assert.equal(qa('.stage-beads .on').length, 3, 'a bead for each tap');
  q('#stage-done').click();
  assert.deepEqual(submitted, { sequence: [0, 2, 1] });
});

test('counting: tapping beats toggles them and submits the chosen {beats}', () => {
  let submitted = null;
  showStageCount({
    round: { mode: 'count', step: 3, beats: 9, targets: [3, 6, 9] },
    onNote: () => {},
    onSubmit: (a) => { submitted = a; return { correct: true }; },
    onClose: () => {},
  });
  assert.equal(qa('.stage-beat').length, 9, 'a button per beat 1..9');
  for (const n of [3, 6, 9]) q(`[data-beat="${n}"]`).click();
  q('[data-beat="6"]').click(); // toggle 6 back off
  q('[data-beat="6"]').click(); // and on again
  q('#stage-done').click();
  assert.deepEqual(submitted.beats.sort((a, b) => a - b), [3, 6, 9]);
});

test('beat bar: tapping notes fills the bar and submits the chosen {tiles}', () => {
  let submitted = null;
  showStageBeat({
    round: { mode: 'beat', target: 24, tiles: ['half', 'quarter'], answer: ['half', 'quarter', 'quarter'] },
    onNote: () => {},
    onSubmit: (a) => { submitted = a; return { correct: true }; },
    onClose: () => {},
  });
  q('[data-note="half"]').click();
  q('[data-note="half"]').click();
  assert.equal(q('#stage-beat-total').textContent, '1 whole', 'the running total shows one whole');
  assert.deepEqual(qa('.stage-bar i').map(i => [i.textContent, i.style.width]), [['1/2', '50%'], ['1/2', '50%']], 'each note is as long as it sounds');
  q('#stage-done').click();
  assert.deepEqual(submitted, { tiles: ['half', 'half'] });
});

test('a wrong answer keeps the panel open and reveals a hint', () => {
  showStageBeat({
    round: { mode: 'beat', target: 24, tiles: ['half', 'quarter'], answer: ['half', 'half'] },
    onNote: () => {},
    onSubmit: () => ({ correct: false }), // engine says wrong
    onClose: () => {},
  });
  q('[data-note="quarter"]').click();
  q('#stage-done').click();
  const fb = q('#stage-feedback');
  assert.equal(fb.hidden, false, 'feedback area is revealed');
  assert.ok(fb.textContent.trim().length, 'a hint message is shown');
  assert.ok(q('#stage-done'), 'the panel stays open for another try');
});

test('a half sounds twice as long as a quarter and leaving cancels the rest', () => {
  vi.useFakeTimers();
  try {
    const beats = [];
    showStageBeat({
      round: { mode: 'beat', target: 24, tiles: ['half', 'quarter'] },
      onBeat: units => { beats.push(units); },
      onClose: () => { host().replaceChildren(); },
    });
    for (const id of ['half', 'quarter', 'quarter']) q('[data-note="' + id + '"]').click();
    assert.deepEqual(beats, [12, 6, 6]);
    beats.length = 0;
    q('#stage-listen').click();
    vi.advanceTimersByTime(1199);
    assert.deepEqual(beats, [12]);
    vi.advanceTimersByTime(1);
    assert.deepEqual(beats, [12, 6]);
    q('#scr-back').click();
    vi.runAllTimers();
    assert.deepEqual(beats, [12, 6]);
  } finally { vi.useRealTimers(); }
});

test('after a song Kiki cheers, the prize reads as one line and every button works', () => {
  const log = [], on = name => () => log.push(name);
  showStagePrize({ prize: '🍌 +12 · 🌱 New seed: Daisy · 💧 +1', onNext: on('next'), onFilm: on('film'), onGarden: on('garden'), onMenu: on('menu') });
  assert.equal(q('#stage-prize').textContent.replaceAll('\u00a0', ' '), '🍌 +12 · 🌱 New seed: Daisy · 💧 +1');
  assert.ok(q('.cheer-friend .figure path'));
  // On a phone on its side the first and last block of this screen are hidden: they must be empty.
  const blocks = [...host().querySelector('.result-screen').children];
  assert.deepEqual([blocks[0].textContent, blocks.at(-1).textContent], ['', '']);
  for (const id of ['next', 'film', 'garden', 'menu']) q('#stage-' + id).click();
  assert.deepEqual(log, ['next', 'film', 'garden', 'menu']);
});
