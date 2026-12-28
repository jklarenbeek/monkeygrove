import { test } from 'vitest';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { plantIslets } from '../src/chamber/islets.js';
import { archipelago } from '../src/atlas/grove.js';
import { strand } from '../src/atlas/strand.js';
import { places, bridges, planks, hourAt } from '../src/atlas/dial.js';
import { chart, pinAt } from '../src/atlas/chart.js';
import { at } from '../src/atlas/origin.js';
import { TEMPLATES, parseLayout } from '../src/chamber/index.js';
import { varyLayout, scatterFetchSpots, snug } from '../src/chamber/board.js';
import { RIM, SIGHTS, WILD, beyond, grow, islandAt, landAt, surround } from '../src/chamber/land.js';
import { applyIslandRows, BUILDS } from '../src/island.js';
import { join } from '../src/town/life.js';
import { Rng } from '../src/rng.js';

const near = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function reached({ cells, markers }) {
  const queue = [...markers.P], seen = new Set();
  for (const { x, z } of queue) {
    if (seen.has(x + ',' + z)) continue;
    seen.add(x + ',' + z);
    for (const [a, b] of near) {
      const c = cells[z + b]?.[x + a];
      if (c?.walk && Math.abs(c.h - cells[z][x].h) <= 1) queue.push({ x: x + a, z: z + b });
    }
  }
  return seen;
}
const builds = [[], ['westbridge'], ['bridge'], BUILDS.map(b => b.id)];
const maps = builds.flatMap(built => [false, true].flatMap(struck => [null, { index: 0 }].map(d =>
  ({ built, struck, rows: join(strand(archipelago(applyIslandRows(TEMPLATES.hub[0], built), struck)), d) }))));

test('wild land only takes the place of open sea', () => {
  for (const { rows } of maps) {
    const land = grow(rows);
    assert.equal(land.length, rows.length);
    rows.forEach((row, z) => [...row].forEach((ch, x) => {
      if (ch !== '#') assert.equal(land[z][x], ch, `${x},${z} was already in use`);
      else assert.ok(land[z][x] === '#' || land[z][x] === '.' || WILD[land[z][x]], `${x},${z}`);
    }));
  }
});

test('every place that could be reached still can, and the islets still wait for their bridge', () => {
  for (const { rows, built } of maps) {
    const before = reached(parseLayout(rows)), after = reached(parseLayout(grow(rows)));
    for (const cell of before) assert.ok(after.has(cell), cell);
    // And no back door: whatever was out of reach on the old map still is.
    rows.forEach((row, z) => [...row].forEach((ch, x) => {
      if (ch !== '#' && !before.has(x + ',' + z)) assert.ok(!after.has(x + ',' + z), `${x},${z} opened by itself`);
    }));
    assert.equal(after.has(Object.values(at(36, 9)).join()), built.includes('bridge'));
    assert.equal(after.has(Object.values(at(3, 14)).join()), built.includes('westbridge'));
  }
});

test('islands stay islands: two tiles of sea between them and open water beside every plank', () => {
  for (const { rows } of maps) {
    const land = grow(rows), fresh = (x, z) => rows[z]?.[x] === '#' && land[z][x] !== '#';
    for (const b of bridges) for (const { x, z } of planks(b)) for (let i = 0; i < 9; i++) assert.ok(!fresh(x - 1 + i % 3, z - 1 + Math.floor(i / 3)), b.id);
    land.forEach((row, z) => [...row].forEach((ch, x) => {
      if (!fresh(x, z)) return;
      for (const [a, b] of near) for (const n of [1, 2]) {
        const other = land[z + b * n]?.[x + a * n] ?? '#';
        if (other !== '#' && other !== 'V') assert.equal(landAt(x + a * n, z + b * n).id, landAt(x, z).id, `${x},${z}`);
      }
    }));
  }
});

test('the map and the music know on which island the new land lies', () => {
  for (const { rows } of maps) grow(rows).forEach((row, z) => [...row].forEach((ch, x) => {
    if (ch === '#') return;
    const [a, b] = pinAt({ x, z });
    assert.ok(Math.min(a, b) > 12 && Math.max(a, b) < 392, `${x},${z} falls off the paper`);
    if (rows[z][x] === '#') assert.equal(islandAt({ x, z }), landAt(x, z).hour ?? 0, `${x},${z}`);
  }));
  for (const p of places) assert.equal(islandAt(p), hourAt(p), p.id);
});

test('nothing gives away the thirteenth hour before it strikes', () => {
  const raw = struck => maps.find(m => m.struck === struck && !m.built.length).rows;
  const calm = grow(raw(false)), struck = grow(raw(true));
  let hour = 0;
  calm.forEach((row, z) => [...row].forEach((ch, x) => {
    if (raw(true)[z][x] !== raw(false)[z][x]) { hour++; assert.equal(ch, '#', `${x},${z} already shows land`); }
    // Elsewhere at most a tree makes room for the view of the new bridge.
    else if (ch !== struck[z][x]) assert.ok(WILD[ch]?.tree && WILD[ch].h === (WILD[struck[z][x]]?.h ?? 0), `${x},${z}`);
  }));
  assert.ok(hour > 40, 'the hour itself did strike');
});

test('the islands are bigger and each has its own country', () => {
  const rows = maps.at(-1).rows, land = grow(rows), count = map => map.join('').replace(/#/g, '').length;
  assert.ok(count(land) > count(rows) * 1.5);
  const kinds = {};
  land.forEach((row, z) => [...row].forEach((ch, x) => { if (WILD[ch]) (kinds[landAt(x, z).id] ??= new Set()).add(ch); }));
  for (const { id } of places.filter(p => !['town', 'strand'].includes(p.id))) assert.ok(kinds[id]?.size, id);
  assert.ok(kinds.mill.has('C'), 'wheat beside the mill');
  assert.ok(kinds.vines.has('5'), 'high terraces');
  assert.equal(grow(rows), land, 'a second visit does not calculate again');
});

test('the fruit trees of the times-table island stand in rows and columns', () => {
  const land = grow(maps[0].rows), trees = [];
  land.forEach((row, z) => [...row].forEach((ch, x) => { if (WILD[ch]?.tree && landAt(x, z).id === 'garden') trees.push([x, z]); }));
  assert.ok(trees.length >= 12);
  assert.equal(new Set(trees.map(([x]) => x % 2)).size, 1);
  assert.equal(new Set(trees.map(([, z]) => z % 3)).size, 1);
});

test('the country around a lesson leaves the board itself alone', () => {
  for (const [kind, templates] of Object.entries(TEMPLATES)) {
    if (kind === 'hub') continue;
    for (const theme of ['tide', 'garden', 'stump', 'vines']) for (let seed = 1; seed < 12; seed++) {
      const board = varyLayout(templates[seed % templates.length], new Rng(seed)), rows = surround(board, theme, seed * 977, 2);
      assert.deepEqual(rows, surround(board, theme, seed * 977, 2), 'both players of a duel see the same');
      const w = board[0].length, d = board.length;
      board.forEach((row, z) => [...row].forEach((ch, x) => { if (ch !== '#') assert.equal(rows[z + RIM][x + RIM], ch); }));
      const height = (x, z) => { const ch = rows[z]?.[x]; return (WILD[ch]?.h ?? 0) + (WILD[ch]?.tree || WILD[ch]?.sight ? 4 : 0); };
      // The camera looks from the south-east. Nothing tall stands on that side of a board tile.
      board.forEach((row, z) => [...row].forEach((ch, x) => {
        if (ch !== '#') for (let k = 1; k < 5; k++) {
          const [a, b] = [x + RIM + k, z + RIM + k];
          if (board[b - RIM]?.[a - RIM] === undefined || board[b - RIM][a - RIM] === '#') assert.ok(height(a, b) < k, `${theme} ${x},${z}`);
        }
      }));
      assert.equal(rows[0].length, w + 2 * RIM);
      assert.equal(rows.length, d + 2 * RIM);
    }
  }
});

test('every lesson has room for its great sight, and no tree hides it', () => {
  for (const [kind, templates] of Object.entries(TEMPLATES)) {
    if (kind === 'hub') continue;
    for (const theme of SIGHTS) for (let seed = 1; seed < 20; seed++) {
      const rows = surround(varyLayout(templates[seed % templates.length], new Rng(seed)), theme, seed * 31, 2), ground = [];
      rows.forEach((row, z) => [...row].forEach((ch, x) => { if (ch === '6') ground.push([x, z]); }));
      assert.equal(ground.length, 9, `${kind} ${theme} ${seed}`);
      for (const [x, z] of ground) for (let k = 1; k < 4; k++) assert.ok(!WILD[rows[z + k]?.[x + k]]?.tree);
    }
  }
});

test('every stone of a lesson lies where it lay without the country around it', () => {
  const scatter = (rows, board, seed) => {
    const { w, d, cells, markers } = parseLayout(rows);
    if (board) cells.forEach((row, z) => row.forEach((c, x) => { if (c && beyond(board, x, z)) c.walk = false; }));
    scatterFetchSpots({ size: { w, d }, markers, cellAt: (x, z) => cells[z]?.[x] || null }, new Rng(seed));
    return [...markers.s, ...markers.p];
  };
  for (const theme of ['tide', 'garden', 'stump', 'vines']) for (const islets of [0, 2]) for (let seed = 1; seed < 20; seed++) {
    const board = varyLayout(TEMPLATES.fetch[seed % TEMPLATES.fetch.length], new Rng(seed));
    assert.deepEqual(scatter(surround(board, theme, seed, islets), board, seed).map(({ x, z }) => ({ x: x - RIM, z: z - RIM })), scatter(board, null, seed));
  }
});

const boards = Object.entries(TEMPLATES).filter(([kind]) => kind !== 'hub')
  .flatMap(([, list]) => list.flatMap(rows => [rows, ...Array.from({ length: 12 }, (_, i) => varyLayout(rows, new Rng('snug' + i)))]));

test('the frame of a lesson holds all of its land, and no more', () => {
  for (const rows of boards) {
    const w = rows[0].length, d = rows.length, { x, z, across, deep } = snug(rows);
    let side = 0, front = 0;
    rows.forEach((row, cz) => [...row].forEach((ch, cx) => {
      if (ch === '#') return;
      const dx = cx - (w - 1) / 2 - x, dz = cz - (d - 1) / 2 - z;
      side = Math.max(side, Math.abs(dx - dz) + 1);
      front = Math.max(front, Math.abs(dx + dz) + 1);
    }));
    assert.equal(side * 2, across, rows.join('\n'));
    assert.equal(front * 2, deep);
    assert.ok(across < w + d, 'larger on the screen than with the rim of sea');
  }
  assert.deepEqual(snug(['##', '##']), { x: 0, z: 0, across: 4, deep: 4 });
});

test('no loose crumbs lie in the sea around a lesson', () => {
  for (const [i, rows] of boards.entries()) for (const theme of ['tide', 'garden', 'stump', 'vines']) {
    const all = surround(rows, theme, i * 977 + 5, 2), seen = new Set();
    all.forEach((row, z) => [...row].forEach((ch, x) => {
      if (ch === '#' || seen.has(x + ',' + z)) return;
      const part = [[x, z]];
      seen.add(x + ',' + z);
      for (const [a, b] of part) for (const [c, e] of near) {
        const k = (a + c) + ',' + (b + e);
        if ((all[b + e]?.[a + c] ?? '#') !== '#' && !seen.has(k)) { seen.add(k); part.push([a + c, b + e]); }
      }
      assert.ok(part.length >= 5 || part.some(([a, b]) => (rows[b - RIM]?.[a - RIM] ?? '#') !== '#'), theme);
    }));
  }
});

test('something small stands on an islet: low, free of flowers, and glad with the child', () => {
  const seen = new Set();
  for (const theme of ['tide', 'garden', 'stump', 'vines']) for (let seed = 1; seed < 9; seed++) {
    const rows = surround(boards[seed % boards.length], theme, seed, 2), { cells } = parseLayout(rows), reactors = [];
    const place = { theme, cells, group: new THREE.Group(), worldPos: (x, z) => new THREE.Vector3(x, cells[z][x].h * .45, z), addReactor: r => reactors.push(r) };
    const things = plantIslets(place), spots = rows.join('').split('7').length - 1;
    assert.equal(things.length, spots);
    assert.ok(spots <= 2);
    if (!spots) continue;
    for (const thing of things) {
      const box = new THREE.Box3().setFromObject(thing), { x, z } = thing.position;
      assert.ok(box.max.y - thing.position.y < .9, 'lower than an explorer');
      assert.ok(box.max.x - box.min.x < 1.6 && box.max.z - box.min.z < 1.6);
      assert.ok(cells[z][x].wild.small);
      seen.add(thing.geometry);
    }
    const [joy] = reactors, ground = things[0].position.y;
    joy.react('correct-answer');
    joy.update(100);
    assert.ok(things[0].position.y > ground);
    joy.update(2000);
    assert.equal(things[0].position.y, ground);
  }
  assert.equal(seen.size, 5, 'every kind is somewhere');
});

test('islets lie apart in the open sea and change nothing else', () => {
  let some = 0;
  for (const [i, board] of boards.entries()) for (const theme of ['tide', 'garden', 'stump', 'vines']) {
    const plain = surround(board, theme, i * 31 + 5), rows = surround(board, theme, i * 31 + 5, 2);
    rows.forEach((row, z) => [...row].forEach((ch, x) => {
      if (ch === plain[z][x]) return;
      some++;
      assert.equal(plain[z][x], '#');
      for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) assert.equal(plain[z + b]?.[x + a] ?? '#', '#', `${theme} ${x},${z} touches the land`);
    }));
  }
  assert.ok(some > 500, String(some));
});

test('the map wears the season and shows the boats, and a guest on board carries the pin along', () => {
  const place = { cellAt: (x, z) => (Math.hypot(x - 13, z - 9) < 5 ? { ch: '.' } : null) };
  const g = { place, player: { x: 13, z: 9 } }, state = { told: Array(12).fill(false) };
  const draw = () => chart(g, { plots: {} }, state, new Date(2027, 0, 5, 9));
  const summer = draw();
  place.season = 'winter';
  assert.ok(draw().includes('#eef8ff') && !summer.includes('#eef8ff'), 'snow in winter only');
  const boats = d => d.split('scale(1.35)').length - 1;
  assert.equal(boats(summer), 0, 'no boats yet, no mistake');
  place.charm = { boats: { fleet: [{ mesh: { position: { x: 40, z: 0 } } }, { mesh: { position: { x: 0, z: -40 } } }] } };
  assert.equal(boats(draw()), 2);
  const pin = () => draw().match(/class="at-pin" transform="translate\(([^)]+)/)[1];
  assert.equal(pin(), String(pinAt(g.player)));
  place.ride = { x: 40, z: 0 };
  assert.equal(pin(), '361,200', 'at three o’clock, out at sea');
});

test('the pin on the map shows who is here', () => {
  const place = { cellAt: (x, z) => (Math.hypot(x - 13, z - 9) < 5 ? { ch: '.' } : null) };
  const g = { place, player: { x: 13, z: 9 } }, pin = () => chart(g, { plots: {} }, { told: Array(12).fill(false) }).split('class="at-pin"')[1];
  assert.ok(!pin().includes('viewBox'), 'nobody plays yet');
  g.profile = { id: 'a', avatar: { creature: 'bunny' } };
  const bunny = pin();
  assert.match(bunny, /<svg x="-11.5" y="-37.5" width="23" height="23"/);
  g.profile.avatar.creature = 'owl';
  assert.notEqual(pin(), bunny);
});

test('after dark the map has lamps and lit windows, and a grey day stays a day', () => {
  const place = { cellAt: (x, z) => (Math.hypot(x - 13, z - 9) < 5 ? { ch: '.' } : null) };
  const g = { place, player: { x: 13, z: 9 } }, state = { told: Array(12).fill(false) };
  const draw = lamp => { place.lamp = lamp; return chart(g, { plots: {} }, state, new Date(2027, 0, 5, 9)); };
  const day = draw(0), night = draw(1), count = (d, colour) => d.split(colour).length - 1;
  assert.equal(draw(.45), day, 'rain');
  assert.equal(count(day, '#ffdc78'), 0);
  assert.equal(count(night, '#ffdc78'), 2 * 27 + count(day, '#885133'), 'three lamps on each bridge and a light behind every door');
  assert.ok(!night.includes('NaN'));
  assert.deepEqual(night.match(/<text[^]*?<\/text>/g), day.match(/<text[^]*?<\/text>/g), 'icons and hours stay as bright');
});

test('the great sight of each lesson world stands on its own island, and hides nothing with a job', () => {
  for (const { rows } of maps) {
    const land = grow(rows), ground = [];
    land.forEach((row, z) => [...row].forEach((ch, x) => { if (ch === '6') ground.push([x, z]); }));
    const middles = ground.filter(([x, z]) => ground.filter(([a, b]) => Math.abs(a - x) < 2 && Math.abs(b - z) < 2).length === 9);
    assert.equal(ground.length, 36);
    assert.deepEqual(middles.map(([x, z]) => landAt(x, z).id).sort(), ['garden', 'stump', 'tide', 'vines']);
    for (const [x, z] of ground) {
      for (let k = 0; k < 4; k++) assert.equal(rows[z - k]?.[x - k] ?? '#', '#', `${x},${z} hides something`);
      for (let k = 1; k < 3; k++) assert.ok(!WILD[land[z + k]?.[x + k]]?.tree, `a tree before ${x},${z}`);
    }
  }
});

test('the hat stall and the gem tree stand in nobody\'s way', () => {
  for (const { rows, built } of maps) {
    const layout = parseLayout(grow(rows)), open = reached(layout).size, { O: [stall], T: [tree] } = layout.markers;
    for (const { x, z } of [stall, tree]) layout.cells[z][x].walk = false;
    assert.equal(reached(layout).size, open - 2, `with ${built.length} buildings`);
  }
});
