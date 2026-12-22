// How the games of the Crab Club look and answer. Each entry gets a puzzle and returns what play.js
// needs: a question, things to tap, and what happens then. `club` holds the floor, the band and the
// guests, see club.js.
import { say } from '../../atlas/paper.js';
import { audio } from '../../audio.js';
import { tile } from '../play.js';
import { has, steps } from '../../music/beach/floor.js';
import { advice, built, granted, groups, speeds } from './puzzles.js';
import { rhythms } from './rhythms.js';

export const band = [
  { icon: '🥁', name: ['Trommel', 'Drum'] },
  { icon: '🔔', name: ['Koebel', 'Cowbell'] },
  { icon: '🪕', name: ['Bas', 'Bass'] },
  { icon: '🎸', name: ['Gitaar', 'Guitar'] },
];
const sliders = [band[0], band[2], band[3], { icon: '🎺', name: ['Melodie', 'Tune'] }];
const loud = () => [say('stil', 'silent'), say('zacht', 'soft'), say('hard', 'loud')];
const again = (id, label) => ['button', { class: 'hs-tile cl-hear', id, on: { click: { action: 'go', with: id } } }, '▶ ' + label];

// The eight steps of one row, as two lines of four. Young children only get the beats.
export function pads({ mask, row, four, count, look = -1 }) {
  return ['div', { class: 'cl-pads row' + row }, (four ? [0, 2, 4, 6] : [0, 1, 2, 3, 4, 5, 6, 7]).map(x => {
    const on = has([mask], 0, x),
      name = count || x % 2 === 0 ? String(count ? x + 1 : x / 2 + 1) : say('en', 'and');
    return ['button', { class: 'cl-pad' + (x % 2 ? ' off' : '') + (on ? ' on' : '') + (look === x ? ' look' : ''), 'data-step': x, 'aria-pressed': String(on), on: { click: { action: 'go', with: x } } }, name];
  })];
}

function drumGuide(mask) {
  const name = say(...band[0].name);
  return ['div', { class: 'cl-reference row0', role: 'img', 'aria-label': `${name} · ${steps(mask).map(x => x + 1).join(', ')}` },
    ['b', { 'aria-hidden': 'true' }, band[0].icon + ' ' + name],
    ['div', { class: 'cl-ref-tiles', 'aria-hidden': 'true' }, Array.from({ length: 8 }, (_, x) => {
      const on = has([mask], 0, x);
      return ['span', { class: 'cl-ref-tile' + (on ? ' on' : ''), 'data-step': x }, x + 1, ['i', {}]];
    })]];
}
export const sheet = (set, look, withPace, bpm, act = 'go') => [
  ['div', { class: 'cl-desk' }, groups.map((g, i) => {
    const name = say(...sliders[i].name);
    return ['div', { class: 'cl-slide', role: 'group', 'aria-label': name },
      [2, 1, 0].map(v => ['button', {
        class: 'cl-notch' + (set[g] === v ? ' on' : '') + (look?.[0] === g && look[1] === v ? ' look' : ''), 'aria-pressed': String(set[g] === v), 'aria-label': `${name}: ${loud()[v]}`, on: { click: { action: act, with: [g, v] } },
      }, set[g] === v ? sliders[i].icon : ['🔇', '🔈', '🔊'][v]]),
      ['small', { 'aria-hidden': 'true' }, name]];
  })],
  withPace ? ['div', { class: 'hs-row cl-pace', role: 'group', 'aria-label': say('Tempo', 'Tempo') }, speeds.map((s, v) => ['button', {
    class: 'hs-tile' + (set.pace === v ? ' on' : '') + (look?.[0] === 'pace' && look[1] === v ? ' look' : ''), 'aria-pressed': String(set.pace === v), 'aria-label': [say('langzamer', 'slower'), say('gewoon', 'normal'), say('sneller', 'faster')][v], on: { click: { action: act, with: ['pace', v] } },
  }, ['🐢', '🚶', '🐇'][v] + (bpm ? ' ' + bpm * s : '')])] : '',
];

const noteNames = () => say('do, re, mi, fa, sol, la, si, do', 'do, re, mi, fa, sol, la, ti, do').split(', ');

export const games = {
  // Floor Band: the crab asks for one row, and everything you laid before keeps playing.
  beat({ row, kind, numbers: [a, b, c, d], numbers, goal, four }, { win, tell, act, club }) {
    const who = say(...band[row].name),
      secret = kind === 'ear', reference = ['rest', 'slide', 'back'].includes(kind);
    let look = -1,
      example = false;
    const listen = on => {
      example = on;
      club.lay(on ? club.own.map((m, i) => (i === row ? goal : m)) : club.own);
      club.show({ beat: on && !club.sound ? null : club.own, secret: on && club.sound ? row : undefined, look: undefined });
      if (on && !club.sound) club.show({ beat: club.own.map((m, i) => (i === row ? goal : m)) });
    };
    listen(secret);
    club.tapped = at => at.row === row && !(four && at.x % 2) && act(at.x);
    return {
      ask: () => `${band[row].icon} ${who}: ` + ({
        one: () => say(`speel alleen op tel ${a}.`, 'play only on beat {0}.', a),
        two: () => say(`speel op tel ${a} en tel ${b}.`, 'play on beat {0} and beat {1}.', a, b),
        all: () => say('speel op elke tel.', 'play on every beat.'),
        between: () => say('speel precies tussen de tellen in.', 'play exactly in between the beats.'),
        ear: () => say('luister naar het voorbeeld en leg het na.', 'listen to the example and copy it.'),
        jump: () => say(`begin op tegel ${a} en spring steeds ${b} tegels verder.`, 'start on tile {0} and keep jumping {1} tiles on.', a, b),
        rest: () => say('speel op elke tegel waar de trommel stil is.', 'play on every tile where the drum is silent.'),
        slide: () => say(`schuif het ritme van de trommel ${a} naar rechts. Wat eraf valt, komt vooraan terug.`, 'slide the rhythm of the drum {0} to the right. What drops off comes back at the front.', a),
        back: () => say('spiegel de verlichte trommeltegels. Tegel 1 wordt 8, 2 wordt 7, enzovoort.', 'mirror the lit drum tiles. Tile 1 goes to 8, 2 to 7, and so on.'),
        fill: () => say(`vul de maat met noten van ${numbers.join(' + ')} tegels. Zet aan waar elke noot begint.`, 'fill the bar with notes of {0} tiles. Switch on where each note begins.', numbers.join(' + ')),
      })[kind](),
      body: () => [
        ['div', { class: 'hs-row cl-band', 'aria-hidden': 'true' }, band.map((p, i) => ['span', { class: 'cl-chip row' + i + (i === row ? ' on' : '') + (i < row ? ' done' : '') }, p.icon])],
        reference ? drumGuide(club.own[0]) : '',
        pads({ mask: club.own[row], row, four, count: reference || numbers.length && !['one', 'two'].includes(kind), look }),
        secret ? again('example', example ? say('Nu jij', 'Your turn') : say('Voorbeeld', 'Example')) : '',
      ],
      go(x) {
        look = -1;
        if (x === 'example') return listen(!example);
        club.toggle(row, x);
        listen(false);
        const mine = club.own[row];
        if (mine === goal) {
          club.room.cheer();
          win([say('Dat swingt!', 'That swings!'), say('Hoor ze eens samen!', 'Hear them together!'), say('De vloer trilt!', 'The floor is shaking!'), say('Je eigen band speelt!', 'Your very own band is playing!')][row]);
        } else tell(steps(mine).length === steps(goal).length ? (secret ? say('Bijna. Luister nog eens goed.', 'Almost. Listen closely once more.') : say('Nog niet helemaal. Welke tegel moet verhuizen?', 'Not quite yet. Which tile has to move?')) : '');
      },
      hint() {
        listen(false);
        const mine = club.own[row];
        look = steps(mine ^ goal)[0];
        club.show({ look: [row, look] });
        tell(has([mine], 0, look) ? say('Zet deze tegel uit.', 'Switch this tile off.') : say('Zet deze tegel aan.', 'Switch this tile on.'));
      },
    };
  },

  // Party Night: a guest has a wish. When the panel is right, the whole band drops in on the one.
  party({ wish, guest, words, level }, { win, tell, draw, club }) {
    let look = null,
      counting = false,
      done = false;
    return {
      ask: () => `${guest.icon} “${words()}”`,
      body: () => {
        const ready = granted(wish, club.set);
        return [...sheet(club.set, look, level > 1, level === 3 && club.bpm % 4 === 0 && club.bpm),
          done ? '' : ['button', { class: 'btn cl-drop ' + (ready ? 'green' : 'soft'), id: 'club-drop', disabled: !ready || counting, on: { click: { action: 'go', with: 'drop' } } }, '💥 ' + (counting ? say('Wacht op tel 1…', 'Wait for beat 1…') : say('Laat maar horen!', 'Let them hear it!'))]];
      },
      go(what) {
        look = null;
        if (what !== 'drop') {
          club.slide(...what);
          tell(granted(wish, club.set) ? say('Precies wat ik bedoel!', 'Exactly what I mean!') : '');
          return;
        }
        if (counting) return;
        counting = true;
        club.after(club.drop(), () => {
          done = true;
          club.room.cheer();
          club.room.thrill();
          win(say('Iedereen springt op tel 1!', 'Everybody jumps on beat 1!'));
          draw();
        });
      },
      hint() {
        look = advice(wish, club.set);
        if (look) tell(say('Probeer deze schuif eens.', 'Try this slider.'));
        else look = null;
      },
    };
  },

  // Chord Dance: friends stand on the notes of the floor.
  chord(q, { win, tell, draw, club }) {
    const { kind, half } = q,
      friends = club.friends;
    let on = q.start ? [...q.start] : [...(q.given || [])],
      at = 0,
      look = -1,
      pick = -1,
      clue = !club.sound;
    const sound = (list, gap = 0) => club.sing(list, half, gap);
    const all = { higher: () => sound(q.tiles, 3), lower: () => sound(q.tiles, 3), walk: () => sound(q.tune, 2), mood: () => sound(q.tiles), home: () => sound(q.road ?? [[0, 4, 7], [5, 9, 12], [7, 11, 2]], 4) };
    const stand = () => {
      const open = { higher: clue || q.easy ? q.tiles : [], walk: [], mood: q.tiles, home: pick >= 0 ? q.options[pick] : [] };
      open.lower = open.higher;
      club.stage(open[kind] ?? on, half, look);
    };
    stand();
    all[kind]?.();
    const key = i => {
      const name = half ? String(i) : noteNames()[i],
        here = on.includes(i);
      return ['button', { class: `cl-key n${half ? i % 12 : i}` + (here ? ' on' : '') + (look === i ? ' look' : ''), 'data-note': i, 'aria-pressed': String(here), 'aria-label': name, on: { click: { action: 'go', with: i } } }, here && kind !== 'walk' ? friends[on.indexOf(i)]?.icon || '🎵' : name];
    };
    const keys = () => ['div', { class: 'cl-keys' + (half ? ' half' : '') }, Array.from({ length: half ? 13 : 8 }, (_, i) => key(i))];
    const replay = () => again('hear', say('Nog eens', 'Again'));
    const right = text => {
      look = -1;
      club.room.thrill();
      win(text);
    };
    const happy = () => say('Blij, dat heet majeur', 'Happy, that is called major'),
      sad = () => say('Droevig, dat heet mineur', 'Sad, that is called minor');
    return {
      ask: () => ({
        higher: () => say('Wie zingt het hoogst?', 'Who sings the highest?'),
        lower: () => say('Wie zingt het laagst?', 'Who sings the lowest?'),
        walk: () => say('Luister en loop het wijsje na.', 'Listen, then walk the tune yourself.'),
        skip: () => say('Maak een akkoord: sla steeds één tegel over.', 'Make a chord: skip one tile each time.'),
        mood: () => say('Klinkt dit akkoord blij of droevig?', 'Does this chord sound happy or sad?'),
        make: () => (q.want === 'happy' ? say('Maak een blij akkoord. Sla steeds één tegel over.', 'Make a happy chord. Skip one tile each time.') : say('Maak een droevig akkoord. Sla steeds één tegel over.', 'Make a sad chord. Skip one tile each time.')),
        half: () => (q.want === 'happy' ? say('Maak een blij akkoord: 4 tegels verder en dan nog 3.', 'Make a happy chord: 4 tiles on and then 3 more.') : say('Maak een droevig akkoord: 3 tegels verder en dan nog 4.', 'Make a sad chord: 3 tiles on and then 4 more.')),
        change: () => (q.want === 'happy' ? say('Dit klinkt droevig. Verplaats één vriend, dan wordt het blij.', 'This sounds sad. Move one friend and it turns happy.') : say('Dit klinkt blij. Verplaats één vriend, dan wordt het droevig.', 'This sounds happy. Move one friend and it turns sad.')),
        home: () => say('Het lied is onderweg. Welk akkoord brengt het thuis?', 'The song is on its way. Which chord brings it home?'),
      })[kind](),
      body: () => {
        if (kind === 'higher' || kind === 'lower') return [['div', { class: 'hs-row' }, friends.slice(0, 2).map((f, i) => tile(i, 'big' + (look === i ? ' look' : ''), [null, f.icon, clue ? ' ' + noteNames()[q.tiles[i]] : '']))], replay()];
        if (kind === 'mood') return [['div', { class: 'hs-row' }, q.options.map(o => tile(o, 'cl-mood' + (look === o ? ' look' : ''), o === 'happy' ? '😄 ' + say('blij', 'happy') : '😢 ' + say('droevig', 'sad')))], replay()];
        if (kind === 'home') return [['div', { class: 'hs-row' }, q.options.map((o, i) => tile(i, 'big' + (pick === i ? ' on' : '') + (look === i ? ' look' : ''), String(i + 1), { 'aria-pressed': String(pick === i) }))],
          ['div', { class: 'hs-row' }, replay(), ['button', { class: 'hs-tile', id: 'club-home', disabled: pick < 0, on: { click: { action: 'go', with: 'home' } } }, '🏠 ' + say('Deze!', 'This one!')]]];
        return [keys(), kind === 'walk' ? replay() : ''];
      },
      go(v) {
        look = -1;
        if (v === 'hear') return all[kind]();
        if (kind === 'higher' || kind === 'lower') {
          sound([q.tiles[v]]);
          if (v === q.answer) {
            clue = true;
            stand();
            right(kind === 'higher' ? say('Ja! Hoe verder op de ladder, hoe hoger de toon.', 'Yes! The further up the ladder, the higher the note.') : say('Ja! Hoe verder terug op de ladder, hoe lager de toon.', 'Yes! The further down the ladder, the lower the note.'));
          } else tell(say('Luister nog eens naar allebei.', 'Listen to both of them again.'));
          return;
        }
        if (kind === 'mood') {
          if (v === q.answer) right((v === 'happy' ? happy() : sad()) + '!');
          else {
            all.mood();
            tell(say('Luister nog eens. Schijnt de zon of regent het?', 'Listen again. Is the sun shining or is it raining?'));
          }
          return;
        }
        if (kind === 'home') {
          if (v !== 'home') {
            pick = v;
            stand();
            return sound([q.road?.[2] ?? [7, 11, 2], q.options[v]], 4);
          }
          if (pick === q.answer) right(say('Thuis! Een lied eindigt graag op het akkoord waar het begon.', 'Home! A song likes to end on the chord where it began.'));
          else tell(say('Dit klinkt nog niet klaar. Probeer een ander.', 'This does not sound finished yet. Try another one.'));
          return;
        }
        if (kind === 'walk') {
          sound([v]);
          if (v !== q.tune[at]) return tell(say('Bijna. Was die hoger of lager?', 'Almost. Was it higher or lower?'));
          at++;
          on = [v];
          stand();
          tell('');
          if (at === q.tune.length) right(say('Precies zo, en weer terug op do!', 'Just like that, and back on do!'));
          return;
        }
        if (q.given.includes(v)) return tell(say('Deze vriend staat al goed.', 'This friend is already in the right place.'));
        if (on.includes(v)) on = on.filter(n => n !== v);
        else if (on.length === 3) return tell(say('Er staan al drie vrienden. Tik er eerst één weg.', 'Three friends are standing already. Tap one away first.'));
        else {
          on.push(v);
          sound(on.length === 3 ? on : [v]);
        }
        stand();
        tell('');
        if (on.length < 3) return;
        if (built(q, on)) {
          club.after(0.9, () => club.sing([...on].sort((a, b) => a - b), half, 1));
          right(kind === 'skip' ? say('Drie vrienden, één akkoord!', 'Three friends, one chord!') : (q.want === 'happy' ? happy() : sad()) + '!');
        } else tell(say('Hoor je het wringen? Verplaats een vriend.', 'Can you hear it clash? Move a friend.'));
      },
      hint() {
        if (kind === 'higher' || kind === 'lower') {
          clue = true;
          look = q.answer;
          tell(say('Kijk op de vloer: rechts is hoger.', 'Look at the floor: right is higher.'));
        } else if (kind === 'mood') {
          look = q.answer;
          tell(say('Een blij akkoord begint met de grootste sprong.', 'A happy chord begins with the bigger jump.'));
        } else if (kind === 'home') {
          look = q.answer;
          if (pick === look) tell(say('Ja, kies deze maar.', 'Yes, choose this one.'));
          else tell(say('Hoor dit akkoord eens.', 'Have a listen to this chord.'));
        } else if (kind === 'walk') {
          look = q.tune[at];
          sound([look]);
          tell(say('Hier gaat het verder.', 'It goes on here.'));
        } else {
          // The goal that is nearest to what stands there already.
          const goal = [...q.goals].sort((a, b) => b.filter(n => on.includes(n)).length - a.filter(n => on.includes(n)).length)[0],
            wrong = on.find(n => !goal.includes(n));
          look = on.length === 3 || (wrong !== undefined && !goal.some(n => !on.includes(n))) ? wrong : goal.find(n => !on.includes(n));
          tell(on.includes(look) ? say('Tik deze vriend weg.', 'Tap this friend away.') : say('Zet hier een vriend neer.', 'Put a friend here.'));
        }
        stand();
        draw();
      },
    };
  },

  // Which rhythm? The band plays without the tune, and the floor shows who strikes when.
  rhythm({ answer, options }, { win, tell, club }) {
    const r = rhythms.find(x => x.id === answer);
    let off = [],
      clue = !club.sound,
      look = '';
    club.hear(r, false);
    return {
      ask: () => (clue ? say(...r.listen) : say('Luister en kijk naar de vloer. Welk ritme is dit?', 'Listen and watch the floor. Which rhythm is this?')),
      body: () => [['div', { class: 'hs-row' }, options.map(id => {
        const x = rhythms.find(y => y.id === id);
        return tile(id, 'house' + (look === id ? ' look' : ''), [null, ['span', {}, x.icon], say(...x.name)], { disabled: off.includes(id) });
      })]],
      go(id) {
        if (id !== answer) {
          off.push(id);
          const x = rhythms.find(y => y.id === id);
          return tell(`${say(...x.name)}? ` + say(...x.listen));
        }
        club.hear(r, true);
        club.name(answer);
        club.room.cheer();
        win(`${r.icon} ${say(...r.name)} · ${say(...r.from)}. ` + (clue ? '' : say(...r.listen)));
      },
      hint() {
        if (clue) look = answer;
        clue = true;
        tell(audio.desk ? say('Let hierop als je luistert.', 'Listen out for this.') : '');
      },
    };
  },
};
