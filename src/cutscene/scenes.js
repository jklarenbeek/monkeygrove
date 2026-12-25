import { islandTales } from './island-tales.js';
import { friendTales } from './friends.js';

// Story cutscene scripts — pure data, no three.js/DOM imports (unit-testable).
//
// Each scene is a declarative timeline the CutsceneDirector plays on the real
// 3D engine: voxel actors walk the grid, the camera glides, the island grays
// or blooms, and the story prose (the SAME i18n keys the old DOM cards used)
// appears in a tap-to-continue dialog bar. The child paces every page — no
// timers, no fail state, always skippable (DESIGN.md anti-anxiety contract).
//
// Scene shape:
//   { id, place: { rows, theme, seed, daylight, startGray }, camera: { to, span },
//     actors: [...], beats: [...] }
//
// Positions (resolved by director.resolvePos):
//   [x, z]                  literal grid cell
//   '@actorId'              an actor's current cell
//
// Actors: { id, kind: 'char'|'creature'|'avatar', model, at, h?, look? }
//   'char'     → CHARS[model]        (mimi, crabKing, crab, monkey)
//   'creature' → getCreature(model)  (any pet roster friend)
//   'avatar'   → the child's own equipped explorer (their creature + fur + hat)
//
// A placed scene also brings its own hour and weather (`place.light`) and its music
// (`music`). The title card comes from the list in src/story/films.js.
//
// Beats — BLOCKING (await): say, walk, pause, toss. FIRE-AND-GLIDE: camera, turn,
// fx, sfx, emote, music, light (the scene flows on while they play out). `go: true`
// makes any beat glide, so several friends can walk at once:
//   { say: i18nKey, who: 'mimi'|'crabking'|null, face: '🐒' }   tap to continue
//   { walk: actorId, to: POS }                                  grid-hop walk
//   { pause: ms }                                               short beat (capped)
//   { camera: POS, span?, ms?, follow?: true }                  glide the view
//   { turn: actorId, toward: POS }                              face something
//   { fx: 'gray'|'bloom'|'confetti'|'sparkle'|'shake'|'numbers', at?, ms?, level? }
//   { emote: actorId }                                          a little joy-hop
//   { fx: 'numbers', digits: ['3'] }                            count something out loud
//   { fx: 'tide', level, ms }                                   the sea rises or falls
//   { fx: 'clear', name }                                       a named set of props is used up
//   { light: { phase, weather } }                               the hour or the weather turns
//   { music: 'score:moon' }                                     another tune
//   { sfx: name }                                               one audio.sfx cue

// A small cozy grove for the intro — plain floor ('.'), shade (','), and decor
// spots ('d') only, so every scripted cell below stays reliably walkable.
const GROVE_ROWS = [
  '################',
  '##,..d.....d,.##',
  '#..............#',
  '#..d.........d.#',
  '#..............#',
  '#..............#',
  '#..............#',
  '#.d..........d.#',
  '#..............#',
  '#..,.d....d.,..#',
  '##............##',
  '################',
];

// A narrow gray shore for the Crab King sighting (tide theme: sand + islets).
const SHORE_ROWS = [
  '##############',
  '###,.....d,.##',
  '#..........,.#',
  '#.d.........d#',
  '#............#',
  '#..,.d....,..#',
  '##..........##',
  '##############',
];

// An open square for the Four-Directions reveal — sparkles wake N/E/S/W.
const COMPASS_ROWS = [
  '#############',
  '##,..d.d..,##',
  '#...........#',
  '#.d.......d.#',
  '#...........#',
  '#...........#',
  '#...........#',
  '#.d.......d.#',
  '#...........#',
  '##,..d.d..,##',
  '#############',
];

// Props sit outside walking lanes. Two foreground blooms bookend the planting bed.
const grove = [
  ['palm', 2, 5, 2.7], ['bush', 3, 5, .7], ['flowerYellow', 3, 6, .48],
  ['palmSmall', 6, 2, 2.2], ['bush', 6, 3, .7], ['flowerPink', 6, 4, .45],
  ['flowerBlue', 5, 7, .48], ['lantern', 7, 3, 1.15], ['palm', 9, 3, 3.1],
];
const bed = [
  ...grove, ['sprout', 6, 5, .8], ['flowerPink', 7, 6, .48], ['bush', 8, 4, .72],
];

export const CUTSCENES = {
  ...islandTales(COMPASS_ROWS, SHORE_ROWS),
  ...friendTales(COMPASS_ROWS, SHORE_ROWS, GROVE_ROWS),
  // Chapter 0 — "The One": the theft. Mimi and the child's own explorer stand
  // in the blooming grove; the Crab King scuttles in, pinches the numbers
  // (they visibly fly off), flees to the shore, and the island drains to gray.
  intro: {
    id: 'intro',
    music: 'title',
    place: { rows: GROVE_ROWS, theme: 'hub', props: grove, seed: 11, daylight: 'golden' },
    camera: { to: [7, 6], span: 9 },
    actors: [
      { id: 'mimi', kind: 'char', model: 'mimi', at: [5, 5], look: [8, 7] },
      { id: 'hero', kind: 'avatar', at: [8, 9], look: [5, 5] },
      { id: 'crabKing', kind: 'char', model: 'crabKing', at: [14, 7], look: [5, 5] },
    ],
    beats: [
      { emote: 'mimi' },
      { walk: 'hero', to: [4, 6] },
      { turn: 'hero', toward: [8, 7] },
      { say: 'film.intro.1', frame: ['mimi', 'hero'], who: null, face: '🏝️' },
      { emote: 'mimi' },
      { fx: 'sparkle', at: '@mimi' },
      { say: 'film.intro.2', frame: ['mimi', 'hero'], who: 'mimi', face: '🎉' },
      { sfx: 'boop' },
      { camera: '@crabKing', span: 5, ms: 900, follow: true },
      { walk: 'crabKing', to: [7, 5] },
      { turn: 'crabKing', toward: [8, 8] },
      { say: 'film.intro.3', frame: ['crabKing', 'mimi'], who: 'crabking', face: '🦀' },
      { sfx: 'sparkle' },
      { fx: 'numbers', at: '@crabKing' },
      { emote: 'crabKing' },
      { pause: 900 },
      { turn: 'crabKing', toward: [14, 7] },
      { camera: '@crabKing', span: 5, follow: true },
      { walk: 'crabKing', to: [14, 7] },
      { music: 'score:moon' },
      { light: { phase: 'dusk', weather: 'fog' } },
      { fx: 'gray', ms: 1600 },
      { camera: [7, 6], span: 9, ms: 1200 },
      { pause: 1300 },
      { say: 'story.1', frame: ['mimi', 'hero'], who: 'mimi', face: '🐒' },
      { say: 'story.2', frame: ['mimi', 'hero'], who: 'mimi', face: '🌫️' },
      { turn: 'hero', toward: [7, 7] },
      { turn: 'mimi', toward: [6, 8] },
      { say: 'story.3', frame: ['mimi'], who: 'mimi', face: '🐒' },
      { music: 'score:bloom' },
      { sfx: 'sparkle' },
      { light: { phase: 'dawn' } },
      { fx: 'sparkle', at: '@hero' },
      { emote: 'hero' },
      { fx: 'bloom', level: 0.45, ms: 1400 },
      { say: 'story.4', frame: ['mimi', 'hero'], who: 'mimi', face: '☯️' },
    ],
  },

  // The Four-Directions reveal (draws line 2): the compass wakes — one sparkle
  // per direction — and a first wash of colour returns to the gray square.
  reveal: {
    id: 'reveal',
    music: 'score:lanterns',
    place: { rows: COMPASS_ROWS, theme: 'hub', seed: 22, props: [[6, 2], [10, 5], [6, 8], [2, 5]].map(([x, z]) => ['lantern', x, z, 1.15]),
      daylight: 'morning', light: { phase: 'dusk', weather: 'fog' }, startGray: true },
    camera: { to: [6, 5], span: 9 },
    actors: [
      { id: 'mimi', kind: 'char', model: 'mimi', at: [7, 4], look: [6, 8] },
      { id: 'hero', kind: 'avatar', at: [5, 5], look: [8, 6] },
    ],
    beats: [
      { pause: 500 },
      { say: 'story.beat.reveal.1', who: 'mimi', face: '🧭' },
      // One after the other they wake: north, east, south, west.
      ...[[6, 2], [10, 5], [6, 8], [2, 5]].flatMap((at, i) => [
        { camera: at, span: 6, ms: 500 },
        { pause: 450 },
        { sfx: 'gong' },
        { fx: 'sparkle', at },
        { fx: 'numbers', at, digits: [String(i + 1)] },
        { fx: 'bloom', level: 0.25 * (i + 1), ms: 600 },
        { pause: 500 },
      ]),
      { light: { phase: 'dawn' } },
      { sfx: 'bloom' },
      { camera: [6, 5], span: 11, ms: 1100 },
      { emote: 'mimi' },
      { emote: 'hero' },
      { pause: 1000 },
      { say: 'story.beat.reveal.2', who: 'mimi', face: '✨' },
      { fx: 'confetti', at: '@hero' },
      { say: 'film.reveal.1', who: 'mimi', face: '💛' },
    ],
  },

  // The Crab King sighting: a slow camera push across the gray shore to two
  // big pincers in the mist. He notices, holds still, and never comes closer.
  sighting: {
    id: 'sighting',
    music: 'score:moon',
    place: { rows: SHORE_ROWS, theme: 'tide', seed: 33,
      props: [['palm', 1, 3, 2.4], ['bush', 2, 3, .8], ['rockA', 9, 2, 1.25], ['shell', 10, 4, .34], ['shell', 11, 4, .34], ['shell', 12, 4, .34]],
      daylight: 'morning', light: { phase: 'dusk', weather: 'fog' }, startGray: true },
    camera: { to: [4, 4], span: 8 },
    actors: [
      { id: 'mimi', kind: 'char', model: 'mimi', at: [3, 4], look: [4, 6] },
      { id: 'hero', kind: 'avatar', at: [2, 5], look: [11, 2] },
      { id: 'crabKing', kind: 'char', model: 'crabKing', at: [11, 3], look: [3, 4] },
    ],
    beats: [
      { pause: 600 },
      { camera: '@crabKing', span: 5, ms: 1400 },
      { pause: 900 },
      { turn: 'crabKing', toward: [11, 6] },
      { say: 'story.beat.sighting.1', frame: ['crabKing'], who: null, face: '👀' },
      { camera: '@crabKing', span: 4, ms: 600 },
      { sfx: 'boop' }, { fx: 'numbers', at: [10, 4], digits: ['1'] }, { pause: 800 },
      { sfx: 'boop' }, { fx: 'numbers', at: [11, 4], digits: ['2'] }, { pause: 1100 },
      { say: 'film.sighting.1', frame: ['crabKing'], who: 'crabking', face: '🐚' },
      { turn: 'crabKing', toward: '@mimi' },
      { pause: 700 },
      { camera: '@mimi', span: 4, ms: 800 },
      { say: 'story.beat.sighting.2', frame: ['mimi', 'hero'], who: 'mimi', face: '🌫️' },
      { turn: 'crabKing', toward: [13, 3] },
    ],
  },

  homecoming: {
    id: 'homecoming',
    place: { rows: COMPASS_ROWS, theme: 'hub', props: bed, seed: 54, daylight: 'golden', startGray: true },
    camera: { to: [6, 5], span: 5 },
    actors: [
      { id: 'mimi', kind: 'char', model: 'mimi', at: [7, 4], look: [7, 7] },
      { id: 'hero', kind: 'avatar', at: [5, 6], look: [8, 7] },
    ],
    beats: [
      { sfx: 'bloom' }, { fx: 'bloom', ms: 1000 },
      { fx: 'sparkle', at: [6, 5] }, { emote: 'mimi' },
      { say: 'quest.complete', face: '🌷' },
      { fx: 'confetti', at: '@hero' }, { emote: 'hero' },
      { say: 'garden.unlock', who: 'mimi', face: '🌱' },
    ],
  },

  sprig: {
    id: 'sprig',
    place: { rows: COMPASS_ROWS, theme: 'garden', props: bed, seed: 49, daylight: 'morning' },
    camera: { to: [6, 5], span: 5 },
    actors: [
      { id: 'mimi', kind: 'char', model: 'mimi', at: [7, 4], look: [7, 7] },
      { id: 'hero', kind: 'avatar', at: [4, 5], look: [7, 6] },
    ],
    beats: [
      { walk: 'hero', to: [5, 6] }, { turn: 'hero', toward: [8, 7] }, { fx: 'bloom', ms: 700 }, { sfx: 'sparkle' }, { fx: 'sparkle', at: [6, 5] },
      { emote: 'mimi' }, { say: 'herb.end', who: 'mimi', face: '🌿' },
      { emote: 'hero' }, { fx: 'confetti', at: '@hero' }, { pause: 450 },
    ],
  },

  // The finale: a beach at sunset. The Crab King has started a boat he could not
  // finish. He gives everything back, and nobody has to be alone.
  finale: {
    id: 'finale',
    music: 'score:moon',
    place: { rows: SHORE_ROWS.map(row => row.replaceAll('d', '.')), theme: 'tide', seed: 71, daylight: 'golden', light: { phase: 'dusk' },
      props: [['palm', 2, 2, 2.6], ['bush', 3, 1, .7], ['boat', 9, 2, .95], ['rockA', 12, 5, .9], ['plank', 11, 1, .16], ['lantern', 4, 2, 1]] },
    camera: { to: [6, 4], span: 9 },
    actors: [
      { id: 'mimi', kind: 'char', model: 'mimi', at: [2, 4], look: [9, 4] },
      { id: 'hero', kind: 'avatar', at: [4, 5], look: [9, 4] },
      { id: 'crabKing', kind: 'char', model: 'crabKing', at: [11, 3], look: [13, 3] },
    ],
    beats: [
      { sfx: 'boop' },
      { turn: 'crabKing', toward: '@hero' },
      { camera: '@crabKing', span: 6, ms: 800, follow: true },
      { walk: 'crabKing', to: [6, 4] },
      { turn: 'crabKing', toward: [6, 7] },
      { say: 'finale.1', frame: ['crabKing', 'hero'], who: 'crabking', face: '🦀' },
      { say: 'finale.2', frame: ['crabKing'], who: 'crabking', face: '🦀' },
      { turn: 'crabKing', toward: [9, 1] },
      { camera: [9, 2], span: 5, ms: 900 },
      { pause: 1200 },
      { turn: 'crabKing', toward: [6, 7] },
      { say: 'film.finale.1', frame: ['crabKing'], who: 'crabking', face: '⛵' },
      { camera: '@mimi', span: 6, ms: 700, follow: true },
      { walk: 'mimi', to: [5, 3] },
      { music: 'score:bloom' },
      { turn: 'mimi', toward: [6, 6] },
      { say: 'film.finale.2', frame: ['mimi', 'crabKing', 'hero'], who: 'mimi', face: '💛' },
      { fx: 'reaction', actor: 'crabKing' },
      { camera: [6, 5], span: 7 },
      { fx: 'toss', prop: 'chestBase', at: '@crabKing', to: [6, 6], height: 0.5 },
      { sfx: 'chest' },
      { fx: 'confetti', at: [6, 6] },
      { say: 'finale.3', frame: ['crabKing', 'hero'], who: 'crabking', face: '🦀' },
      { emote: 'mimi' },
      { emote: 'crabKing' },
      { emote: 'hero' },
      { say: 'finale.4', who: null, face: '🐵' },
    ],
  },
};
