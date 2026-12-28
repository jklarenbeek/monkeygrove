// The shelf with stories: what an explorer may watch again, also from an older save.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { filmArt } from '../src/screens/film-art.js';
import { FILMS, FRIEND_FILMS, filmShelf, readFilms, rememberFilm, waitingFilm } from '../src/story/films.js';
import { CUTSCENES } from '../src/cutscene/scenes.js';
import { LINE_WORLD } from '../src/story/constants.js';
import { freshStory } from '../src/story/engine.js';
import { en } from '../src/i18n/en.js';
import { nl } from '../src/i18n/nl.js';
import { languages } from '../src/locales.js';
import { message } from '../src/i18n/text.js';

const open = p => filmShelf(p).filter(f => f.open).map(f => f.id);
const fresh = p => filmShelf(p).filter(f => f.fresh).map(f => f.id);
const profile = (more = {}) => ({ flags: {}, story: freshStory(), ...more });

test('every scene stands on the shelf once, with a title in every language', () => {
  assert.deepEqual(FILMS.map(f => f.id).sort(), Object.keys(CUTSCENES).sort());
  assert.deepEqual(FILMS.filter(f => f.chapter).map(f => f.chapter), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  for (const { title } of FILMS) {
    assert.ok(en[title] && nl[title], title);
    for (const lang of Object.keys(languages)) assert.ok(!message(lang, title).includes(title), lang + ' ' + title);
  }
});

test('a new explorer finds the opening, and every played scene stays', () => {
  const p = profile();
  assert.deepEqual(open(p), ['intro']);
  assert.equal(rememberFilm(p, 'bakery'), true);
  assert.equal(rememberFilm(p, 'intro'), true);
  assert.equal(rememberFilm(p, 'bakery'), false, 'once');
  assert.equal(rememberFilm(p, 'nonsense'), false);
  assert.equal(rememberFilm(null, 'intro'), false);
  assert.deepEqual(p.films, ['bakery', 'intro']);
  assert.deepEqual(open(p), ['intro', 'bakery']);
  assert.deepEqual(fresh(p), []);
});

test('an older save gets the scenes of everything that already happened, marked as new', () => {
  const p = profile({ flags: { festivalDone: true } });
  p.story.lines = [true, true, true, false, true, true];
  p.story.beats = ['crab_sighting', 'echo_intro'];
  assert.deepEqual(open(p), ['intro', 'dot', 'reveal', 'kiki', 'sighting', 'olli', 'gray', 'finale', 'festival']);
  assert.deepEqual(fresh(p), open(p));
});

test('a damaged list never breaks the shelf', () => {
  for (const films of [undefined, null, 'intro', {}, [7, null, 'intro', 'intro', '<b>']]) {
    assert.doesNotThrow(() => filmShelf(profile({ films })));
  }
  assert.deepEqual(readFilms([7, null, 'intro', 'intro', '<b>']), ['intro']);
  assert.deepEqual(open({}), ['intro']);
});

test('each friend belongs to the line of its own world', () => {
  for (const [line, world] of Object.entries(LINE_WORLD)) {
    const p = profile();
    p.story.lines[line] = true;
    assert.ok(open(p).includes(FRIEND_FILMS[world]), world);
  }
});

// An explorer of now, old enough to have two easier islands saved from the start.
const older = () => {
  const p = profile({ created: Date.UTC(2026, 11, 25, 17), films: ['intro'] });
  p.story.lines = [true, false, true, false, false, false];
  return p;
};

test('a new older explorer finds only the opening, and no scene before it played', () => {
  const p = older();
  assert.deepEqual(open(p), ['intro']);
  assert.equal(waitingFilm(p).id, 'dot');
  rememberFilm(p, 'dot');
  assert.deepEqual(open(p), ['intro', 'dot']);
  assert.equal(waitingFilm(p).id, 'kiki');
  rememberFilm(p, 'kiki');
  assert.equal(waitingFilm(p), null);
});

test('an explorer from before the list keeps the shelf and is not sent old scenes', () => {
  const p = { ...older(), created: Date.UTC(2026, 10, 1), films: undefined };
  assert.equal(waitingFilm(p), null);
  assert.deepEqual(open(p), ['intro', 'dot', 'kiki']);
});

test('the scenes of friends who were home early play one per homecoming, in chapter order', async () => {
  const { advanceStory } = await import('../src/story/flow.js');
  const { freshMath } = await import('../src/mathengine.js').then(m => ({ freshMath: m.createMathState }));
  const p = { ...older(), math: freshMath(), curriculum: {}, avatar: {}, pets: [] }, played = [];
  const game = { profile: p, panels: {}, playCutscene(id, done) { rememberFilm(p, id); played.push(id); done(); } };
  for (let i = 0; i < 6; i++) {
    const queue = advanceStory(game, true);
    assert.ok(queue.length <= 1, 'one scene at a time');
    for (const run of queue) run(() => {});
  }
  assert.deepEqual(played, ['dot', 'reveal', 'kiki', 'sighting']);
  assert.deepEqual(open(p), ['intro', ...played]);
});

test('every story has a picture of its own on the shelf, with nothing missing in it', () => {
  const art = FILMS.map(({ id }) => filmArt(id));
  assert.equal(new Set(art).size, FILMS.length);
  for (const [i, picture] of art.entries()) {
    assert.doesNotMatch(picture, /undefined|NaN|null/, FILMS[i].id);
    assert.ok(picture.split('class="figure"').length === 1, 'every figure has got its place');
    assert.ok(picture.split('<svg').length > 2, FILMS[i].id + ' shows somebody');
  }
});
