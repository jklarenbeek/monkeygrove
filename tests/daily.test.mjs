// @vitest-environment happy-dom
import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Rng } from '../src/rng.js';
import { readStars, seasons, phases, routine, resting, islandDay } from '../src/seasons.js';
import { AmbientLife } from '../src/ambient.js';
import { NpcRoutine } from '../src/npc.js';
import { seasonalScene } from '../src/villages/season-art.js';
import { sculptor } from '../src/grove/sculptor.js';
import { finishRound, readTrail, setLevel } from '../src/math/trail.js';
import { invitation, dailyRound, nextPiece, tryPiece, amount, completeTask, awardStar } from '../src/villages/daily.js';
import { panels } from '../src/villages/panels.js';
import { story } from '../src/villages/story.js';
import { dailyLines } from '../src/villages/daily-lines.js';
import { narrator } from '../src/grove/words.js';

test('island dates change at 05:00 and count civil days across leap days, DST and year boundaries', () => {
  for (const [month, d] of [[0, 1], [1, 29], [2, 26], [9, 29]]) {
    const day = (date, h, m = 0) => islandDay(new Date(2028, month, date, h, m));
    assert.equal(day(d, 4, 59), day(d - 1, 22));
    assert.equal(day(d, 5), day(d, 4, 59) + 1);
    assert.equal(day(d + 1, 5), day(d, 5) + 1);
  }
});

test('one star per explorer and island day, no expiry, no farming previews or a clock rewind', () => {
  const p = {}, q = {};
  const guests = new Set();
  for (let day = 20600; day < 20608; day++) {
    for (const season of seasons) for (const phase of phases) {
      const visit = invitation(p, { season, phase, day });
      guests.add(visit.guest);
      assert.equal(awardStar(p, visit.day), season === 'spring' && phase === 'dawn');
      p.starTree = readStars(JSON.parse(JSON.stringify(p.starTree)));
    }
  }
  assert.equal(guests.size, 8);
  assert(!awardStar(p, 20600));
  assert(awardStar(p, 20900));
  assert.deepEqual(p.starTree, { stars: 9, last: 20900 });
  assert(awardStar(q, 20600));
  assert.equal(q.starTree.stars, 1);
  for (const bad of [null, [], { last: -1, stars: 4 }, { last: Infinity, stars: 5 }, { last: 10, stars: 0.1 }]) {
    assert.equal(readStars(bad), undefined);
  }
  assert.deepEqual(readStars({ ...q.starTree, names: ['surplus'] }), q.starTree);
});

test('a walking pet jumps under a finger and lands where it stood; asleep it only stirs', () => {
  const place = { size: { w: 6, d: 6 }, group: new T.Group(), markers: {}, worldPos: (x, z, lift = 0) => new T.Vector3(x, lift, z), cellAt: () => ({ walk: true, h: 0, ch: '.' }) };
  const actors = new AmbientLife(place, new Rng('spring'), { petCount: 1, pets: ['kitten'] }), [cat] = place.animals, { mesh } = cat;
  const at = mesh.position.clone(), run = (ms) => { let up = 0, tall = 0; for (let t = 0; t < ms; t += 20) { actors.update(20); up = Math.max(up, mesh.position.y - at.y); tall = Math.max(tall, mesh.scale.y / mesh.scale.x); } return { up, tall }; };
  assert.equal(cat.cheer(), true);
  assert.ok(run(700).up > .3);
  assert.deepEqual(mesh.position.toArray(), at.toArray());
  place.calm = true;
  assert.equal(cat.cheer(), true);
  assert.equal(run(700).up, 0);
  place.calm = false;
  place.routine = routine(new Date(), { season: 'summer', phase: 'night' });
  run(100);
  assert.equal(cat.cheer(), false);
  const { up, tall } = run(700);
  assert.ok(up === 0 && tall > .8 && tall < .95, `${up} ${tall}`);
  assert.ok(Math.abs(run(100).tall - .68) < .01);
});

test('the 16 schedules drive live wildlife and sleeping residents, with a quiet still pose', () => {
  const place = {
    size: { w: 6, d: 6 }, group: new T.Group(), markers: {},
    worldPos: (x, z) => new T.Vector3(x, 0, z),
    cellAt: () => ({ walk: true, h: 0, ch: '.' }),
  };
  const rng = new Rng('spring');
  const actors = new AmbientLife(place, rng, {
    bees: 1, butterflies: 2, birds: 1, petCount: 2, pets: ['turtle', 'owl'],
  });
  const lamp = { sprite: {}, update() {} };
  actors.fireflies.push(lamp);
  const home = { x: 2, z: 2 }, mesh = new T.Group();
  const npc = new NpcRoutine(place, mesh, { home, rng, tier: 'limited', entry: { id: 'bakery' } });
  for (const season of seasons) for (const phase of phases) {
    const now = place.routine = routine(new Date(), { season, phase });
    actors.update(1);
    npc.update(1);
    const light = phase === 'day' || phase === 'dawn';
    const warm = ['spring', 'summer'].includes(season);
    assert.equal(actors.bees[0].mesh.visible, light && warm);
    assert.equal(lamp.sprite.visible, !light && warm);
    assert.equal(actors.butterflies[0].mesh.visible, (phase === 'day' && season !== 'winter') || (season === 'spring' && phase === 'dawn'));
    assert.equal(actors.wanderers[0].mesh.rotation.x > 0, resting('turtle', now));
    assert.equal(actors.wanderers[1].mesh.rotation.x > 0, phase === 'day');
    assert.equal(mesh.rotation.x > 0, phase === 'night');
    assert.deepEqual(npc.pos, home);
  }
  assert.equal(actors.birds[0], null);
  place.routine = routine(new Date(), { season: 'spring', phase: 'dawn' });
  place.calm = true;
  actors.update(800);
  assert(!actors.bees[0].mesh.visible);
  assert.equal(actors.birds[0], null);
  place.calm = false;
  actors.update(450);
  assert(actors.birds[0]);
  place.routine = routine(new Date(), { season: 'summer', phase: 'night' });
  for (let i = 0; i < 50; i++) actors.update(500);
  assert(actors.birds[0].done && !actors.birds[0].mesh.parent);
});

function followHints(b) {
  for (let i = 0; i < 30 && !completeTask(b); i++) {
    const hint = nextPiece(b);
    if (hint === 'undo') assert(b.picks.pop() !== undefined);
    else assert(['move', 'pair'].includes(tryPiece(b, hint)), JSON.stringify(b));
  }
  assert(completeTask(b));
  assert.equal(nextPiece(b), 'check');
  if (b.id === 'mittens') {
    assert.equal(new Set(b.pairs).size, b.options.length);
    for (let i = 0; i < b.pairs.length; i += 2) {
      assert.equal(b.options[b.pairs[i]] + b.options[b.pairs[i + 1]], b.goal);
    }
  } else if (b.unit) assert.deepEqual(b.picks.map((i) => b.options[i]), b.unit.slice(0, 2));
  else assert.equal(amount(b), b.goal);
}

test('every job has a real solution from the start and after mistakes across a leap year and three levels', () => {
  const rng = new Rng('mistakes');
  for (const season of seasons) for (const level of [0, 1, 2]) for (let day = 21000; day < 21366; day++) {
    const visit = invitation({}, { season, phase: 'day', day });
    const { value: b } = dailyRound({}, visit, level);
    assert(!completeTask(b));
    assert.equal(tryPiece(b, -1), undefined);
    assert.equal(tryPiece(b, 10), undefined);
    followHints(structuredClone(b));
    for (let i = 0; i < 8; i++) tryPiece(b, rng.int(0, b.options.length - 1));
    followHints(b);
  }
});

test('each season has an independent adaptive ledger, three bilingual chapters and no forced waits', () => {
  const profile = {}, say = narrator(dailyLines);
  for (const season of seasons) {
    for (let round = 0; round < 8; round++) {
      const now = { season, phase: 'night', day: 20990 };
      const visit = invitation(profile, now);
      const { id, chapter } = visit;
      assert.equal(chapter, round % 3);
      for (const lang of ['nl', 'en']) {
        assert(say(id + chapter, lang).length > 15);
        assert(say(id + 'Win' + chapter, lang).length > 15);
      }
      const { attempt, value } = dailyRound(profile, visit, 1);
      assert.deepEqual(dailyRound(profile, visit, 1), { attempt, value });
      assert.notEqual(attempt.key, profile.trail?.[id]?.recent[0]);
      followHints(value);
      if (round === 2) assert.equal(attempt.level, 2);
      attempt.helped = round === 2 || round === 3;
      finishRound(profile, attempt);
      finishRound(profile, attempt);
      profile.trail = readTrail(profile.trail);
      assert.equal(profile.trail[id].done, round + 1);
      if (round === 3) assert.equal(profile.trail[id].level, 1);
    }
  }
  assert.equal(Object.keys(profile.trail).length, 4);
  setLevel(profile, 0);
  for (const row of Object.values(profile.trail)) {
    assert.equal(row.level, 0);
    assert.equal(row.solo, 6);
    assert(row.recent.length <= 6);
  }
});

test('all eight daily surprises work without motion and reuse the same meshes across repeated taps', () => {
  const say = narrator(dailyLines);
  for (let day = 20600; day < 20608; day++) {
    const visit = invitation({}, { season: 'spring', phase: 'day', day });
    const scene = new T.Scene(), art = sculptor();
    const gift = seasonalScene(art, scene, { visit, profile: { starTree: { stars: 9 } }, mode: 'gift' });
    const first = scene.children.slice();
    const hidden = first.filter((o) => !o.visible);
    assert.equal(hidden.length, 1);
    for (const lang of ['en', 'nl']) assert(say('trick' + visit.guest, lang).length > 8);
    for (let tap = 0; tap < 20; tap++) {
      gift.dance(0);
      gift.animate(.016, 0, true);
      assert(hidden[0].visible);
      assert.equal(scene.children.length, first.length);
    }
    const before = hidden[0].position.clone();
    gift.animate(1, 0, true);
    assert(hidden[0].position.equals(before));
    art.dispose();
  }
});

const words = narrator({ ...story, ...dailyLines });
function winterPanel(task, lang, state = {}) {
  const view = panels.task({ task, say: (id, vars) => words(id, lang, vars), ...state });
  assert.doesNotMatch(view.top + view.note + view.spoken, /undefined|NaN|\{\w+\}/);
  assert.doesNotMatch(view.spoken, /[+=✓★]/);
  return view;
}

test('winter pairs explain the held number, either miss and a correction without changing the picks', () => {
  const task = { id: 'mittens', goal: 17, options: [6, 3, 14, 5, 12, 11], picks: [], pairs: [] };
  const show = state => winterPanel(task, 'nl', state);
  assert.match(show().top, /Tik op twee getallen die samen 17 zijn/);
  assert.match(show({ help: true }).note, /gele rand/);
  assert.equal(tryPiece(task, 0), 'move');
  assert.equal(tryPiece(task, 5), 'pair');
  assert.match(show().note, /6 \+ 11 = 17.+1 van de 3/);
  assert.equal(tryPiece(task, 0), undefined);
  tryPiece(task, 2);
  assert.equal(show().note, '14 + ? = 17');
  assert.match(show().spoken, /Je hebt 14.+17/);
  assert.equal(tryPiece(task, 4), 'miss');
  const miss = show({ missed: true, last: 4 });
  assert.match(miss.note, /14 \+ 12 = 26.+kleiner dan 12/);
  assert.match(miss.spoken, /14 plus 12 is 26/);
  assert.match(show({ help: true }).note, /Tel van 14 door tot 17/);
  assert.deepEqual(task.picks, [2]);
  assert.equal(nextPiece(task), 1);
  assert.equal(tryPiece(task, 2), 'move');
  assert.deepEqual(task.picks, []);
  assert.match(show().top, /Tik op twee getallen/);
  tryPiece(task, 1);
  assert.equal(tryPiece(task, 3), 'miss');
  assert.match(show({ missed: true, last: 3 }).note, /3 \+ 5 = 8.+groter dan 5/);
  assert.equal(tryPiece(task, 2), 'pair');
  assert.match(show().spoken, /3 plus 14 is 17/);
  tryPiece(task, 3);
  assert.equal(tryPiece(task, 4), 'pair');
  assert(completeTask(task));
});

test('both languages use the current target and first pick for every winter difficulty', () => {
  for (const level of [0, 1, 2]) for (const day of [20799, 20800, 20801]) {
    const { value: b } = dailyRound({}, { id: 'mittens', day }, level);
    for (const lang of ['nl', 'en']) {
      assert(winterPanel(b, lang).top.includes(String(b.goal)));
      for (let i = 0; i < b.options.length; i++) {
        tryPiece(b, i);
        const { note, spoken } = winterPanel(b, lang, { help: true });
        assert(note.includes(`${b.options[i]} + ? = ${b.goal}`));
        assert(spoken.includes(String(b.options[i])) && spoken.includes(String(b.goal)));
        assert.match(spoken, lang === 'nl' ? /Hoeveel stapjes/ : /How many steps/);
        tryPiece(b, i);
      }
    }
  }
});
