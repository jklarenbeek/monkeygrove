// What the houses show on the screen. Every game has one question, one thing to tap and no clock.
// A wrong try costs nothing: the host only says something useful about it.
import { open, heading, button } from '../ui.js';
import { say } from '../atlas/paper.js';
import { quantity, t } from '../i18n.js';
import { audio } from '../audio.js';
import { fraction, twin } from './games.js';

const faces = ['🥁', '🎺', '🔔', '🎸'];
const clues = {
  mango: ['Hier weeg je fruit.', 'This is where you weigh fruit.'],
  goat: ['Hier gaat de optocht altijd door.', 'This is where the parade never ends.'],
  hammock: ['Hier zoek je kaarten die bij elkaar horen.', 'This is where you find cards that belong together.'],
  pier: ['Hier verbind je de sterren.', 'This is where you connect the stars.'],
  boats: ['Hier kleur je een zeil.', 'This is where you colour a sail.'],
  coconut: ['Hier schenk je drankjes in.', 'This is where you pour drinks.'],
};
// Things to tap. `cls` tells what they look like, `more` adds attributes.
export const tile = (with_, cls, label, more) => ['button', { class: 'hs-tile ' + cls, ...more, on: { click: { action: 'go', with: with_ } } }, label];
const dots = n => ['span', { class: 'hs-dots', 'aria-hidden': 'true' }, Array.from({ length: n }, () => ['i', {}])];
const part = text => {
  const [a, b] = text.split('/');
  return b ? ['span', { class: 'hs-part', role: 'img', 'aria-label': text }, ['b', {}, a], ['b', {}, b]] : text;
};

// One entry for every house. `win` ends the round, `tell` is what the host says.
const games = {
  mango({ goal, fruit, grams }, { win, tell }) {
    const on = new Set();
    let look = -1;
    const weight = n => (grams ? quantity(n % 1000 ? n + ' g' : n / 1000 + ' kg') : String(n));
    const total = () => [...on].reduce((n, i) => n + fruit[i].weight, 0);
    return {
      ask: () => say('Maak de weegschaal recht met fruit.', 'Balance the scales with fruit.'),
      body: () => {
        const now = total();
        return [
          ['div', { class: 'hs-scale', style: `--tilt:${Math.max(-1, Math.min(1, (now - goal) / goal)) * 9}deg` },
            ['div', { class: 'hs-beam' },
              ['div', { class: 'hs-pan' }, ['span', {}, '📦'], ['b', {}, weight(goal)]],
              ['div', { class: 'hs-pan' }, ['span', {}, '🥭'], ['b', {}, weight(now)]]]],
          ['div', { class: 'hs-row hs-fruit' }, fruit.map((f, i) =>
            tile(i, (on.has(i) ? 'on ' : '') + (look === i ? 'look' : ''), [null, '🥭 ', weight(f.weight), goal < 8 && fruit.length < 5 ? dots(f.weight) : ''], { 'aria-pressed': String(on.has(i)) }))],
        ];
      },
      go(i) {
        look = -1;
        on.has(i) ? on.delete(i) : on.add(i);
        audio.sfx('drop', { pitch: 0.85 + i * 0.06 });
        const now = total();
        if (now === goal) win(say('Precies in balans!', 'Perfectly balanced!'));
        else if (on.size) tell(now < goal ? say('Nog te licht.', 'Still too light.') : say('Te zwaar. Haal er iets af.', 'Too heavy. Take something off.'));
      },
      hint() {
        const wrong = [...on].find(i => !fruit[i].part);
        look = wrong ?? fruit.findIndex((f, i) => f.part && !on.has(i));
        tell(wrong == null ? say('Probeer deze eens.', 'Try this one.') : say('Haal deze er eens af.', 'Try taking this one off.'));
      },
    };
  },

  goat(p, { win, tell }) {
    let marks = false,
      done = false;
    const show = v => (p.faces ? faces[v] : String(v));
    const help = () => {
      marks = true;
      tell(p.faces ? say('Kijk welk stukje steeds terugkomt.', 'See which part keeps coming back.') : say('Kijk naar de stapjes ertussen.', 'Look at the steps in between.'));
    };
    return {
      ask: () => say('Wat komt er nu in de optocht?', 'What comes next in the parade?'),
      body: () => [
        ['div', { class: 'hs-row hs-parade' + (done ? ' party' : '') },
          p.row.map((v, i) => [null,
            marks && (p.faces ? i && i % p.unit === 0 : i) ? ['em', {}, p.faces ? '|' : p.steps[i - 1]] : '',
            ['span', { class: 'hs-card' }, show(v)]]),
          ['span', { class: 'hs-card ask' }, done ? show(p.answer) : '?']],
        ['div', { class: 'hs-row' }, p.options.map(v => tile(v, 'big', show(v), { disabled: done }))],
      ],
      go(v) {
        if (p.faces) audio.pad(v);
        if (v !== p.answer) return help();
        done = true;
        win(say('De optocht kan verder!', 'The parade can go on!'));
      },
      hint: help,
    };
  },

  hammock({ cards }, { win, tell }) {
    let up = [],
      look = [];
    const found = new Set();
    const picture = c => (c.dots ? dots(c.dots) : part(c.text));
    return {
      ask: () => say('Zoek twee kaarten die bij elkaar horen.', 'Find two cards that belong together.'),
      body: () => [
        ['div', { class: 'hs-cards' }, cards.map((c, i) => {
          const open = up.includes(i) || found.has(c.pair);
          return tile(i, (found.has(c.pair) ? 'on ' : open ? 'up ' : 'down ') + (look.includes(i) ? 'look' : ''),
            open ? picture(c) : '🐚', { disabled: found.has(c.pair), 'aria-label': open ? c.text || String(c.dots) : say('Kaart ', 'Card ') + (i + 1) });
        })],
      ],
      go(i) {
        look = [];
        if (up.length === 2) up = [];
        if (up.includes(i)) return;
        up.push(i);
        audio.sfx('pick');
        if (up.length < 2) return tell('');
        const [a, b] = up.map(k => cards[k]);
        if (a.pair !== b.pair) return tell(say('Nog niet. Onthoud waar ze liggen!', 'Not yet. Remember where they are!'));
        found.add(a.pair);
        up = [];
        audio.pad(found.size);
        tell(say('Een paar!', 'A pair!'));
        if (found.size * 2 === cards.length) win(say('Alle paren gevonden!', 'You found every pair!'));
      },
      hint() {
        if (up.length === 2) up = [];
        const pair = up.length ? cards[up[0]].pair : cards.find(c => !found.has(c.pair)).pair;
        look = [...cards.keys()].filter(i => cards[i].pair === pair && !up.includes(i));
        tell(say('Probeer hier eens.', 'Try here.'));
      },
    };
  },

  pier({ picture, step, first, length, stars }, { win, tell }) {
    let at = 0,
      look = false;
    const onward = n => say(`Van ${n} spring je ${step} verder.`, 'From {0}, jump {1} further.', n, step);
    const line = (a, b) => ['line', { x1: stars[a].x, y1: stars[a].y, x2: stars[b].x, y2: stars[b].y }];
    return {
      ask: () => say('Verbind de sterren. Tel verder:', 'Connect the stars. Keep counting:') + ` ${first}, ${first + step}, ${first + 2 * step} …`,
      body: () => {
        const done = at === length;
        return [
          ['div', { class: 'hs-sky' + (done ? ' done' : '') },
            ['svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true' },
              Array.from({ length: Math.max(0, at - 1) }, (_, i) => line(i, i + 1)),
              done ? (picture.join || [[length - 1, 0]]).map(([a, b]) => line(a, b)) : ''],
            stars.map((s, i) => tile(i, 'star ' + (i < at ? 'on ' : '') + (look && i === at ? 'look' : ''), String(s.n), { style: `--x:${s.x}%;--y:${s.y}%`, disabled: done }))],
        ];
      },
      go(i) {
        if (i < at) return;
        look = false;
        if (i !== at) return tell(onward(at ? stars[at - 1].n : first - step));
        audio.pad(at++ % 8);
        tell('');
        if (at === length) win(say(`Kijk, ${picture.name[0]}!`, 'Look, {0}!', say(...picture.name)) + ' ' + picture.icon);
      },
      hint() {
        look = true;
        tell(say('Deze ster is de volgende.', 'This star is next.'));
      },
    };
  },

  boats({ wide, high, colours, turn, cells, goal }, { win, tell }) {
    const mine = goal.map(() => 0);
    let look = -1;
    const names = () => [say('wit vak', 'white square'), say('rood vak', 'red square'), say('geel vak', 'yellow square'), say('blauw vak', 'blue square')];
    const marks = ['', '●', '▲', '■'];
    return {
      ask: () => (turn ? say('Maak de andere helft van het zeil, een halve slag gedraaid.', 'Make the other half of the sail, turned half way round.')
        : say('Maak de andere helft van het zeil als een spiegelbeeld.', 'Make the other half of the sail as a mirror image.')),
      body: () => [
        ['div', { class: 'hs-sail', style: `--wide:${wide * 2}` },
          Array.from({ length: high * wide * 2 }, (_, k) => {
            const y = Math.floor(k / wide / 2),
              x = k % (wide * 2),
              i = y * wide + (x % wide),
              mark = look >= 0 && (x < wide ? i === twin(look, wide, high, turn) : i === look) ? ' look' : '';
            if (x < wide) return ['span', { class: `hs-cloth c${cells[i]}${mark}`, role: 'img', 'aria-label': names()[cells[i]] }, marks[cells[i]]];
            return tile(i, `hs-cloth c${mine[i]}${mark}${x === wide ? ' fold' : ''}`, marks[mine[i]], { 'aria-label': `${y + 1}, ${(x % wide) + 1}: ${names()[mine[i]]}` });
          })],
      ],
      go(i) {
        look = -1;
        mine[i] = (mine[i] + 1) % (colours + 1);
        audio.sfx('drop', { pitch: 0.8 + mine[i] * 0.15 });
        tell('');
        if (mine.every((c, k) => c === goal[k])) win(say('Hijs het zeil!', 'Hoist the sail!'));
      },
      hint() {
        look = mine.findIndex((c, k) => c !== goal[k]);
        tell(say('Deze twee vakken horen bij elkaar.', 'These two squares belong together.'));
      },
    };
  },

  coconut({ whole, scoops, goal, plain }, { win, tell }) {
    const poured = [];
    let line = scoops.length === 1;
    const total = () => poured.reduce((a, b) => a + b, 0);
    const name = n => (plain ? String(n) : fraction(n, whole));
    return {
      ask: () => (plain ? say(`Schenk precies ${goal} scheppen in het glas.`, 'Pour exactly {0} scoops into the glass.', goal)
        : say(`Maak het glas precies ${name(goal)} vol.`, 'Fill exactly {0} of the glass.', name(goal))),
      body: () => [
        ['div', { class: 'hs-bar' },
          ['div', { class: 'hs-glass', role: 'img', 'aria-label': name(total()), style: `--full:${(total() / whole) * 100}%;--goal:${(goal / whole) * 100}%;--lines:${whole}` },
            ['i', { class: 'milk' }], ['i', { class: 'lines' }], line ? ['i', { class: 'goal' }] : ''],
          ['div', { class: 'hs-row' },
            scoops.map(n => tile(n, 'scoop', [null, '🥥 ', part(name(n))])),
            tile(0, 'undo', '↶', { disabled: !poured.length, 'aria-label': say('Terug', 'Back') })]],
      ],
      go(n) {
        if (!n) poured.pop();
        else if (total() + n > whole) return tell(say('Dan loopt het glas over!', 'That would spill over!'));
        else poured.push(n);
        audio.sfx(n ? 'splash' : 'drop');
        const now = total();
        tell(now > goal ? say('Dat is te veel. Haal er weer wat uit.', 'That is too much. Take some out again.') : '');
        if (now === goal) win(say('Proost!', 'Cheers!'));
      },
      hint() {
        line = true;
        tell(say('Schenk tot de rode streep.', 'Pour up to the red line.'));
      },
    };
  },

  crab({ answer, options }, { win, tell, houses }) {
    let off = [],
      clue = !audio.desk;
    const song = audio.desk?.songs.find(s => s.id === answer);
    if (song) audio.desk.cut(song);
    return {
      ask: () => (clue ? say(...clues[answer]) : say('Luister! Van welk huis is dit lied?', 'Listen! Which house does this song belong to?')),
      body: () => [
        ['div', { class: 'hs-row' }, options.map(id => {
          const h = houses.find(x => x.id === id);
          return tile(id, 'house', [null, ['span', {}, h.icon], say(...h.name)], { disabled: off.includes(id) });
        })],
      ],
      go(id) {
        if (id === answer) return win(say('Goed geluisterd!', 'Well listened!'));
        off.push(id);
        tell(say('Dat lied klinkt anders. Luister nog eens.', 'That song sounds different. Listen again.'));
      },
      hint() {
        clue = true;
      },
    };
  },
};

export const frame = (title, stars, content, hint) => [
  ['section', { class: 'hs-panel card' },
    ['header', {},
      ['button', { class: 'hs-back', id: 'house-back', 'aria-label': say('Terug', 'Back'), on: { click: 'back' } }, '‹'],
      ['div', { class: 'hs-title' }, heading(title), stars ? ['span', { class: 'hs-stars', 'aria-hidden': 'true' }, stars] : ''],
      hint ? ['button', { class: 'hs-back', id: 'house-hint', 'aria-label': say('Hulp', 'Help'), on: { click: 'hint' } }, '💡'] : ['span', { class: 'hs-gap' }]],
    ...content],
];
export const look = { className: 'house-screen' };
export const count = n => '★'.repeat(n);

// How hard the game is, as one to four stars.
export const levels = level => ['div', { class: 'hs-row', role: 'group', 'aria-label': say('Hoe moeilijk?', 'How hard?') }, [0, 1, 2, 3].map(n =>
  ['button', { class: 'hs-tile level' + (n === level ? ' on' : ''), 'aria-pressed': String(n === level), 'aria-label': `${n + 1} / 4`, on: { click: { action: 'level', with: n } } }, count(n + 1)])];

// The host tells what you can do here, and the child can choose how hard it is.
export function welcome(house, { level, plays, onLevel, onPlay, onBack }) {
  return open(() => frame(house.icon + ' ' + say(...house.name), '', [
    ['p', { class: 'hs-ask' }, say(...house.hello)],
    levels(level),
    button('house-play', 'green big', 'play', say('Speel mee', 'Join in')),
    plays ? ['p', { class: 'hs-tell' }, say(`Al ${plays} keer gespeeld`, 'Played {0} [time/times]', plays)] : '',
  ]), { back: onBack, play: onPlay, level: n => onLevel((level = n)) }, look);
}

// Plays `rounds` puzzles after each other. `deal` makes a puzzle, `onWin` hears about every right answer.
// `make` turns the puzzle into a game, and is only needed for the games of the club.
export function play(house, { rounds, deal, houses, onWin, onDone, onBack, title = house, make = games[house.id] }) {
  let round = 0,
    note = '',
    closed = false,
    solved, receipt, game, draw;
  const collect = () => {
    if (!solved || receipt || closed) return;
    receipt = onWin(solved);
    note = [solved.text.replace(/\.$/, ''), receipt || t('garden.reward_error')].join(' · ');
    // The tiles are inert now. Reveal the next action after the panel redraws,
    // including wins from a delayed beat or a tap on the dance floor.
    queueMicrotask(() => {
      if (!closed && solved) document.getElementById(receipt ? 'house-next' : 'house-retry')?.focus();
    });
  };
  const start = () => {
    const current = round;
    note = '';
    solved = receipt = null;
    game = make(deal(round), {
      houses,
      // For a game that changes by itself, for example when the band reaches the next bar.
      draw: () => draw?.(),
      // The same as a tap on the panel, for a tap in the room.
      act(value) {
        if (!solved && !closed && current === round) game.go(value);
        draw();
      },
      tell: text => { if (!solved && current === round) note = text; },
      win(text, rhythm) {
        if (closed || solved || round !== current) return;
        round++;
        solved = { text, rhythm, done: round === rounds };
        collect();
      },
    });
  };
  start();
  return (draw = open(() => frame(title.icon + ' ' + say(...title.name), count(round) + '☆'.repeat(rounds - round), [
    ['p', { class: 'hs-ask' }, game.ask()],
    ['div', { class: 'hs-game', inert: !!solved }, ...game.body()],
    ['p', { class: 'hs-tell' + (solved ? ' won' : ''), role: solved && !receipt ? 'alert' : 'status' }, note || ' '],
    receipt ? button('house-next', 'green big', 'next', say('Verder', 'Next')) :
      solved ? button('house-retry', 'sun big', 'retry', '↻ ' + t('result.retry')) : '',
  ], !solved), {
    back: () => { closed = true; onBack(); },
    hint: () => game.hint(),
    go: value => solved || game.go(value),
    retry: collect,
    next: () => {
      if (!receipt || closed) return;
      if (!solved.done) return start();
      closed = true;
      onDone();
    },
  }, look));
}

// `extra` are nodes for what else you can do now, `acts` what they do.
export function party(house, { bananas, seed, gift, onGarden, onAgain, onBack, title = house, away = say('Rondkijken', 'Look around'), extra = () => [], acts }) {
  return open(() => frame(title.icon + ' ' + say(...title.name), '', [
    ['p', { class: 'hs-cheer' }, '🎉 🍌 +' + bananas],
    ['p', { class: 'hs-ask' }, say('Goed gedaan!', 'Well done!')],
    seed ? ['p', { class: 'hs-tell won', id: 'house-seed' }, seed] : '',
    gift ? ['p', { class: 'hs-tell won' }, '🎁 ' + say('Kijk, er staat iets nieuws in huis!', 'Look, there is something new in the house!')] : '',
    ...extra(),
    onGarden ? button('house-garden', 'green', 'garden', '🌱 ' + t('result.plant')) : '',
    ['div', { class: 'hs-row' }, button('house-done', 'soft', 'back', away), button('house-again', 'green', 'again', say('Nog eens', 'Again'))],
  ]), { back: onBack, again: onAgain, garden: onGarden, ...acts }, look);
}
