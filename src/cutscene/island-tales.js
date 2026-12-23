// Each story is a voluntary detour from a saved win to the garden.
// Positions are authored for the same isometric stage as the opening.
const hero = { id: 'hero', kind: 'avatar', at: [5, 5], look: [8, 6] };
const mimi = { id: 'mimi', kind: 'char', model: 'mimi', at: [7, 4], look: [7, 7] };
const friend = (model, x, z) => ({ id: model, kind: 'creature', model, h: .83, at: [x,z], look: [5,6] });
const say = (key, face, frame) => ({ say: 'tale.' + key, face, frame });
const hop = emote => ({ emote });
const walk = (walk, x, z) => ({ walk, to: [x,z] });
const toss = (prop, at, to, height) => ({ fx: 'toss', prop, at, to, height });
const smile = actor => ({ fx: 'reaction', actor });
const spark = at => ({ fx: 'sparkle', at });
const camera = id => ({ camera: '@' + id, follow: true, ms: 460, span: 5 });

export function islandTales(square, beach) {
  // No random beach decorations on the performers' marks.
  const shore = beach.map(row => row.replaceAll('d', '.'));
  function tale(id, props, actors, beats, daylight = 'golden', coast = false) {
    return {
      id, actors: [hero, ...actors], beats,
      place: { rows: coast ? shore : square, theme: coast ? 'tide' : 'hub', props, daylight, seed: 83 },
      camera: { to: [6, 5], span: 5 },
    };
  }
  const kitchen = building => tale(building, [
    [building + 'Building', 4, 3, 2.25], ['oven', 7, 3, 1.1], ['basket', 5, 6, .48],
    ['flowerYellow', 3, 5, .5], ['lantern', 8, 4, 1.1],
  ], [mimi, friend('bunny', 10, 5)], [
    { sfx: 'boop' }, hop('mimi'), say('knock', '🚪', ['hero','mimi']),
    camera('bunny'), walk('bunny', 7, 5), { turn: 'bunny', toward: [7,7] }, hop('bunny'), { pause: 270 }, hop('bunny'),
    { camera: [6,5], span: 5 }, { sfx: 'sparkle' }, toss('berry', '@bunny', [6, 5], .5),
    spark([6,5]), smile('bunny'), hop('hero'), say('berry', '🐰'),
  ], 'morning');
  return {
    bakery: kitchen('bakery'),
    pizzeria: kitchen('pizzeria'),
    echo: tale('echo', [
      ['gong', 5, 4, 1.5], ['stump', 4, 5, .48], ['crystal', 7, 4, 1.25], ['crystal', 7, 3, .64],
      ['flowerBlue', 6, 6, .45], ['palm', 3, 4, 2.8],
    ], [friend('dragon', 9, 5)], [
      hop('hero'), { sfx: 'gong' }, spark([5,4]), { pause: 450 }, { sfx: 'gong' }, spark([7,4]), say('echo', '🎶', ['hero']),
      camera('dragon'), walk('dragon', 7, 5), { turn: 'dragon', toward: [7,7] }, { sfx: 'gong' }, hop('dragon'), spark('@dragon'),
      { pause: 440 }, smile('dragon'), hop('hero'), hop('dragon'), { sfx: 'gong' }, { fx: 'confetti', at: [6,5] },
      say('duet', '🐉'),
    ], 'breezy'),
    beacon: tale('beacon', [
      ['lighthouse', 5, 3, 2.25], ['rockA', 4, 3, .7], ['shell', 6, 6, .42], ['rockB', 9, 3, .72],
    ], [friend('owl', 10, 4)], [
      { fx: 'gray', ms: 470 }, { pause: 540 }, say('fog', '🌫️', ['hero']),
      { camera: [5,4], span: 6 }, toss('lantern', '@hero', [5, 4], 1.1),
      { sfx: 'bloom' }, spark([5,4]), { fx: 'bloom', ms: 850 }, camera('owl'),
      walk('owl', 7, 4), { turn: 'owl', toward: [7,6] }, smile('owl'), say('home', '🦉'),
    ], 'golden', true),
    splash: tale('splash', [
      ['palm', 4, 3, 2.6], ['shell', 4, 5, .45], ['rockB', 8, 3, .75], ['shell', 8, 5, .42],
    ], [{ id: 'king', kind: 'char', model: 'crabKing', at: [7,4], look: [8,6] }, friend('duckling', 10, 5)], [
      { sfx: 'splash' }, spark('@king'), hop('king'), say('photo', '📷', ['hero','king']),
      camera('duckling'), walk('duckling', 7, 5), { turn: 'duckling', toward: [8,6] }, { turn: 'king', toward: '@duckling' },
      { sfx: 'splash' }, hop('duckling'), spark('@duckling'), { pause: 300 },
      smile('duckling'), hop('king'), hop('hero'), { fx: 'confetti', at: '@king' }, say('duck', '🐥'),
    ], 'noon', true),
    refund: tale('refund', [
      ['stall', 5, 3, 1.7], ['orderBoard', 9, 4, 1.2], ['basket', 4, 5, .5], ['flowerPink', 4, 6, .5],
    ], [mimi, friend('turtle', 8, 6)], [
      { sfx: 'coin' }, toss('coinTray', '@mimi', [6,4], .37), say('coins', '🪙', ['hero','mimi']),
      walk('turtle', 7, 6), { turn: 'turtle', toward: [7,8] }, { turn: 'mimi', toward: '@turtle' }, smile('turtle'),
      { sfx: 'coin' }, spark([6,4]), hop('hero'), say('count', '🐢'),
    ]),
  };
}
