// The clock at home, the wheels below it and the island of the thirteenth hour. No question here has
// a time limit, and the real time of day never closes anything.
import { open } from '../ui.js';
import { say } from '../atlas/paper.js';
import { hidden } from '../atlas/dial.js';
import { icon, sky } from '../voyage/sky.js';
import { stand } from '../screens/figures.js';
import { closeScreen } from '../screens/core.js';
import { loadActivity } from '../scenes/load.js';
import { readAlbum } from '../chorus/album.js';
import { story } from '../chorus/book.js';
import { activeProfile, persistNow, settings } from '../state.js';
import { playerCourse } from '../language/curricula.js';
import { loadCourse } from '../language/course.js';
import { audio } from '../audio.js';
import { t } from '../i18n.js';
import { prizeText } from '../atlas/seedprize.js';
import { saveDiscovery } from './reward.js';
import { advice, next, nextReading, reading, sum, where, within } from './wheels.js';
import { clock, quarters, readClock, total } from './state.js';
import './clock.css';

const button = (id, kind, action, label, more) => ['button', { id, type: 'button', class: kind, ...more, on: { click: action } }, label];
const paper = (title, ...content) => [['section', { class: 'at-paper ck-paper' },
  ['header', {}, button('atlas-close', 'at-back', 'close', '‹', { 'aria-label': say('Terug', 'Back') }), ['h2', {}, title]], ...content]];
const show = (view, actions, cls) => open(view, actions, { className: 'at-screen ck-screen ' + cls });
const round = n => Math.round(n * 100) / 100;
const spot = (part, r, m = 100) => [round(m + r * Math.sin(part * 2 * Math.PI)), round(m - r * Math.cos(part * 2 * Math.PI))];
function reward(g, p, kind, value) {
  if (g.mode !== 'hub' || g.profile !== p || activeProfile() !== p) return null;
  const result = saveDiscovery(p, kind, value, persistNow);
  if (result?.prize) g.refreshHudCounts();
  if (!result) queueMicrotask(() => document.getElementById('ck-retry')?.focus());
  return result;
}

function receipt(result) {
  if (!result) return ['div', { class: 'ck-reward' },
    ['div', { class: 'at-receipt', role: 'alert' }, t('garden.reward_error')],
    button('ck-retry', 'at-mint', 'retry', '↻ ' + t('result.retry'))];
  if (!result.prize) return '';
  return ['div', { class: 'ck-reward' },
    ['div', { class: 'at-receipt', role: 'status' }, prizeText(result.prize)],
    result.prize.seed == null ? '' : button('ck-plant', 'at-mint', 'plant', '🌱 ' + t('result.plant'))];
}

function plant(g, p, result, back) {
  if (result?.prize?.seed != null && g.profile === p && p === activeProfile() && g.mode === 'hub') {
    g.atlas.openGarden(g, result.prize.seed + 1, back);
  }
}

// The sky behind the hands: sunrise until noon, and after that the way to the evening.
const horizon = late => {
  const path = (fill, d) => ['path', { fill, d }];
  return ['g', { 'clip-path': 'url(#ck-round)' },
    ...(late ? ['#c9b8f0', '#f3c3d6', '#ffdcae'] : ['#a9e2fa', '#cdeffb', '#fff0c4']).map((c, i) => path(c, `M48 ${48 + i * 24}h104v26h-104z`)),
    ['circle', { cx: late ? 128 : 74, cy: 120, r: 13, fill: late ? '#ff9b62' : '#ffd451' }],
    path(late ? '#7b86cf' : '#5cc3dc', 'M48 120h104v32h-104z'),
    path('#ffffff90', late ? 'M118 124h20v2h-20zM122 130h12v2h-12z' : 'M64 124h20v2h-20zM68 130h12v2h-12z'),
    path(late ? '#5e9a78' : '#7cc96f', late ? 'M62 116h30v8h-30zM68 111h18v6h-18z' : 'M102 116h30v8h-30zM108 111h18v6h-18z')];
};

// What the hours are made of: the sky with its voyages, three books and Kiki of the band.
const pictures = {
  sea: sky,
  books: () => `<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#ffe2b0" d="M0 0h64v64H0z"/><path fill="#c98a52" d="M0 52h64v12H0z"/>${[['#4c7fd0', 10, 14], ['#d9574b', 25, 9], ['#3f9d7a', 40, 17]].map(([c, x, y]) =>
    `<path fill="${c}" d="M${x} ${y}h13v${52 - y}h-13z"/><path fill="#fff6dc" d="M${x + 3} ${y + 7}h7v7h-7z"/><path fill="#ffd451" d="M${x} ${y + 20}h13v3h-13zM${x} 45h13v3h-13z"/>`).join('')}</svg>`,
  band: () => `<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#b12b36" d="M0 0h64v64H0z"/><path fill="#c7363f" d="M8 0h9v64H8zM26 0h9v64h-9zM44 0h9v64h-9z"/><path fill="#d4975a" d="M0 52h64v12H0z"/>${stand('kitten', 10, 58, 44)}</svg>`,
};

const tales = i => i < 8 ? icon(i) : i < 11 ? '📖' : '🎵';

// The face with its twelve lamps. `fresh` are the hours that light up now, one by one.
function face(state, { h, m }, fresh = 0) {
  const hand = (part, r, width, colour) => {
    const [x, y] = spot(part, r), line = (stroke, thick) => ['line', { x1: 100, y1: 100, x2: x, y2: y, stroke, 'stroke-width': thick, 'stroke-linecap': 'round' }];
    return ['g', {}, line('#fffdf4', width + 4), line(colour, width)];
  };
  return ['svg', { class: 'ck-face', viewBox: '0 0 200 200', role: 'img', 'aria-label': say('Een klok met twaalf lampjes.', 'A clock with twelve lamps.') },
    ['circle', { cx: 100, cy: 100, r: 96, fill: '#f9c85b' }],
    ['path', { d: 'M4 100A96 96 0 0 0 196 100Z', fill: '#4454b4' }],
    ['circle', { cx: 100, cy: 100, r: 86, fill: '#fffbe9' }],
    ['clipPath', { id: 'ck-round' }, ['circle', { cx: 100, cy: 100, r: 52 }]], horizon(h > 11),
    ['circle', { cx: 100, cy: 100, r: 52, fill: 'none', stroke: '#f0dcae', 'stroke-width': 3 }],
    ...Array.from({ length: 60 }, (_, i) => {
      const [a, b] = spot(i / 60, 85), [c, d] = spot(i / 60, i % 5 ? 81 : 78);
      return ['line', { x1: a, y1: b, x2: c, y2: d, stroke: '#174b5c', 'stroke-width': i % 5 ? 1 : 2.2 }];
    }),
    ...state.told.flatMap((on, i) => {
      const [x, y] = spot((i + 1) / 12, 66), now = fresh & (1 << i);
      return [['circle', { cx: x, cy: y, r: 11, class: 'ck-lamp' + (on ? ' on' : '') + (now ? ' fresh' : ''), style: `--i:${i}` }],
        ['text', { x, y: y + 4.6, 'font-size': 13, 'font-weight': 800, 'text-anchor': 'middle', fill: on ? '#6d4200' : '#3f5f6b' }, String(i + 1)]];
    }),
    // The short hand lies on top: at five to eleven it would otherwise be hidden.
    hand(m / 60, 52, 4.5, '#174b5c'), hand((h % 12 + m / 60) / 12, 34, 7, '#e0542f'),
    ['circle', { cx: 100, cy: 100, r: 6, fill: '#ffd451', stroke: '#174b5c', 'stroke-width': 2 }]];
}

export function clockPage(g, back) {
  const p = g.profile, state = clock(p);
  let time = reading(new Date()), result;
  const course = playerCourse(settings().lang, p.language);
  const little = (p.curriculum?.groep || 4) < 4;
  let tell = '', done = little;
  const again = () => clockPage(g, back);
  const lamps = (from, to) => ['span', { class: 'ck-lamps', 'aria-hidden': 'true' }, state.told.slice(from, to).map((on, i) => ['i', { class: on ? 'on' : '' }, String(from + i + 1)])];
  const count = (from, to) => state.told.slice(from, to).filter(Boolean).length + '/' + (to - from);
  const stories = [['sea', '🌠', t('voyage'), 0, 8], course && ['books', '📖', say('Boeken', 'Books'), 8, 11], ['band', '🎵', say('De zevende stem', 'The seventh voice'), 11, 12]].filter(Boolean);
  const current = () => g.mode === 'hub' && g.profile === p && activeProfile() === p;
  const collect = () => {
    if (!done || little || result) return;
    result = reward(g, p, 'times', time.slot);
    if (!result) return;
    audio.sfx('correct');
    const late = time.h > 12 ? say(`Na twaalf uur 's middags tel je door. ${time.h - 12} + 12 = ${time.h}.`, 'After twelve noon you keep counting. {0} + 12 = {1}.', time.h - 12, time.h) : '';
    tell = [say('Goed gelezen!', 'Well read!'), late, !result.prize && say('Dit zaadje heb je al verdiend.', 'You already earned this seed.')].filter(Boolean).join(' ');
  };
  show(() => paper(say('De eilandklok', 'The island clock'),
    ['p', { class: 'ck-lead' }, state.struck ? say('De klok heeft dertien keer geslagen. Alle uren branden.', 'The clock has struck thirteen. Every hour is shining.')
      : say('Elk verhaal zet een uur aan. Wat gebeurt er als alle twaalf branden?', 'Every story lights an hour. What happens when all twelve shine?')],
    ['div', { class: 'ck-top' }, face(state, time),
      ['div', { class: 'ck-ask' }, done ? ['output', {}, time.answer] : [null, ['b', {}, say('Hoe laat is het op de klok?', 'What time does the clock show?'),
        ['div', {}, time.h < 12 ? '00:00 – 11:59' : '12:00 – 23:59']],
        ['div', { class: 'ck-times' }, time.options.map(v => button('time-' + v.replace(':', ''), '', { action: 'time', with: v }, v))]],
      ['p', { role: 'status' }, tell]]],
    done && !little ? receipt(result) : '',
    result && button('ck-another', 'at-gold', 'another', '🕒 ' + t('cue.next')),
    button('ck-wheels', state.lit ? 'at-gold' : 'at-dim', 'wheels', '🪐 ' + say('Naar de sterrenwielen', 'Down to the star wheels') + ' · ⭐ ' + state.stars.length + '/' + total, state.lit ? {} : { disabled: true }),
    state.lit ? '' : ['p', { class: 'ck-lead' }, say('De deur gaat open na je eerste verhaal.', 'The door opens after your first story.')],
    state.struck ? button('ck-hour', 'at-mint', 'hour', '✨ ' + say('Het ongeschreven uur', 'The unwritten hour')) : '',
    ['div', { class: 'ck-stories' }, stories.map(([id, sign, name, from, to]) =>
      button('ck-' + id, '', { action: 'story', with: id }, [null, ['span', { class: 'ck-picture', innerHTML: pictures[id]() }], ['b', {}, sign + ' ' + name + ' · ' + count(from, to)], lamps(from, to)]))]), {
    close: back,
    time(v) {
      if (done || !current()) return;
      done = v === time.answer;
      tell = '';
      if (done) return collect();
      audio.sfx('boop');
      tell = say('De korte wijzer wijst de uren aan. De lange telt vijf minuten per cijfer.', 'The short hand shows the hours. The long one counts five minutes for every number.');
    },
    retry: collect,
    plant: () => plant(g, p, result, again),
    another() {
      if (!result || !current()) return;
      time = nextReading(result.clock.times, time.slot);
      result = null;
      done = false;
      tell = '';
    },
    wheels: () => wheels(g, again),
    hour: () => unwritten(g, again),
    async story(id) {
      if (id === 'sea') return (await loadActivity(import('../voyage/voyage.js'), current))?.voyage(p, again, current, { game: g });
      if (id === 'books') return (await loadActivity(import('../language/language.js'), current))?.language(g, again);
      (await loadActivity(import('../chorus/chorus.js'), current))?.chorus(g, again);
    },
  }, 'ck-clock');
}
export { clockPage as clock };

const bells = [48, 55, 60, 64, 67, 72];
const tints = ['#ffb16f', '#ffd451', '#8fe39a', '#6fe0cf', '#7fc4ff', '#c79bff'];

export function wheels(g, back) {
  const p = g.profile, state = clock(p), on = Array(6).fill(false), { turning } = state;
  let result, stars = state.stars, goal = next(stars, turning, 0), won = false, look = -1, tell = '';
  const q = quarters.findIndex((_, i) => !state.ring[i]);
  // The picture: the light jumps from wheel to wheel, always half as far, and ends at a star.
  const picture = () => {
    const marks = [], r = k => 24 + k * 48 / (turning - 1);
    let sofar = 0, trail = 'M100 100';
    for (let k = 0; k < turning; k++) {
      if (on[k]) sofar += 1 / 2 ** (k + 1);
      const [x, y] = spot(sofar, r(k));
      trail += `L${x} ${y}`;
      marks.push(['circle', { cx: 100, cy: 100, r: r(k), class: 'ck-wheel' + (look === k ? ' look' : ''), stroke: tints[k] }],
        ['circle', { cx: x, cy: y, r: on[k] ? 4.4 : 3, fill: on[k] ? tints[k] : '#1c1c50', stroke: tints[k], 'stroke-width': 1.6 }]);
    }
    const [ex, ey] = spot(sofar, 87), [gx, gy] = spot(goal / total, 91);
    const reach = within(turning);
    return ['svg', { class: 'ck-sky' + (won ? ' won' : ''), viewBox: '0 0 200 200', role: 'img', 'aria-label': say(`Het licht staat op ${where(on)} van de 64. De ster staat op ${goal}.`, 'The light is at {0} of 64. The star is at {1}.', where(on), goal) },
      ['circle', { cx: 100, cy: 100, r: 99, fill: '#26256a' }],
      ...marks.filter((_, i) => i % 2 === 0),
      ['path', { d: trail + `L${ex} ${ey}`, class: 'ck-light' }],
      ...marks.filter((_, i) => i % 2),
      ...Array.from({ length: total }, (_, i) => {
        const [x, y] = spot(i / total, 91);
        return ['circle', { cx: x, cy: y, r: stars.includes(i) ? 2.6 : reach.includes(i) ? 1.9 : 1, fill: stars.includes(i) ? '#ffd451' : reach.includes(i) ? '#b9b6ff' : '#6460ad' }];
      }),
      ['text', { x: gx, y: gy + 6.4, 'font-size': 18, 'text-anchor': 'middle', class: 'ck-goal' }, '⭐'],
      ['text', { x: 100, y: 105.5, 'font-size': 16, 'text-anchor': 'middle' }, '🌳']];
  };
  const tune = () => on.forEach((v, k) => v && audio.note(bells[k] + 12, k * 0.11));
  const found = () => {
    if (result || where(on) !== goal) return;
    won = true;
    look = -1;
    result = reward(g, p, 'stars', goal);
    if (!result) return;
    stars = result.clock.stars;
    const all = within(turning);
    if (!result.prize) tell = say('Daar is de ster weer!', 'There is that star again!');
    else if (stars.length === total) tell = say('Alle 64 sterren! Zes wielen, aan of uit, en elke ster heeft haar eigen weg.', 'All 64 stars! Six wheels, on or off, and every star has a way of its own.');
    else if (all.every(n => stars.includes(n))) tell = say(`Met ${turning} wielen kom je bij ${all.length} sterren. Eén wiel erbij maakt er ${all.length * 2}!`, 'With {0} wheels you reach {1} stars. One more wheel makes it {2}!', turning, all.length, all.length * 2);
    else tell = say('De ster gaat aan!', 'The star lights up!');
    audio.sfx('sparkle');
    tune();
  };
  show(() => paper(say('De sterrenwielen', 'The star wheels'),
    ['p', { class: 'ck-lead' }, say('Draai de wielen tot het licht de ster raakt.', 'Turn the wheels until the light touches the star.')],
    ['div', { class: 'ck-play' }, picture(), ['div', { class: 'ck-side' },
    ['output', { class: 'ck-sum', 'aria-live': 'polite' }, sum(on)],
    ['div', { class: 'ck-wheels' }, on.map((v, k) => button('wheel-' + k, (v ? 'on' : '') + (look === k ? ' look' : ''), { action: 'turn', with: k },
      k < turning ? '1/' + 2 ** (k + 1) : '🔒', { style: `--c:${tints[k]}`, 'aria-pressed': String(v), disabled: won || k >= turning }))],
    ['p', { class: 'ck-tell', role: 'status' }, tell],
    won ? receipt(result) : '',
    result ? button('ck-next', 'at-gold', 'next', '⭐ ' + say('Volgende ster', 'Next star') + ' · ' + stars.length + '/' + total)
      : won ? '' : button('ck-hint', 'at-mint', 'hint', '💡 ' + say('Een tip', 'A hint')),
    turning < 6 && q >= 0 ? ['div', { class: 'ck-lock' }, ['span', {}, say('Deze drie verhalen draaien samen een nieuw wiel los.', 'Together these three stories set a new wheel free.')],
      ['b', {}, quarters[q].map(i => (state.told[i] ? '✅' : '') + tales(i) + ' ' + (i + 1)).join('  ')]] : '']]), {
    close: back,
    turn(k) {
      if (won) return;
      on[k] = !on[k];
      look = -1;
      tell = '';
      audio.note(bells[k] + (on[k] ? 12 : 0));
      if (where(on) === goal) found();
    },
    hint() {
      look = advice(on, goal);
      tell = on[look] ? say('Dit wiel draait te ver. Zet het terug.', 'This wheel turns too far. Set it back.') : say('Begin met het grootste wiel dat nog past. Probeer dit eens.', 'Start with the biggest wheel that still fits. Try this one.');
    },
    retry: found,
    plant: () => plant(g, p, result, () => wheels(g, back)),
    next() {
      if (!result) return;
      result = null;
      goal = next(stars, turning, where(on));
      won = false;
      tell = '';
    },
  }, 'ck-night');
}

// Once for every new hour. The islands are built again, so that the lamps outside shine as well.
export function strike(g, back) {
  const p = g.profile, state = clock(p), fresh = state.bits & ~state.seen, first = !state.seen;
  const hours = state.told.flatMap((on, i) => on && fresh & (1 << i) ? [i + 1] : []);
  const last = !!(fresh & 4096), wheel = quarters.some((list, i) => state.ring[i] && list.some(n => fresh & (1 << n)));
  const now = new Date();
  const before = p.clock;
  p.clock = { ...readClock(before), seen: state.seen | fresh };
  if (!persistNow()) p.clock = before;
  const rebuild = (cell = { x: g.player.x, z: g.player.z }) => {
    g.lastHubEntry = { type: 'landing', x: cell.x, z: cell.z };
    g.hub.buildHub();
  };
  const draw = show(() => paper(last ? say('Dertien slagen!', 'Thirteen chimes!') : say('De klok tikt', 'The clock ticks'),
    face(state, { h: now.getHours(), m: now.getMinutes() }, fresh),
    ['div', { class: 'at-card ck-story' },
      first ? ['p', {}, say('De eilanden vormen een reusachtige klok. Iemand heeft hem stilgezet, omdat afscheid nemen zo moeilijk was.', 'The islands form a giant clock. Someone stopped it, because saying goodbye was so hard.')] : '',
      hours.length ? ['p', {}, hours.length > 1 ? say(`Deze uren branden: ${hours.join(', ')}.`, 'These hours are shining: {0}.', hours.join(', ')) : say(`Je verhaal zet uur ${hours[0]} weer aan.`, 'Your story lights hour {0} again.', hours[0])] : '',
      wheel && !last ? ['p', {}, say('Onder de klok draait een nieuw wiel los.', 'Below the clock a new wheel starts to turn.')] : '',
      last ? ['p', {}, say('Twaalf uren, en dan nog één slag. Achter de Deelstronk komt een eiland boven water. Dit uur heeft nog niemand geschreven.', 'Twelve hours, and then one more chime. Behind the Sharing Stump an island rises from the sea. Nobody has written this hour yet.')] : ''],
    last ? button('ck-go', 'at-gold', 'go', '✨ ' + say('Erheen', 'Go there')) : button('ck-wheels', 'at-gold', 'wheels', '🪐 ' + say('Kijk onder de klok', 'Look below the clock')),
    button('ck-on', 'at-mint', 'close', say('Naar de kaart', 'To the map'))), {
    close() { rebuild(); back(); },
    wheels() { rebuild(); wheels(g, back); },
    go() { closeScreen(); rebuild(hidden); },
  }, 'ck-strike');
  for (let i = 0; i < Math.min(hours.length, 4); i++) audio.note(60 + i * 4, 0.25 + i * 0.3);
  if (last) audio.sfx('gong');
  return draw;
}

const scale = [60, 62, 64, 67, 69];
export async function unwritten(g, back) {
  const p = g.profile, { sea, gifts } = story(p), album = readAlbum(p.chorus);
  const lang = settings().lang, course = playerCourse(lang, p.language);
  const loaded = await loadActivity(Promise.all([import('../voyage/voyage.js').then(m => m.words(lang)), loadCourse(course)]),
    () => g.mode === 'hub' && g.profile === p && activeProfile() === p && lang === settings().lang);
  if (!loaded) return;
  const [w, { tales: books }] = loaded;
  const pages = [
    ...sea.islands.flatMap(({ last }, i) => last ? [[i + 1, tales(i) + ' ' + w['t' + i], w['e' + i].split('~')[last * 2 - 1]]] : []),
    ...gifts.flatMap((n, i) => n ? [[i + 9, '📖 ' + books[i].title, books[i].endings[n - 1].text]] : []),
  ];
  show(() => paper('✨ ' + say('Het ongeschreven uur', 'The unwritten hour'),
    ['div', { class: 'at-card ck-story' },
      ['p', {}, say('De klok stond niet stil omdat de tijd op was. Hij wachtte op jou.', 'The clock did not stop because time had run out. It was waiting for you.')],
      ['p', {}, say('Jij bent de lange wijzer. Waar jij loopt, begint een nieuw uur. Dit heb jij geschreven:', 'You are the long hand. Wherever you walk, a new hour begins. This is what you wrote:')]],
    ['ol', { class: 'ck-pages' }, pages.map(([hour, title, text]) => ['li', {}, ['b', {}, hour + ' · ' + title], ['span', {}, text]])],
    album.tune ? button('ck-tune', 'at-gold', 'tune', '🎵 ' + say('Speel mijn eilandlied', 'Play my island song')) : '',
    ['p', { class: 'ck-lead' }, say('Het dertiende uur is van jou. Het gaat nooit voorbij.', 'The thirteenth hour is yours. It never runs out.')]), {
    close: back,
    tune: () => album.tune.forEach((n, i) => n >= 0 && audio.note(scale[n] + 12, i * 0.32)),
  }, 'ck-night');
}
