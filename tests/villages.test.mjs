import { test } from 'vitest';
import assert from 'node:assert/strict';
import { TEMPLATES, parseLayout } from '../src/chamber/index.js';
import { saveVillageWin, villageRound } from '../src/villages/rounds.js';
import { archipelago, readGrove } from '../src/atlas/grove.js';
import { applyIslandRows, BUILDS } from '../src/island.js';
import { mission, signals } from '../src/villages/moon.js';
import { dailyRound, jobs } from '../src/villages/daily.js';
import { counterRound } from '../src/villages/counter.js';
import { shoppingRound } from '../src/villages/groceries.js';
import { route, steer, glide } from '../src/villages/airmail.js';
import { games, solved, move, suggest, opposite, weight } from '../src/villages/boards.js';
import { quiz, choose, barModel } from '../src/villages/quiz.js';
import { celebrationGame, celebrateWith, nextNote } from '../src/villages/cove.js';
import { reading, sentences, reflection } from '../src/villages/reading.js';
import { mail } from '../src/villages/letters.js';
import { clues } from '../src/villages/riddles.js';
import { story } from '../src/villages/story.js';
import { narrator } from '../src/grove/words.js';
import { yard, tend, paint } from '../src/villages/atlas.js';
import { villages, cottages, activities, gifts, readPost, allFound, countAt, complete } from '../src/villages/atlas.js';

test('walking from spawn reaches every village, even avoiding decorations, shops, portals and friends', () => {
  for (const built of [[], BUILDS.map((b) => b.id)]) {
    const { cells, markers } = parseLayout(archipelago(applyIslandRows(TEMPLATES.hub[0], built)));
    assert.equal(markers.H.length, 9);
    assert.equal(markers.Q.length, 3);
    const queue = [markers.P[0]];
    const reach = new Set();
    while (queue.length) {
      const { x, z } = queue.shift();
      if (reach.has(cells[z][x])) continue;
      reach.add(cells[z][x]);
      for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        const c = cells[z + dz]?.[x + dx];
        if (c?.walk && '.,12LV'.includes(c.ch) && Math.abs(c.h - cells[z][x].h) <= 1) queue.push({ x: x + dx, z: z + dz });
      }
    }
    for (const { x, z } of villages) {
      assert(reach.has(cells[z][x + 1]));
      assert.equal(cells[z][x].ch, 'Q');
      for (const [dx, dz] of cottages) {
        assert.equal(cells[z + dz][x + dx].ch, 'H');
        assert.equal(cells[z + dz][x + dx].walk, false);
        assert(reach.has(cells[z + dz + 1][x + dx]));
      }
    }
  }
});

test('each of the six village orders opens the ending once all nine different tasks are done', () => {
  for (const a of villages) for (const b of villages) {
    if (a === b) continue;
    const c = villages.find((v) => v !== a && v !== b);
    const post = readPost();
    for (const town of [a, b, c]) {
      for (const kind of activities) {
        assert(!allFound(post));
        assert(complete(post, town.id, kind));
        assert(!complete(post, town.id, kind));
      }
      assert.equal(countAt(post, town.id), 3);
    }
    assert(allFound(post));
    for (const gift of gifts) assert.equal(readPost({ ...post, gift }).gift, gift);
    assert.deepEqual(readPost(JSON.parse(JSON.stringify(post))), post);
  }
});

test('the post book accepts only finite progress and a valid earned ending', () => {
  const blank = readPost();
  for (const value of [null, 4, 'text', { plays: Array(9).fill(-1), level: 2 },
    { plays: Array(9).fill(1), level: 3 }, { ...blank, name: '<tag>', gift: 'song' }]) {
    assert.deepEqual(readPost(value), blank);
  }
  assert(!complete(blank, 'other', 'game'));
  assert(!complete(blank, 'mill', 'other'));
  assert.deepEqual(blank, readPost());
});

test('gardening stays independent of puzzle choices, preserves each plot, and cannot edit the neighbours', () => {
  const post = readPost();
  const plot = yard(post, 'mill');
  assert(tend(plot, 'roof'));
  assert.notEqual(paint(villages[0], plot).roof, villages[0].roof);
  for (let i = 0; i < 4; i++) assert(tend(plot, 'water'));
  assert.equal(tend(plot, 'water'), false);
  assert.deepEqual(readPost(JSON.parse(JSON.stringify(post))), post);
  assert.equal(yard(post, 'bloom').water, 0);
  assert.equal(tend(plot, 'seed'), true);
  assert.equal(plot.water, 0);
  assert.equal(plot.crop, 1);
  assert(!allFound(post));
  const corrupted = readPost({ ...post, yards: [{ roof: 'blue', water: 55, crop: -1 }] });
  assert.deepEqual(corrupted.yards, readPost().yards);
});

for (const level of [0, 1, 2]) {
  test('all three games have a legal route from every board state, level ' + level, () => {
    for (let round = 0; round < 12; round++) for (const [id, make] of Object.entries(games)) {
      const start = make(level, round);
      assert(!solved(start));
      const max = { mill: 7, bloom: 16, cape: 512 }[id];
      for (let state = 0; state < max; state++) {
        const board = { ...start, [id === 'mill' ? 'pos' : 'selected']: state };
        const before = { ...board };
        const hint = suggest(board);
        assert.deepEqual(board, before);
        assert.equal(hint === null, solved(board));
        assert(!move(board, -1) && !move(board, 49) && !move(board, 1.5));
        for (let n = 0; n < 10 && !solved(board); n++) assert(move(board, suggest(board)));
        assert(solved(board));
        assert(!move(board, 0));
        if (id === 'mill') assert.equal(board.pads[board.pos], board.pads[board.target]);
        if (id === 'bloom') assert.equal(weight(board), board.goal);
        if (id === 'cape') for (let i = 0; i < 9; i++) {
          assert.equal(!!(board.left & (1 << i)), !!(board.selected & (1 << opposite(i))));
        }
      }
    }
  });
}

const tell = narrator({ ...mail, ...clues, ...story, ...reading });
function checkProblem(q, lang) {
  const question = tell(q.id, lang, q.vars);
  assert(!/undefined|NaN|[{}<>]/.test(question), question);
  for (const stage of q.stages) {
    assert.equal(stage.options.length, stage.meaning ? 2 : 3, q.id);
    assert.equal(new Set(stage.options).size, stage.options.length, q.id);
    assert(stage.options.includes(stage.answer));
    assert(tell(stage.hint, lang).length > 0);
    const index = q.index;
    for (const [i, option] of stage.options.entries()) {
      if (stage.answer === option) continue;
      assert(!choose(q, i));
      assert.equal(q.index, index);
    }
    assert(!choose(q, -1));
    assert(choose(q, stage.options.indexOf(stage.answer)));
  }
  assert(!choose(q, 0));
}

test('all original letters support choosing a sum then solving it in either language', () => {
  const ids = new Set();
  for (const { id } of villages) for (const level of [0, 1, 2]) for (let round = 0; round < 50; round++) {
    const q = quiz('letter', id, level, round);
    ids.add(q.id);
    assert.deepEqual(q, quiz('letter', id, level, round));
    const { a, b, c } = q.vars;
    const expected = {
      boats: a + b, ducks: a - b, gap: a - b, passengers: a * b, tickets: c - a * b, trail: a - b - c,
      seeds: a + b, pears: a - b, flowers: a - b, moreFlowers: a + b, berries: a / b, boxes: a * b - c, buns: (a - b) / c,
      stars: a - b, shells: a + b, stamps: a + b, candles: a + b, minutes: a - 15, ribbon: a - c * b,
    };
    assert.equal(q.stages.at(-1).answer, expected[q.id], q.id);
    assert.equal(q.stages.length, q.steps.length * 2 + 1);
    assert(q.stages[0].meaning);
    for (const lang of ['nl', 'en']) {
      const say = (key, vars) => tell(key, lang, vars);
      const lines = sentences(say(q.id, q.vars));
      assert(lines.length > 1 && lines.at(-1).endsWith('?'));
      assert.equal(lines.join(' '), say(q.id, q.vars));
      if (q.id === 'minutes') assert.equal(lines.length, 3);
      assert.notEqual(...q.stages[0].options.map((id) => say(id)));
      const reply = reflection(q, say);
      assert(!/undefined|NaN|[{}<>]/.test(reply) && reply.includes(String(expected[q.id])));
    }
    for (const step of q.steps) {
      assert(Number.isInteger(step.answer) && step.answer > 0);
      const model = barModel(step);
      assert(model.parts.length >= 2 && model.parts.length <= 8);
      const sum = model.parts.reduce((n, item) => n + (item === '?' ? step.answer : item), 0);
      assert.equal(sum, model.total === '?' ? step.answer : model.total);
      assert(model.sizes.every((x) => x > 0));
    }
    for (const lang of ['en', 'nl']) checkProblem(structuredClone(q), lang);
  }
  assert.equal(ids.size, 19);
});

test('each riddle has exactly one answer under its own clues', () => {
  const ids = new Set();
  for (const { id } of villages) for (const level of [0, 1, 2]) for (let round = 0; round < 32; round++) {
    const q = quiz('riddle', id, level, round);
    ids.add(q.id);
    const { a, b, c } = q.vars;
    const valid = {
      feet: (x) => x === a * 2, pair: (x) => x * 2 === a, trailNum: (x) => x - b === b - a && c - x === b - a,
      queue: (x) => x - 1 === a + b, legs: (x) => 4 * x + 2 * (a - x) === b, current: (x) => x === c * (a - b),
      corners: (x) => x === 3, middle: (x) => x === a + 1 && x === b - 1, twins: (x) => 2 * x + 1 === a,
      even: (x) => !(x % 2) && x > a && x < b, fence: (x) => x === b * (a - 1), reverse: (x) => 2 * x + a === b,
      moon: (x) => x + 1 === a, eyes: (x) => x === 2 * a, time: (x) => x === 30, down: (x) => c - x === b - c,
      digits: (x) => Math.floor(x / 10) === a && a + x % 10 === b,
      lamps: (x) => x % a === 0 && x % b === 0 && !Array.from({ length: x - 1 }, (_, i) => i + 1).some((i) => i % a === 0 && i % b === 0),
    };
    const possible = Array.from({ length: 100 }, (_, i) => i + 1).filter(valid[q.id]);
    assert.deepEqual(possible, [q.stages[0].answer], q.id);
    for (const lang of ['en', 'nl']) checkProblem(structuredClone(q), lang);
  }
  assert.equal(ids.size, 18);
});


test('air mail has one correct ring and waits through retries and double taps', () => {
  for (const level of [0, 1, 2]) for (let round = 0; round < 50; round++) {
    const flight = route(level, round);
    assert.deepEqual(flight, route(level, round));
    assert.equal(flight.legs.length, 5);
    for (const [i, { options, answer, id, hint, vars }] of flight.legs.entries()) {
      const { n, goal } = vars;
      const expected = {
        highGate: Math.max(...options), lowGate: Math.min(...options),
        afterGate: n + 1, beforeGate: n - 1, pairGate: n * 2,
        fillGate: goal - n,
        nearGate: options.find((x) => options.every((y) => y === x || Math.abs(y - n) > Math.abs(x - n))),
      }[id];
      assert.equal(answer, expected);
      assert.equal(new Set(options).size, 3);
      assert(options.every((x) => x >= 0 && x <= [10, 20, 100][level]));
      for (const lang of ['en', 'nl']) {
        for (const msg of [id, hint]) assert(!/[{}]|NaN|undefined/.test(tell(msg, lang, vars)));
      }
      assert.equal(flight.index, i);
      assert(!steer(flight, -1));
      assert(!steer(flight, options.findIndex((x) => x !== answer)));
      assert(!glide(flight, 999, false));
      assert(steer(flight, options.indexOf(answer)));
      assert(!steer(flight, options.indexOf(answer)));
      assert(!glide(flight, .05, false));
      assert(glide(flight, i % 2 ? 0 : .8, i % 2 === 1));
      assert.equal(flight.index, i + 1);
    }
    assert(!steer(flight, 1));
  }
});

test('the two flower stories use identical quantities and different meanings of more', () => {
  for (let round = 0; round < 999; round += 3) {
    const difference = quiz('letter', 'bloom', 1, round);
    const larger = quiz('letter', 'bloom', 1, round + 1);
    assert.deepEqual(difference.vars, larger.vars);
    if (round === 0) assert.deepEqual(difference.vars, { a: 14, b: 6, c: 0 });
    assert.notEqual(difference.steps[0].answer, difference.vars.b);
    assert.equal(difference.steps[0].op, '−');
    assert.equal(larger.steps[0].op, '+');
    for (const q of [difference, larger]) {
      assert(tell(q.id, 'nl', q.vars).includes('meer'));
      assert(tell(q.id, 'en', q.vars).includes('more'));
    }
  }
});

test('the cove responds to play without changing stamps or storing a tune', () => {
  const song = celebrationGame('song');
  const tune = [0, 2, 1, 0];
  for (const note of tune) assert(celebrateWith(song, note));
  assert.equal(nextNote(song, .2), undefined);
  assert.deepEqual(tune.map(() => nextNote(song, .6)), tune);
  assert.equal(nextNote(song, .55), null);
  assert.equal(nextNote(song, 5), undefined);
  for (const note of tune) assert(celebrateWith(song, note));
  assert(celebrateWith(song, 2));
  assert.equal(song.echo, null);
  assert.deepEqual(song.taps, [2]);
  const picnic = celebrationGame('picnic');
  for (const food of tune) assert(celebrateWith(picnic, food));
  assert.deepEqual(picnic.taps, [0]);
  const kite = celebrationGame('kite');
  assert(!celebrateWith(kite, -1));
  assert(celebrateWith(kite, 2));
  assert.equal(kite.direction, 2);
});

test('a village stamp, skill and prize save once together, even after repeated failure', () => {
  for (const { id } of villages) for (const kind of activities) {
    const post = readPost(null);
    const p = { bananas: 13, groveLand: readGrove({ seedTypes: 255, starSeeds: 2 }) };
    const { attempt } = villageRound(p, post, id, kind);
    const original = structuredClone(p);
    const save = persist => saveVillageWin(p, post, id, kind, attempt, persist);
    assert.equal(saveVillageWin(p, post, 'elsewhere', kind, attempt, () => assert.fail()), null);
    for (let n = 0; n < 2; n++) {
      assert.equal(save(() => {
        assert.equal(countAt(p.post, id), 1);
        assert.equal(p.trail[attempt.id].done, 1);
        assert.equal(p.groveLand.starSeeds, 3);
        assert.equal(p.bananas, 15);
        return false;
      }), null);
      assert.deepEqual(p, original);
      assert.equal(countAt(post, id), 0);
      assert(!attempt.finished);
    }
    const win = save(() => true);
    assert(win.first);
    assert.deepEqual(win.prize, { bananas: 2, seed: 8, water: 1 });
    assert.equal(save(() => assert.fail()), null);
    assert.equal(p.bananas, 15);
    assert.equal(p.groveLand.water, original.groveLand.water + 1);
    const replay = villageRound(p, p.post, id, kind);
    assert(!saveVillageWin(p, p.post, id, kind, replay.attempt, () => true).first);
    assert.equal(p.trail[attempt.id].done, 2);
    assert.equal(countAt(p.post, id), 1);
    assert.equal(p.bananas, 17);
    assert.equal(p.groveLand.starSeeds, 4);
  }
});
test('flight, moon, visitor and shop progress save together with one plantable prize', () => {
  const post = readPost(null);
  post.flights = 999;
  post.plays[0] = 4;
  const visit = { day: 44 };
  const make = {
    flight: p => villageRound(p, post, null, 'flight'),
    groceries: p => shoppingRound(p, 1),
    counter: p => counterRound(p, 1),
  };
  for (const id of signals) make[id] = p => mission(p, id, 1);
  for (const id of Object.values(jobs)) make[id] = p => dailyRound(p, { ...visit, id }, 1);
  for (const [id, round] of Object.entries(make)) {
    const daily = Object.values(jobs).includes(id);
    const p = { bananas: 13, groveLand: readGrove({ seedTypes: 255, starSeeds: 2 }), business: { profit: 5 } };
    const { attempt } = round(p);
    attempt.helped = true;
    const original = structuredClone(p);
    const save = persist => saveVillageWin(p, post, null, id, attempt, persist, daily && { ...visit, id });
    assert.equal(saveVillageWin(p, post, null, 'other', attempt, () => assert.fail()), null);
    if (daily) assert.equal(saveVillageWin(p, post, null, id, attempt, () => assert.fail(), { id }), null);
    for (let n = 0; n < 2; n++) {
      assert.equal(save(() => {
        assert.equal(p.trail[id].done, 1);
        assert.equal(p.trail[id].solo, 0);
        assert.equal(p.post.flights, id === 'flight' ? 1 : 999);
        assert.equal(p.starTree?.stars, daily ? 1 : undefined);
        assert.equal(p.groveLand.starSeeds, 3);
        assert.equal(p.bananas, 15);
        return false;
      }), null);
      assert.deepEqual(p, original);
      assert.equal(post.flights, 999);
      assert(!attempt.finished);
    }
    const win = save(() => true);
    assert.deepEqual(win.prize, { bananas: 2, seed: 8, water: 1 });
    assert.equal(win.newStar, daily);
    assert.equal(save(() => assert.fail()), null);
    assert.deepEqual(p.post.plays, post.plays);
    assert.equal(p.bananas, 15);
    assert.equal(p.groveLand.water, 1);
    assert.equal(p.groveLand.starSeeds, 3);
    assert.deepEqual(p.business, original.business);
    assert.equal(p.trail[id].done, 1);
  }
});

test('retrying a visit respects the original day, including a previous day and a changed season', () => {
  const p = { bananas: 0 };
  for (const [id,day,first] of [['buds',9,true],['pool',9,false],['market',8,false],['mittens',10,true]]) {
    const visit = { id, day };
    const { attempt } = dailyRound(p, visit, 1);
    const before = structuredClone(p);
    const save = persist => saveVillageWin(p, p.post, null, id, attempt, persist, visit);
    assert.equal(save(() => false), null);
    assert.deepEqual(p,before);
    const win = save(() => true);
    assert.equal(win.newStar, first);
    assert.equal(win.prize.water, Number(first));
    if (!first) {
      assert.equal(win.prize.seed, null);
      assert.deepEqual(p.groveLand, before.groveLand);
    }
    assert.equal(save(() => assert.fail()), null);
  }
  assert.equal(p.bananas, 8);
  assert.deepEqual(p.starTree, { last:10, stars:2 });
  assert.equal(p.groveLand.water, 2);
  assert.equal(p.groveLand.seedTypes, 7);
});
