import { friend } from '../screens/figures.js';
import { shopPanel, shopModes } from './shops.js';
import { plantName, prizeText } from '../atlas/seedprize.js';
import { t, character, quantity } from '../i18n.js';
import { esc } from '../screens/core.js';
import { activities, allFound, countAt, stopIndex, gifts, villages, yard } from './atlas.js';
import { sentences } from './reading.js';
import { barModel } from './quiz.js';
import { signals, journey, timeText, lit, nudge, canMove } from './moon.js';
import { nextPiece, amount } from './daily.js';
import { potX } from './season-art.js';
import { padX } from './toys.js';
import { legal, opposite, suggest, weight } from './boards.js';

const giftIcons = ['🪁', '🧺', '🎶'];
const icons = { mill: '🐸', bloom: '⚖️', cape: '✨' };
const levels = ['simple', 'regular', 'big'];
const name = (town) => t('village.' + town.id);
const stamp = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
const button = (action, label, content, attr = '') =>
  `<button type="button" data-do="${action}" aria-label="${esc(label)}" ${attr}>${content ?? esc(label)}</button>`;

function dailyButton(v) {
  const claimed = v.profile.starTree?.last >= v.now.day;
  const icon = claimed ? '★' : { spring: '🌷', summer: '☀️', autumn: '🍁', winter: '❄️' }[v.now.season];
  return button('daily', v.say('visitToday'), `<span>${icon}</span> ${esc(v.say('visitToday'))}`);
}

function nav(v, title, first = 'back', last = 'home') {
  const signs = { home: '🏝️', back: '‹', explore: '🗺️', help: v.say('help'), read: '🔊', undoJob: '↶' };
  const navButton = (id) => id === 'help' && v.guide?.active
    ? button(id, v.say('tryAlone')) : button(id, v.say(id), signs[id]);
  const right = last === 'level' ? button('level', v.say('level') + ', ' + v.say(levels[v.post.level]), '●'.repeat(v.post.level + 1))
    : last === 'count' ? dailyButton(v) : navButton(last);
  let middle = `<strong>${esc(title)}</strong>`;
  if (last === 'count') middle = `<strong>${esc(title)} <b class="v-count">✉ ${v.post.plays.filter(Boolean).length}/9</b></strong>`;
  if (v.quiz?.steps) {
    const total = sentences(v.say(v.quiz.id, v.quiz.vars)).length;
    const label = v.sentence < 0 ? v.say('oneLine') : v.say('follow', { n: v.sentence + 1, total });
    middle = button('sentence', label, `<span>📖</span> <b>${esc(label)} ›</b>`);
  }
  return `<nav>${navButton(first)}${middle}${right}</nav>`;
}

function prompt(v, words, face = v.town?.face) {
  // A row of numbers stays together and is easy to see.
  let line = esc(words).replace(/(?:[\d?]+ · )+[\d?]+/, '<b class="v-run">$&</b>');
  if (v.quiz?.steps) {
    const parts = sentences(words);
    const question = v.quiz.index === 0 && (v.missed || v.help);
    const active = v.sentence < 0 && question ? parts.length - 1 : v.sentence;
    const word = v.guide?.selection === 1 && v.quiz.index === 0 && v.sentence < 0
      ? v.say(v.quiz.id + 'Word').match(/[“„«]([^”»“]+)[”»“]/)?.[1] : '';
    const at = word ? words.toLowerCase().lastIndexOf(word.toLowerCase()) : -1;
    if (at >= 0) line = esc(words.slice(0, at)) + '<mark>' + esc(words.slice(at, at + word.length))
      + '</mark>' + esc(words.slice(at + word.length));
    else line = parts.map((p, i) => i === active ? `<mark>${esc(p)}</mark>` : esc(p)).join(' ');
  }
  return `<div class="v-cue">${face ? friend(face) : ''}
    <div>${line}</div>${v.voice ? button('read', v.say('read'), '🔊') : ''}</div>`;
}

function iconButton(action, icon, label, done = false) {
  return button(action, label, `<span aria-hidden="true">${icon}</span>${esc(label)}${done ? '<b>✓</b>' : ''}`,
    'class="v-choice"');
}

function map(v) {
  const { post, say } = v;
  const total = post.plays.filter(Boolean).length;
  const text = !total ? 'begin' : total === 9 ? 'ready' : villages.filter((town) => countAt(post, town.id) === 3).length === 2 ? 'close' : 'searching';
  const world = villages.map((town) => {
    const n = countAt(post, town.id);
    return button(town.id, name(town) + ', ' + say('found', { n }),
      `<span>${friend(town.face)} ${name(town)}<b>${stamp(n)}</b></span>`, 'class="v-destination"');
  }).join('');
  const actions = button('shops', say('shops'), '🛒 <span>' + say('shops') + '</span>')
    + button('flight', say('flight'), '🛩️ <span>' + say('flight') + '</span>')
    + button('moon', say('moonBay'), '🌙 <span>' + say('moonBay') + '</span>')
    + button('expeditions', t('math.trips'), '🧭 <span>' + t('math.trips') + '</span>')
    + (allFound(post) ? button('ending', say(post.gift ? 'againEnd' : 'meet'), '🎁 <span>' + say(post.gift ? 'againEnd' : 'meet') + '</span>') : '');
  return { top: nav(v, say('title'), 'home', 'count') + prompt(v, say(text), '🐥'), world, actions };
}

function flight(v) {
  const { say, flight: { legs, index, pass } } = v;
  if (v.mode === 'delivered') return {
    top: nav(v, say('flight'), 'explore') + prompt(v, say('flightEnd'), '🐥'),
    actions: button('again', say('again')) + button('explore', say('explore')),
  };
  const leg = legs[index];
  const note = v.help || v.missed ? say(leg.hint, leg.vars) : say('flightCount', { n: index });
  const world = leg.options.map((n, i) => {
    const picked = pass?.lane === i;
    const css = picked ? ' v-through' : v.missed && i === v.last ? ' v-retry' : '';
    return button('pick' + i, String(n), null,
      `class="v-ring${css}" style="--dx:${(i - 1) * 3.13}" aria-disabled="${!!pass}"`);
  }).join('');
  return {
    top: nav(v, say('flight'), 'explore', 'help') + prompt(v, say(leg.id, leg.vars), '🐥'),
    note, world,
  };
}

function townHome(v) {
  const { post, town, say } = v;
  const options = activities.map((kind, i) => iconButton(kind, [icons[town.id], '✉️', '🔍'][i],
    say(kind === 'game' ? town.id + 'Game' : kind), post.plays[stopIndex(town.id, kind)] > 0)).join('');
  const a = v.profile.chorus;
  const echo = { mill: a?.plays[2] && 'echoMill', bloom: a?.plays[0] && 'echoBloom', cape: a?.plays[4] && 'echoCape' };
  const secret = a?.tune ? 'echoEncore' : echo[town.id] || (a && v.profile.trail?.[town.id + 'letter']?.done && 'echoPost');
  const difficulty = button('level', say('level') + ', ' + say(levels[post.level]),
    `<b aria-hidden="true">${'●'.repeat(post.level + 1)}</b> ${say(levels[post.level])}`);
  return {
    top: nav(v, name(town), 'explore') + prompt(v, v.chapter()),
    note: secret ? '♫ ' + say(secret) : null,
    actions: `<div class="v-tweaks">${difficulty}${dailyButton(v)}${button('garden', say('garden'), '🌱 ' + say('garden'))}</div>
      <div class="v-row">${options}</div>`,
  };
}

function garden(v) {
  const { post, town, say } = v;
  const plot = yard(post, town.id);
  const title = ['grow', 'sprout', 'bud', 'pick', 'thanks'][plot.water];
  const action = plot.water === 3 ? 'give' : 'water';
  const tend = plot.water === 4 ? '' : iconButton('water', action === 'water' ? '💧' : '🎁', say(action));
  return {
    top: nav(v, say('garden')) + prompt(v, say(title, { who: character(['Tuk', 'Pip', 'Olli'][villages.indexOf(town)]) })),
    actions: iconButton('roof', '🎨', say('roof')) + iconButton('seed', '🌱', say('seed')) + tend,
  };
}

function ending(v) {
  const { say, post } = v;
  const actions = gifts.map((gift, i) => iconButton(gift, giftIcons[i], say(gift), post.gift === gift)).join('');
  return { top: nav(v, say('beach'), 'explore') + prompt(v, say('secret'), '🦀'), actions };
}

function party(v) {
  const { say, play: { gift, taps, echo, direction } } = v;
  const text = gift === 'picnic' && taps.length ? say('plates', { n: taps.length, total: taps.length * 6 })
    : echo ? say('echo') : say(gift + 'End');
  const signs = { kite: ['←', '↑', '→'], picnic: ['🍎', '🍊', '🍐'], song: ['1 ♪', '2 ♪', '3 ♪'] };
  const labels = { kite: ['leftWind', 'highWind', 'rightWind'], picnic: ['apple', 'orange', 'pear'] };
  const actions = signs[gift].map((symbol, i) => {
    const label = gift === 'song' ? say('pad', { n: i + 1 }) : say(labels[gift][i]);
    const marked = gift === 'kite' ? direction === i : gift === 'song' && echo && taps[echo.at] === i;
    return button('pick' + i, label, symbol, marked ? 'class="v-highlight"' : '');
  }).join('') + button('ending', say('again'), '↻');
  const note = gift === 'song' && taps.length ? Array.from({ length: 4 }, (_, i) =>
    taps[i] === undefined ? '○' : taps[i] + 1).join(' · ') : '';
  return { top: nav(v, say('beach'), 'explore') + prompt(v, text, '🦀'), actions, note };
}

function won(v) {
  const { say, post, town } = v;
  const onward = allFound(post) ? 'finish' : countAt(post, town.id) === 3 ? 'explore' : 'next';
  return {
    top: nav(v, say(v.change > 0 ? 'stepUp' : v.first ? 'earned' : 'repeat')) + prompt(v, v.chapter()),
    world: v.board ? gamePanel(v).world : null,
    note: v.result,
    actions: button('again', say(v.twin ? 'twin' : 'fresh')) + button('next', say(onward), say(onward) + ' ›'),
  };
}

// Align the two bunches from the same edge. In the first story the
// unknown is a gap and in its twin the entire second row is unknown.
function flowers(v) {
  const { id, vars } = v.quiz, { a, b } = vars;
  const more = id === 'moreFlowers';
  const label = v.say(more ? 'extraRow' : 'compareRows', vars);
  const pip = '<i></i>'.repeat(a);
  const dot = more ? pip + '<i class="v-extra"></i>'.repeat(b)
    : '<i></i>'.repeat(b) + `<strong class="v-gap" style="grid-column:span ${a - b}">?</strong>`;
  return `<div class="v-bars v-flowers" role="img" aria-label="${esc(label)}" style="--count:${more ? a + b : a}">
    <div><span>${character('Pip')} ${a}</span><div class="v-bunch">${pip}</div></div>
    <div><span>${character('Dot')} ${more ? '?' : b}</span><div class="v-bunch">${dot}</div></div></div>`;
}

function diagram(v) {
  const { quiz: q } = v;
  if (!q.steps || !q.index) return '';
  if (q.id === 'flowers' || q.id === 'moreFlowers') return flowers(v);
  const { total, parts, sizes } = barModel(q.steps[Math.floor((q.index - 1) / 2)]);
  const label = v.say('parts', { n: total, p: parts.join(', ') }).replaceAll('?', v.say('missingNumber'));
  return `<div class="v-bars" role="img" aria-label="${esc(label)}">
    <strong>${total}</strong><div>${parts.map((n, i) => `<b style="flex:${sizes[i]}">${n}</b>`).join('')}</div></div>`;
}

function quizPanel(v) {
  const { say, town, quiz: q } = v;
  const stage = q.stages[q.index], previous = q.stages[q.index - 1];
  const instruction = stage.meaning ? say('find') : stage.plan
    ? previous.expression ? say('then', { n: previous.answer }) : say(q.steps.length > 1 ? 'first' : 'plan')
    : stage.expression ? stage.expression + ' = ?' : say('guess');
  const help = v.help || v.missed ? v.guide?.hint(q, say) || say(stage.hint) : '';
  const note = (v.missed && !v.guide ? '↺ ' : '') + (help ? instruction + ' · ' + help : instruction);
  return {
    top: nav(v, name(town), 'back', 'help') + prompt(v, say(q.id, q.vars)),
    note, world: help ? diagram(v) : '',
    actions: stage.options.map((choice, i) => button('pick' + i, stage.meaning ? say(choice) : String(choice), null,
      v.missed && v.last === i ? 'class="v-retry"' : '')).join(''),
  };
}

function mirrorSky(v, marked) {
  const { board, say } = v;
  const grid = (editable) => Array.from({ length: 9 }, (_, i) => {
    const lit = !!((editable ? board.selected : board.left) & (1 << i));
    const highlight = marked !== null && marked === (editable ? i : opposite(i));
    const css = `class="v-star${lit ? ' on' : ''}${highlight ? ' v-mark' : ''}"`;
    const label = say('spot', { r: 1 + Math.floor(i / 3), c: editable ? i % 3 + 1 : 3 - i % 3 })
      + ', ' + say(lit ? 'litStar' : 'darkStar');
    const symbol = lit ? '★' : '·';
    return editable && v.mode === 'play' ? button('pick' + i, label, symbol, css + ` aria-pressed="${lit}"`)
      : `<span ${css} role="img" aria-label="${label}">${symbol}</span>`;
  }).join('');
  return `<div class="v-sky"><div>${grid(false)}</div><div>${grid(true)}</div></div>`;
}

function gamePanel(v) {
  const { say, town, board: b } = v;
  const marked = v.help ? suggest(b) : null;
  let cue, note, world, actions;
  function playButton(i, label, html, pressed = null) {
    const attrs = [legal(b, i) ? '' : 'disabled', marked === i ? 'class="v-mark"' : '',
      pressed === null ? '' : `aria-pressed="${pressed}"`].join(' ');
    return button('pick' + i, label, html, attrs);
  }
  if (b.type === 'river') {
    cue = say('river', { n: b.pads[b.target] });
    note = v.help ? say('jumpHint') : say('jump', { n: b.pads[b.pos] });
    world = b.pads.map((n, i) => `<span class="v-tag ${i === b.pos ? 'at' : ''}"
      style="--dx:${padX(i)}">${n}</span>`).join('');
    actions = b.steps.map((step, i) => {
      const label = (step > 0 ? '+' : '−') + Math.abs(step * b.scale);
      return playButton(i, label, label);
    }).join('');
  } else if (b.type === 'scales') {
    const total = weight(b);
    cue = say('scales', { n: b.goal });
    note = say(total > b.goal ? 'heavy' : 'light', { n: Math.abs(total - b.goal) });
    world = [total, b.goal].map((n, i) => `<span class="v-tag" style="--dx:${i ? 2.81 : -2.81}">${n} ${quantity('kg')}</span>`).join('');
    actions = b.weights.map((n, i) => {
      const placed = !!(b.selected & (1 << i));
      const label = say(placed ? 'takeBasket' : 'addBasket', { n });
      if (marked === i) note = label;
      return playButton(i, label, `<span>${['🍎', '🍊', '🍐', '🍇'][i]}</span>${placed ? '−' : '+'}${n}`, placed);
    }).join('');
  } else {
    cue = say('mirror');
    note = say(v.help ? 'pairHint' : 'reflect');
    world = mirrorSky(v, marked);
  }
  return { top: nav(v, say(town.id + 'Game'), 'back', 'help') + prompt(v, cue), world, note, actions };
}

function bay(v) {
  const { say, profile, post } = v;
  const { trips, found } = journey(profile.trail);
  const title = trips ? ['partyCall', 'skyCall'][trips - 1] || 'encore'
    : found.filter(Boolean).length === 2 ? 'rescue' : found.some(Boolean) ? 'oneFound' : countAt(post, 'cape') === 3 ? 'shellKey' : 'drift';
  const actions = signals.map((id, i) => iconButton(id, ['🕰️', '💡', '🧭'][i], say(id), found[i])).join('');
  return {
    top: nav(v, say('moonBay'), 'explore', 'level') + prompt(v, say(title), '🐳'),
    actions,
  };
}

function discovery(v) {
  const { say, profile, activity, reunited } = v;
  const { trips, next } = journey(profile.trail);
  const clues = trips === 1 ? ['quietBell', 'birthdayLights', 'birthday'] : trips === 2
    ? ['starBell', 'starlight', 'star'] : ['bellWin', 'lampWin', 'courseWin'];
  const beat = reunited ? ['togetherAgain', 'crownWin', 'starWin'][Math.min(3, trips) - 1]
    : clues[signals.indexOf(activity)];
  const onward = reunited ? button('splash', say('splash'), '💦 ' + say('splash')) : button(next, say('next'), say('next') + ' ›');
  return {
    top: nav(v, say(v.change > 0 ? 'stepUp' : 'moonBay'), 'explore') + prompt(v, say(beat), '🐳'),
    actions: button('moon', say('moonBay'), '🌙 <span>' + say('moonBay') + '</span>') + onward,
  };
}

function clockFace(time, label) {
  let face = '';
  for (let i = 1; i <= 12; i++) {
    const angle = i * Math.PI / 6;
    face += `<span style="left:${50 + 40 * Math.sin(angle)}%;top:${50 - 40 * Math.cos(angle)}%">${i}</span>`;
  }
  return `<div class="v-clock" role="img" aria-label="${esc(label)}">${face}
    <i style="transform:rotate(${time / 2}deg)"></i><b style="transform:rotate(${time * 6}deg)"></b></div>`;
}

function seaChart(b, label) {
  let html = '';
  for (let y = b.size; y > 0; y--) {
    html += `<b>${y}</b>`;
    for (let x = 1; x <= b.size; x++) {
      const here = x === b.x && y === b.y;
      const flag = b.level === 2 && x === b.startX && y === b.startY;
      html += `<i class="${here ? 'here' : ''}">${here ? '🐳' : flag ? '🚩' : '·'}${here && flag ? '<small>🚩</small>' : ''}</i>`;
    }
  }
  return `<div class="v-chart" role="img" aria-label="${esc(label)}" style="--cells:${b.size}">${html}<b></b>
    ${Array.from({ length: b.size }, (_, i) => `<b>${i + 1}</b>`).join('')}</div>`;
}

function signal(v) {
  const { say, signal: b } = v;
  const marked = v.help ? nudge(b) : null;
  const style = (i) => marked === i ? 'class="v-mark"' : '';
  const pick = (i, label, icon, state = '') => button('pick' + i, label, icon,
    style(i) + ' ' + state + (canMove(b, i) ? '' : ' disabled'));
  let world, cue, note, actions = '';
  if (b.id === 'tide') {
    cue = b.level ? say('tideAdd', { time: timeText(b.start), n: b.wait }) : say('tideSet', { time: timeText(b.goal) });
    note = say('tideNow', { time: timeText(b.now) });
    world = clockFace(b.now, note);
    actions = ['+1 h', '−1 h', '+' + b.step, '−' + b.step].map((s, i) =>
      pick(i, i < 2 ? s : s + quantity(' min'), s + (i < 2 ? '' : '′'))).join('');
  } else if (b.id === 'beam') {
    cue = say('beamSet', { n: b.n, d: b.d, total: b.size });
    note = say('beamNow', { n: lit(b), total: b.size });
    world = `<div class="v-beacon" style="--cols:${b.size === 9 ? 3 : b.size / 2}">${b.lamps.map((on, i) =>
      pick(i, say('window', { n: i + 1 }), on ? '✦' : '·', `aria-pressed="${on}"`)).join('')}</div>`;
  } else {
    const dirs = ['leftWind', 'highWind', 'downWind', 'rightWind'].map((id) => say(id));
    const dx = b.dx - b.startX, dy = b.dy - b.startY;
    cue = b.level === 2 ? say('pilotMove', { x: Math.abs(dx) + ' ' + dirs[dx < 0 ? 0 : 3].toLowerCase(),
      y: Math.abs(dy) + ' ' + dirs[dy > 0 ? 1 : 2].toLowerCase() }) : say('pilotSet', { x: b.dx, y: b.dy });
    note = say('pilotHere', { x: b.x, y: b.y });
    world = seaChart(b, note);
    actions = dirs.map((dir, i) => pick(i, dir, ['←', '↑', '↓', '→'][i])).join('');
  }
  if (v.missed) note = say('notYet');
  if (v.help) note = marked === 'send' ? say('signalCheck') : say(b.id + 'Help', { n: b.n, d: b.d });
  return { top: nav(v, say(b.id), 'back', 'help') + prompt(v, cue), world, note,
    actions: actions + button('send', say('signal'), (actions ? '' : say('signal') + ' ') + '✓', style('send')) };
}

function today(v) {
  const { say, visit: { id, phase, chapter, guest }, profile } = v;
  const won = v.mode === 'gift';
  const story = say(id + (won ? 'Win' : '') + chapter);
  const sky = v.visit.weather;
  const call = sky && sky !== 'clear' ? t('chatter.' + sky) : say('call' + phase[0].toUpperCase() + phase.slice(1));
  const mittens = id === 'mittens' && !won;
  const note = mittens ? say('mittensIntro') : v.danced ? say('trick' + guest)
    : won ? say(v.newStar ? 'plantStar' : 'meetGuest', { guest: t('pet.' + guest) })
    : profile.starTree?.last >= v.visit.day ? say('dailyStar') : call;
  const actions = won ? button('daily', say('again')) + button('dance', say('stir'))
    : button('startjob', say('startJob'), esc(say('startJob')) + ' ›');
  const stars = profile.starTree?.stars || 0;
  return {
    top: nav(v, won ? say('starTree') : say(id), 'back', won ? 'home' : 'level') + prompt(v, story, null),
    actions, note: `★ ${stars} · ${note}`, spoken: mittens ? `${story} ${note}` : undefined,
  };
}

// The first mitten stays selected after a miss. Keep the missing addend
// visible and give the reader words instead of making it guess what '?' means.
function mittenClue({ task, say, help, missed, last }) {
  const { picks, pairs, goal, options } = task;
  const a = options[picks[0]];
  const question = picks.length ? say('mittensPicked', { a, goal }) : say('mittensAsk', { goal });
  const progress = say('mittensNow', { n: pairs.length / 2, total: options.length / 2 });
  const gap = picks.length ? `${a} + ? = ${goal}` : '';
  if (help) {
    const tip = picks.length ? say('mittensCount', { a, goal }) : say('mittensTip');
    return { question, note: picks.length ? `${gap} · ${tip}` : tip, spoken: `${question} ${tip}` };
  }
  if (missed) {
    const b = options[last], sum = a + b;
    const tip = say(sum > goal ? 'mittensHigh' : 'mittensLow', { b });
    return { question, note: `${a} + ${b} = ${sum}. ${tip}`,
      spoken: `${say('mittensSum', { a, b, sum })} ${tip} ${question}` };
  }
  if (picks.length) return { question, note: gap, spoken: question };
  if (!pairs.length) return { question, note: progress, spoken: `${question} ${progress}.` };
  const [x, y] = pairs.slice(-2).map(i => options[i]);
  return { question, note: `✓ ${x} + ${y} = ${goal} · ${progress}`,
    spoken: `${say('mittensSum', { a: x, b: y, sum: goal })} ${progress}. ${question}` };
}

function jobProgress(b, say) {
  const { id, picks, goal, unit, options } = b;
  if (unit) return [...unit, ...unit, ...[0, 1].map((i) => options[picks[i]] ?? '?')].join(' · ');
  const numbers = picks.map((i) => options[i]);
  const sum = say(id + 'Now', { n: amount(b), goal });
  return numbers.length > 1 ? numbers.join(' + ') + ' = ' + (id === 'pool' ? amount(b) + ' L' : amount(b) + '¢') : sum;
}

function jobFeedback(v, hint) {
  const { task: b, say } = v;
  if (v.help) {
    if (hint === 'check') return say('checkJob');
    if (hint === 'undo' || b.picks.includes(hint)) return say('takeBack');
    return say(b.id + 'Tip', { goal: b.goal, unit: b.unit?.join(', ') });
  }
  if (!v.missed) return '';
  if (b.unit) return say('budsMiss');
  return say(amount(b) < b.goal ? 'jobLow' : 'jobHigh');
}

// All unpaired mittens look alike. Only the numbers tell which ones match.
const mitten = `<svg class="v-mitten" aria-hidden="true" viewBox="0 0 16 18">
  <path fill="#ad3941" d="M5 0h7v2h2v10h-2v5H3v-6H1V6h2V2h2z"/>
  <path fill="#ff685c" d="M5 1h6v2h1v7H4V9H2V7h2V3h1z"/>
  <path fill="#fff5bb" d="M7 4h2v2h2v1H9v2H7V7H5V6h2z"/>
  <path fill="#ffd65e" d="M3 12h10v4H3z"/>
</svg>`;

function task(v) {
  const { say, task: b } = v;
  const { id, options, goal, unit, picks, pairs } = b;
  const hint = v.help ? nextPiece(b) : null;
  const attr = (i) => hint === i ? 'class="v-mark"' : '';
  const pick = (n, i) => {
    const label = say({ buds: 'budsPick', pool: 'litres', market: 'cents', mittens: 'mitten' }[id], { n });
    const suffix = { buds: '', pool: ' L', market: '¢', mittens: '' }[id];
    const pressed = id === 'market' || id === 'mittens' ? `aria-pressed="${picks.includes(i)}"` : '';
    const locked = pairs.includes(i) || (unit && picks.length === 2) || (id === 'pool' && amount(b) >= goal);
    const icon = id !== 'mittens' ? '' : locked ? '✓ ' : mitten;
    return button('pick' + i, label, icon + n + suffix, `${attr(i)} ${pressed} ${locked ? 'disabled' : ''}`);
  };
  const header = question => nav(v, say(id), 'back', 'help') + prompt(v, question, null);
  let actions = options.map(pick).join('');
  if (id === 'mittens') {
    const { question, note, spoken } = mittenClue(v);
    return { top: header(question), note, spoken, actions };
  }
  const hard = id === 'market' && v.attempt.level === 2;
  const a = b.price;
  const question = hard ? say('marketSum', { a, b: goal - a }) : say(id + 'Ask', { goal });
  const progress = jobProgress(b, say);
  const tip = jobFeedback(v, hint);
  let world = '';
  if (unit) {
    world = progress.split(' · ').map((n, i) =>
      `<b aria-hidden="true" class="v-tag ${i >= unit.length * 2 ? 'at' : ''}" style="--dx:${potX(i, unit)}">${esc(n)}</b>`).join('');
  }
  if (unit || id === 'pool') actions += button('undo', say('undoJob'), '↶', attr('undo') + (picks.length ? '' : ' disabled'));
  actions += button('check', say('checkJob'), '✓', attr('check') + (picks.length < (unit ? 2 : 1) ? ' disabled' : ''));
  const note = tip && unit ? tip
    : tip ? progress + ' · ' + tip : progress;
  return { top: header(question), world, note, actions };
}

export const panels = { today, task, gift: today, moon: bay, discovery, signal, map, flight, delivered: flight, town: townHome, garden, quiz: quizPanel, play: gamePanel, won, ending, party };

for (const mode of shopModes) panels[mode] = (v) => shopPanel(v, { nav, prompt, button, iconButton });

export function villagePanel(v) {
  if (v.pendingPost) {
    const title = { delivered: 'flight', discovery: 'moonBay', gift: 'starTree', receipt: 'supermarket' };
    return {
      top: nav(v, v.mode === 'won' ? name(v.town) : v.say(title[v.mode])) + prompt(v, t('garden.reward_error')),
      actions: button('retrywin', t('result.retry')),
    };
  }
  const panel = panels[v.mode](v);
  const prize = v.prize;
  if (prize?.seed != null) {
    panel.reward = button('plant', prizeText(prize) + '. ' + t('result.plant'),
      `<b>🍌 +${prize.bananas} · 🌱 ${esc(plantName(prize.seed))} · 💧 +${prize.water}</b>
       <span>${esc(t('result.plant'))} ›</span>`, 'class="v-prize v-plant"');
  }
  return panel;
}
