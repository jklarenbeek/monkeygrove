// The cutscene scripts are data — validate them the way the director will read
// them, so a typo'd cell, an unknown beat, or a missing translation fails here
// and never in front of a child.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { CUTSCENES } from '../src/cutscene/scenes.js';
import { en } from '../src/i18n/en.js';
import { nl } from '../src/i18n/nl.js';

// Chars an actor can reliably stand on / walk to. 'd' cells are excluded on
// purpose: _decorate may drop a blocking palm/rock on them depending on seed.
const SAFE_CHARS = new Set(['.', ',']);
const BEAT_KEYS = ['say', 'walk', 'pause', 'camera', 'turn', 'fx', 'emote', 'sfx', 'music', 'light'];
const FX_KINDS = new Set(['reaction', 'toss', 'gray', 'bloom', 'confetti', 'sparkle', 'shake', 'numbers', 'tide', 'clear']);
const WHO_VALUES = new Set(['mimi', 'crabking', 'dot', 'kiki', 'mo', 'olli', null, undefined]);

const scenes = Object.entries(CUTSCENES);

function charAt(rows, x, z) {
  return rows?.[z]?.[x] ?? '#';
}

// Literal positions must land on safe floor. '@actor' is resolved at runtime.
// `direction` is only looked at: an actor may look out over the sea.
function assertPos(scene, spec, label, { walkable = false, direction = false } = {}) {
  if (Array.isArray(spec)) {
    assert.equal(spec.length, 2, `${label}: literal position is [x, z]`);
    if (direction) return;
    if (scene.place) {
      const ch = charAt(scene.place.rows, spec[0], spec[1]);
      assert.notEqual(ch, '#', `${label}: [${spec}] is not a wall`);
      if (walkable) assert.ok(SAFE_CHARS.has(ch), `${label}: [${spec}] ('${ch}') is safe floor`);
    }
    return;
  }
  if (typeof spec === 'string') {
    assert.match(spec, /^@\w+$/, `${label}: string positions are '@actorId'`);
    const id = spec.slice(1);
    assert.ok(scene.actors.some((a) => a.id === id), `${label}: '${spec}' names a declared actor`);
    return;
  }
  assert.fail(`${label}: a position is [x, z] or '@actorId'`);
}

test('every cutscene id matches its registry key and has actors + beats', () => {
  assert.ok(scenes.length >= 4, 'the four story dialogs are all scripted');
  for (const [key, scene] of scenes) {
    assert.equal(scene.id, key, `scene '${key}' id matches its key`);
    assert.ok(Array.isArray(scene.actors) && scene.actors.length, `scene '${key}' declares actors`);
    assert.ok(Array.isArray(scene.beats) && scene.beats.length, `scene '${key}' has beats`);
    assert.ok(scene.place, `scene '${key}' brings its own place`);
  }
});

test('placed scenes have rectangular, wall-bordered rows and an in-bounds opening camera', () => {
  for (const [key, scene] of scenes) {
    if (!scene.place) continue;
    const rows = scene.place.rows;
    const w = rows[0].length;
    for (const row of rows) assert.equal(row.length, w, `scene '${key}': rows are rectangular`);
    assert.match(rows[0], /^#+$/, `scene '${key}': top border is wall`);
    assert.match(rows[rows.length - 1], /^#+$/, `scene '${key}': bottom border is wall`);
    assert.ok(scene.camera, `scene '${key}': placed scenes set an opening camera`);
    assertPos(scene, scene.camera.to, `scene '${key}' camera.to`);
  }
});

test('every actor spawns on safe floor and every walk target is reachable floor', () => {
  for (const [key, scene] of scenes) {
    for (const actor of scene.actors) {
      assert.ok(actor.id, `scene '${key}': actor has an id`);
      assert.ok(['char', 'creature', 'avatar'].includes(actor.kind), `scene '${key}': actor '${actor.id}' kind known`);
      assert.ok(actor.kind === 'avatar' || actor.model, `scene '${key}': actor '${actor.id}' names a model`);
      assertPos(scene, actor.at, `scene '${key}' actor '${actor.id}' at`, { walkable: true });
      if (actor.look) assertPos(scene, actor.look, `scene '${key}' actor '${actor.id}' look`, { direction: true });
    }
    for (const beat of scene.beats) {
      if (beat.walk !== undefined) {
        assert.ok(scene.actors.some((a) => a.id === beat.walk), `scene '${key}': walk names actor '${beat.walk}'`);
        assertPos(scene, beat.to, `scene '${key}' walk '${beat.walk}' to`, { walkable: true });
      }
      if (beat.turn !== undefined) {
        assert.ok(scene.actors.some((a) => a.id === beat.turn), `scene '${key}': turn names actor '${beat.turn}'`);
        assertPos(scene, beat.toward, `scene '${key}' turn '${beat.turn}' toward`, { direction: true });
      }
      if (beat.emote !== undefined) {
        assert.ok(scene.actors.some((a) => a.id === beat.emote), `scene '${key}': emote names actor '${beat.emote}'`);
      }
      if (beat.camera !== undefined) assertPos(scene, beat.camera, `scene '${key}' camera beat`);
      if (beat.fx !== undefined && beat.at !== undefined) assertPos(scene, beat.at, `scene '${key}' fx '${beat.fx}' at`);
    }
  }
});

test('every beat uses exactly one known verb and known fx/who values', () => {
  for (const [key, scene] of scenes) {
    for (const beat of scene.beats) {
      const verbs = BEAT_KEYS.filter((k) => beat[k] !== undefined);
      assert.equal(verbs.length, 1, `scene '${key}': beat ${JSON.stringify(beat)} has exactly one verb`);
      if (beat.fx !== undefined) assert.ok(FX_KINDS.has(beat.fx), `scene '${key}': fx '${beat.fx}' known`);
      if (beat.fx === 'reaction') assertPos(scene, '@' + beat.actor, 'reaction');
      if (beat.fx === 'toss') assertPos(scene, beat.to, 'landing', { walkable: true });
      if (beat.say !== undefined) assert.ok(WHO_VALUES.has(beat.who), `scene '${key}': who '${beat.who}' known`);
      if (beat.pause !== undefined) assert.ok(beat.pause > 0 && beat.pause <= 2500, `scene '${key}': pause is a moment, not a timer`);
    }
  }
});

test('every say key resolves in BOTH dictionaries (the cutscenes speak Dutch too)', () => {
  for (const [key, scene] of scenes) {
    for (const beat of scene.beats) {
      if (beat.say === undefined) continue;
      assert.ok(en[beat.say], `scene '${key}': '${beat.say}' exists in EN`);
      assert.ok(nl[beat.say], `scene '${key}': '${beat.say}' exists in NL`);
    }
  }
  assert.ok(en['cutscene.skip'] && nl['cutscene.skip'], 'the Skip button is translated');
});

test('the cutscenes tell every page of the DOM cards, in the same order', () => {
  const cards = {
    intro: ['story.1', 'story.2', 'story.3', 'story.4'],
    finale: ['finale.1', 'finale.2', 'finale.3', 'finale.4'],
    reveal: ['story.beat.reveal.1', 'story.beat.reveal.2'],
    sighting: ['story.beat.sighting.1', 'story.beat.sighting.2'],
    gray: ['story.beat.echo.1', 'story.beat.echo.2'],
  };
  for (const [id, pages] of Object.entries(cards)) {
    const said = CUTSCENES[id].beats.map(b => b.say).filter(key => pages.includes(key));
    assert.deepEqual(said, pages, id);
  }
});

test('the stage of a scene may hold a named heap, and every heap that is cleared exists', () => {
  for (const [key, scene] of scenes) {
    const named = scene.place.props?.map(([, , , , name]) => name).filter(Boolean) || [];
    for (const beat of scene.beats) if (beat.fx === 'clear') assert.ok(named.includes(beat.name), key);
  }
});

test('the friends share fairly, plant equal rows and find the numbers in between', () => {
  const landed = (id, prop) => CUTSCENES[id].beats.filter(b => b.fx === 'toss' && b.prop === prop).map(b => b.to);
  const rows = Object.values(Object.groupBy(landed('kiki', 'bananas'), ([, z]) => z));
  assert.deepEqual(rows.map(row => row.length), [3, 3, 3]);
  // Three friends, six coconuts: one by one in turn, two each.
  const coconuts = landed('mo', 'coconut');
  assert.equal(coconuts.length, 6);
  const places = { hero: [4, 5], mimi: [6, 7], mo: [7, 3] };
  const near = ([x, z]) => Object.keys(places).sort((a, b) => Math.hypot(x - places[a][0], z - places[a][1]) - Math.hypot(x - places[b][0], z - places[b][1]))[0];
  assert.deepEqual(coconuts.map(near), ['hero', 'mimi', 'mo', 'hero', 'mimi', 'mo']);
  // 0 stands on x = 4 and 1 on x = 8.
  const marks = CUTSCENES.olli.beats.filter(b => b.fx === 'numbers').map(b => [b.digits[0], (b.at[0] - 4) / 4]);
  assert.deepEqual(marks, [['0', 0], ['1', 1], ['½', .5], ['¼', .25], ['¾', .75]]);
});
