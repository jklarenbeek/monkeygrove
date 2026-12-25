// The friends who come home, the gray echo and the evening that ends the story.
// Every scene shows its piece of mathematics happening: the sea that comes and goes,
// rows that are equal, a fair share, a place between two numbers.
const mimi = (x, z, look) => ({ id: 'mimi', kind: 'char', model: 'mimi', at: [x, z], look });
const hero = (x, z, look) => ({ id: 'hero', kind: 'avatar', at: [x, z], look });
const pal = (id, model, x, z, look) => ({ id, kind: 'creature', model, h: .72, at: [x, z], look });
const say = (key, who, face, frame) => ({ say: 'film.' + key, who, face, frame });
const walk = (id, x, z, go) => ({ walk: id, to: [x, z], ...(go && { go }) });
const turn = (id, x, z) => ({ turn: id, toward: [x, z] });
const hop = emote => ({ emote });
const look = (at, span, ms = 900) => ({ camera: at, span, ms });
const wait = pause => ({ pause });
const count = (n, at) => ({ fx: 'numbers', digits: [String(n)], at });
const spark = at => ({ fx: 'sparkle', at });
const toss = (prop, at, to, height, go) => ({ fx: 'toss', prop, at, to, height, ...(go && { go }) });

export function friendTales(square, beach, grove) {
  // No random decorations on the performers' marks.
  const bare = rows => rows.map(row => row.replaceAll('d', '.'));
  const [plain, shore, green] = [square, beach, grove].map(bare);
  const scene = (id, music, place, camera, actors, beats) => ({ id, music, place, camera, actors, beats });

  return {
    // Chapter 2: adding and taking away.
    dot: scene('dot', 'score:moon', {
      rows: shore, theme: 'tide', seed: 61, daylight: 'morning', startGray: true, light: { phase: 'dawn', weather: 'fog' },
      props: [['palm', 2, 2, 2.5], ['bush', 3, 1, .7], ['rockA', 11, 2, .9], ['shell', 6, 2, .34], ['shell', 7, 6, .34], ['rockB', 11, 4, .5]],
    }, { to: [6, 4], span: 9 }, [
      pal('dot', 'duckling', 9, 4, [9, 7]), mimi(2, 4, [6, 5]), hero(2, 5, [6, 6]),
    ], [
      wait(500), look('@dot', 6, 1300), wait(1000),
      say('dot.1', null, '🌊', ['dot']), say('dot.2', 'dot', '🐥', ['dot']),
      { camera: '@hero', span: 6, follow: true }, walk('mimi', 7, 3, true), walk('hero', 7, 4), turn('hero', 8, 7), turn('mimi', 8, 7), { sfx: 'sparkle' }, spark('@hero'),
      { music: 'score:coast' }, { light: { phase: 'day' } }, { fx: 'bloom', ms: 1500 }, look([8, 4], 9),
      { sfx: 'splash' }, { fx: 'tide', level: .13 }, count('+', [9, 6]), wait(1500),
      { sfx: 'splash' }, { fx: 'tide', level: -.2 }, count('−', [9, 6]), wait(1500),
      { fx: 'tide', level: 0 }, turn('dot', 9, 7), hop('dot'), wait(500),
      say('dot.3', 'mimi', '🐒', ['mimi', 'hero', 'dot']),
      { fx: 'reaction', actor: 'dot' },
      say('dot.4', 'dot', '🐥', ['dot', 'hero']),
      { sfx: 'bloom' }, { fx: 'confetti', at: '@dot' }, hop('dot'), hop('hero'), hop('mimi'), look([8, 4], 9), wait(1100),
    ]),

    // Chapter 4: equal rows, and the song that is in them.
    kiki: scene('kiki', 'score:moon', {
      rows: plain, theme: 'garden', seed: 62, tidy: true, daylight: 'golden', startGray: true, light: { phase: 'dusk', weather: 'fog' },
      props: [['palm', 2, 2, 2.7], ['bush', 9, 1, .7], ['drum', 8, 4, .55], ['flowerPink', 2, 7, .45],
        ...[4, 5, 6].flatMap(x => [3, 4, 5].map(z => ['bananas', x, z, .5, 'heap']))],
    }, { to: [6, 5], span: 9 }, [
      pal('kiki', 'kitten', 8, 3, [8, 8]), mimi(3, 7, [6, 6]), hero(2, 6, [6, 6]),
    ], [
      wait(500), look([7, 4], 6, 1200), wait(1000),
      say('kiki.1', null, '🥁', ['kiki']), say('kiki.2', 'kiki', '🐱', ['kiki']),
      { camera: '@hero', span: 7, follow: true }, walk('hero', 3, 5), turn('hero', 6, 5), look([6, 5], 7),
      { fx: 'clear', name: 'heap' }, { music: 'score:yard' },
      // Three rows of three. The number is what has been counted so far.
      ...[5, 6, 7].flatMap((z, i) => [
        toss('bananas', '@hero', [5, z], .42, true), toss('bananas', '@hero', [6, z], .42, true), toss('bananas', '@hero', [7, z], .42),
        { sfx: 'gong' }, count(3 * (i + 1), [6, z]), hop('kiki'), { fx: 'bloom', level: .34 * (i + 1), ms: 500 }, wait(550),
      ]),
      { light: { phase: 'day' } }, wait(400),
      say('kiki.3', 'mimi', '🎵', ['mimi', 'hero']),
      { fx: 'reaction', actor: 'kiki' }, { sfx: 'gong' }, hop('kiki'),
      say('kiki.4', 'kiki', '🐱', ['kiki']),
      look([6, 5], 10), { fx: 'confetti', at: [8, 4] },
      ...[1, 2, 3].flatMap(() => [{ sfx: 'gong' }, hop('kiki'), hop('hero'), hop('mimi'), wait(430)]),
    ]),

    // Chapter 6: sharing.
    mo: scene('mo', 'score:moon', {
      rows: plain, theme: 'stump', seed: 63, tidy: true, daylight: 'golden', startGray: true, light: { phase: 'dusk', weather: 'fog' },
      props: [['palm', 3, 1, 2.8], ['bush', 2, 2, .7], ['stump', 6, 3, .55], ['basket', 8, 2, .55], ['mushroom', 3, 7, .4],
        ...[5, 6, 7].flatMap(x => [4, 5].map(z => ['coconut', x, z, .4, 'heap']))],
    }, { to: [6, 5], span: 9 }, [
      pal('mo', 'piglet', 7, 3, [7, 7]), mimi(3, 7, [6, 5]), hero(2, 5, [6, 5]),
    ], [
      wait(500), look([6, 4], 6, 1200), walk('mo', 5, 3), walk('mo', 7, 3), turn('mo', 7, 7),
      say('mo.1', null, '🥥', ['mo']), say('mo.2', 'mo', '🐷', ['mo']),
      { camera: '@hero', span: 7, follow: true }, walk('hero', 4, 5), walk('mimi', 6, 7), turn('mimi', 7, 9), turn('hero', 5, 8), look([6, 5], 9),
      { fx: 'clear', name: 'heap' }, { music: 'score:market' },
      // One for you, one for you, one for you, and once more.
      ...[0, 1].flatMap(i => [[4 + i, 6], [6 + i, 8], [8 + i, 4]].flatMap(([x, z]) => [
        toss('coconut', [6, 4], [x, z], .4), { sfx: 'boop' }, count(i + 1, [x, z]), { fx: 'bloom', level: .5 * (i + 1), ms: 500 },
      ])),
      { light: { phase: 'day' } }, hop('mo'), wait(500),
      say('mo.3', 'mimi', '⚖️', ['mimi', 'hero']),
      { fx: 'reaction', actor: 'mo' },
      say('mo.4', 'mo', '🧁', ['mo']),
      { sfx: 'bloom' }, { fx: 'confetti', at: [6, 5] }, look([6, 5], 10), hop('mo'), hop('hero'), hop('mimi'), wait(1100),
    ]),

    // Chapter 7: the numbers between the numbers. At the end Olli sees who is still alone.
    olli: scene('olli', 'score:moon', {
      rows: green, theme: 'vines', seed: 64, tidy: true, daylight: 'morning', startGray: true, light: { phase: 'dusk', blend: .74 },
      props: [['vineArch', 7, 2, 2.4], ['palm', 3, 2, 2.9], ['bush', 10, 2, .7], ['crystal', 4, 3, .6], ['rockA', 13, 5, .8],
        ['lantern', 4, 5, .8], ['lantern', 8, 5, .8]],
    }, { to: [6, 5], span: 9 }, [
      pal('olli', 'owl', 6, 3, [6, 8]), mimi(3, 8, [6, 6]), hero(2, 6, [6, 6]),
      { id: 'crabKing', kind: 'char', model: 'crabKing', at: [14, 8], look: [15, 12] },
    ], [
      wait(500), look('@olli', 6, 1200), wait(1000),
      say('olli.1', null, '🌿', ['olli']), say('olli.2', 'olli', '🦉', ['olli']),
      { camera: '@hero', span: 7, follow: true }, walk('hero', 4, 7), turn('hero', 7, 7), look([6, 5], 8),
      { music: 'score:lanterns' }, { sfx: 'gong' }, count(0, [4, 5]), wait(700), { sfx: 'gong' }, count(1, [8, 5]), wait(900),
      toss('lantern', '@hero', [6, 5], .8), { sfx: 'sparkle' }, spark([6, 5]), count('½', [6, 5]), { fx: 'bloom', level: .5, ms: 700 }, wait(900),
      toss('lantern', '@hero', [5, 5], .8), { sfx: 'sparkle' }, spark([5, 5]), count('¼', [5, 5]), wait(700),
      toss('lantern', '@hero', [7, 5], .8), { sfx: 'sparkle' }, spark([7, 5]), count('¾', [7, 5]), { fx: 'bloom', ms: 700 }, wait(900),
      { light: { phase: 'dusk' } },
      say('olli.3', 'mimi', '✨', ['mimi', 'hero']),
      { fx: 'reaction', actor: 'olli' }, turn('olli', 14, 8),
      say('olli.4', 'olli', '🦉', ['olli']),
      { music: 'score:moon' }, look('@crabKing', 7, 1800), wait(2500),
    ]),

    // Chapter 8: what you have learned stays warm when you visit it.
    gray: scene('gray', 'score:moon', {
      rows: plain, theme: 'hub', seed: 65, daylight: 'morning', startGray: true, light: { phase: 'dusk', blend: .8, weather: 'fog' },
      props: [['portal', 6, 3, 2.1], ['crystal', 3, 3, .9], ['crystal', 9, 3, .9], ['lantern', 2, 6, 1], ['lantern', 10, 6, 1]],
    }, { to: [6, 5], span: 8 }, [
      mimi(3, 7, [7, 5]), hero(4, 6, [7, 6]), { id: 'twin', kind: 'avatar', at: [8, 6], look: [5, 6] },
    ], [
      wait(900), { say: 'story.beat.echo.1', who: null, face: '🌫️', frame: ['hero', 'twin'] },
      { sfx: 'gong' }, hop('hero'), wait(420), { sfx: 'gong' }, hop('twin'), wait(600),
      walk('hero', 5, 6, true), walk('twin', 7, 6), turn('hero', 7, 6), turn('twin', 5, 6), { sfx: 'sparkle' }, spark([6, 6]), wait(600),
      say('gray.1', 'mimi', '👋', ['mimi', 'hero', 'twin']),
      { music: 'score:lanterns' }, { light: { phase: 'dawn' } }, { sfx: 'bloom' }, { fx: 'bloom', level: .8, ms: 1500 }, spark('@twin'), wait(800),
      { say: 'story.beat.echo.2', who: null, face: '✨', frame: ['hero', 'twin'] },
    ]),

    // Chapter 10: everybody is there.
    festival: scene('festival', 'score:stage', {
      rows: green, theme: 'hub', seed: 66, daylight: 'golden', light: { phase: 'dusk', blend: .74 },
      props: [['stall', 4, 2, 1.7], ['gong', 8, 2, 1.3], ['palm', 11, 2, 2.9], ['basket', 6, 2, .5], ['altar', 2, 3, .9],
        ...[[3, 5], [12, 4], [3, 9], [12, 9], [7, 3], [10, 3]].map(([x, z]) => ['lantern', x, z, 1.15])],
    }, { to: [7, 6], span: 12 }, [
      mimi(6, 5, [8, 8]), hero(7, 6, [9, 9]),
      pal('dot', 'duckling', 1, 6, [6, 6]), pal('kiki', 'kitten', 7, 10, [7, 6]), pal('mo', 'piglet', 14, 6, [8, 6]), pal('olli', 'owl', 13, 2, [8, 6]),
      { id: 'crabKing', kind: 'char', model: 'crabKing', at: [14, 8], look: [7, 6] },
    ], [
      wait(900), look([7, 6], 9), walk('dot', 5, 7, true), walk('kiki', 7, 8, true), walk('mo', 9, 6, true), walk('olli', 8, 4),
      say('festival.1', null, '🏮', ['mimi', 'hero', 'dot', 'kiki', 'mo', 'olli']), wait(500),
      { camera: '@crabKing', span: 8, follow: true }, walk('crabKing', 9, 8), turn('crabKing', 7, 6), look([7, 6], 8), wait(500),
      ...['mimi', 'hero', 'dot', 'kiki', 'mo', 'olli'].flatMap((id, i) => [{ sfx: 'gong' }, count(i + 1, '@' + id), hop(id), wait(520)]),
      turn('crabKing', 10, 11),
      say('festival.2', 'crabking', '🦀', ['crabKing', 'mimi', 'dot', 'olli']),
      { sfx: 'chest' }, { fx: 'confetti', at: [7, 6] }, look([7, 6], 8), hop('crabKing'), wait(900),
      turn('mimi', 8, 8),
      say('festival.3', 'mimi', '💛', ['mimi', 'hero', 'crabKing']),
      { fx: 'reaction', actor: 'crabKing' },
      say('festival.4', 'mimi', '🌅', ['mimi', 'hero', 'crabKing']),
      look([7, 6], 9, 1400), { fx: 'confetti', at: [5, 6] }, { fx: 'confetti', at: [9, 6] },
      ...[1, 2, 3].flatMap(() => [{ sfx: 'gong' }, ...['mimi', 'dot', 'mo', 'crabKing'].map(hop), wait(400), ...['hero', 'kiki', 'olli'].map(hop), wait(400)]),
    ]),
  };
}
