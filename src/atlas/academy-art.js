// A drawing with every problem of the secondary school. It shows what the story tells, with
// its own numbers, and a question mark where the answer belongs.
import { picture } from '../screens/figures.js';

const dark = '#103e52', sky = '#a9e4f7', sea = '#37a9c4';
const box = (c, x, y, w, h, more = '') => `<path fill="${c}"${more} d="M${x} ${y}h${w}v${h}h${-w}z"/>`;
const word = (text, x, y, size = 15, more = '') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" font-weight="900" fill="${dark}" ${more}>${text}</text>`;
const tag = (text, x, y, c = '#fff8e6') => { const w = String(text).length * 9 + 14; return `<rect x="${x - w / 2}" y="${y - 12}" width="${w}" height="21" rx="7" fill="${c}" stroke="${dark}" stroke-width="2"/>${word(text, x, y + 4)}`; };
const cloud = (x, y) => box('#fff', x, y + 4, 34, 5) + box('#fff', x + 7, y, 17, 6);
const friend = (id, x, y, size) => picture(id).replace('class="figure"', `x="${x}" y="${y - size}" width="${size}" height="${size}"`).replace('xMidYMid', 'xMidYMax');

const art = {
  // The hire of the boat, the price of a ticket, and seats for who knows how many.
  boat: (fee, fare) => box(sky, 0, 0, 320, 88) + cloud(24, 14) + cloud(228, 22) + box(sea, 0, 84, 320, 36) + box('#6fd0dd', 0, 84, 320, 3)
    + box('#8c5230', 128, 10, 5, 62) + box('#ff6b5e', 133, 12, 58, 26) + word('€' + fee, 162, 31, 17, 'style="fill:#fff"')
    + ['mimi', 'turtle', 'bunny'].map((id, i) => friend(id, 74 + i * 34 + (i ? 26 : 0), 74, 32)).join('') + word('?', 214, 66, 28)
    + `<path fill="#b5673a" d="M52 70h206l-18 34h-170z"/><path fill="#8c4a28" d="M62 88h187l-9 16h-170z"/>` + box('#ffe9c4', 48, 66, 214, 7)
    + tag('€' + fare, 284, 60, '#ffe08a') + `<path fill="${dark}" d="M284 25a7 7 0 1 1 0 14a7 7 0 1 1 0-14M272 46q0-6 12-6t12 6v2h-24z"/>`,
  // The mountain and its thermometer. Only zero, the start and the end carry a number.
  cold(from, to) {
    const y = v => 14 + (from + 2 - v) * 94 / (from - to + 4);
    let marks = '';
    const fine = from - to <= 22 ? 1 : 5;
    for (let v = from + 1; v > to - 2; v--) if (v % fine === 0) marks += box(dark, 249, +(y(v) - .6).toFixed(1), v % 5 ? 5 : 9, 1.4);
    return box('#cdeefb', 0, 0, 320, 120) + `<path fill="#8fb3c9" d="M14 120 92 26l30 34 20-20 64 80z"/><path fill="#fff" d="M92 26l-25 30 11 7 11-9 11 11 12-10 7 2zM142 40l-15 15 10 6 9-7 10 7z"/>`
      + [[34, 20], [60, 44], [168, 26], [196, 62], [128, 16], [20, 72], [180, 92], [112, 84]].map(([x, z]) => box('#fff', x, z, 4, 4)).join('')
      + `<rect x="230" y="6" width="16" height="104" rx="8" fill="#fff" stroke="${dark}" stroke-width="2.500"/><circle cx="238" cy="108" r="10" fill="#e5484d" stroke="${dark}" stroke-width="2.500"/>` + box('#e5484d', 235, +y(to).toFixed(1), 6, +(108 - y(to)).toFixed(1)) + `<path stroke="#e5484d" stroke-opacity=".35" stroke-width="6" d="M238 ${y(from).toFixed(1)}V${y(to).toFixed(1)}"/>` + marks
      + word(from + '°', 280, +(y(from) + 5).toFixed(1)) + word('0°', 214, +(y(0) + 5).toFixed(1), 13) + box(dark, 224, +(y(0) - .7).toFixed(1), 25, 1.6) + word('−' + -to + '°', 280, +(y(to) + 5).toFixed(1))
      + `<path fill="none" stroke="#2874a6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M304 ${y(from).toFixed(1)}V${(y(to) - 2).toFixed(1)}m-5-6 5 6 5-6"/>`;
  },
  // The chart: from A over the line of zero to B.
  chart(west, east) {
    const step = Math.min(17, 280 / (west + east)), x0 = 160 + (west - east) * step / 2, y = 52;
    let grid = '';
    for (let i = -west - 1; i <= east + 1; i++) grid += `<path stroke="${i ? '#fff' : dark}" stroke-opacity="${i ? .4 : .8}" stroke-width="${i ? 1 : 2.5}" d="M${(x0 + i * step).toFixed(1)} 8V104"/>`;
    for (const v of [20, 36, 68, 84]) grid += `<path stroke="#fff" stroke-opacity=".4" d="M0 ${v}H320"/>`;
    const a = +(x0 - west * step).toFixed(1), b = +(x0 + east * step).toFixed(1);
    return box(sea, 0, 0, 320, 120) + grid + `<path stroke="#fff8c4" stroke-width="4" stroke-dasharray="7 5" d="M${a} ${y}H${b}"/><circle cx="${a}" cy="${y}" r="7" fill="#ff6b5e" stroke="#fff" stroke-width="2.500"/><circle cx="${b}" cy="${y}" r="7" fill="#ffd23f" stroke="#fff" stroke-width="2.500"/>`
      + tag('A', a + (a < 14 ? 6 : 0), 28) + tag('B', b, 28) + `<g font-size="13">${tag('−' + west, Math.max(20, a), 90)}${tag('0', +x0.toFixed(1), 110)}${tag(east, b, 90)}</g>`
      + `<path fill="#8c4a28" d="M${a + 14} ${y + 4}h26l-5 8h-16z"/><path fill="#fff" d="M${a + 26} ${y - 16}v18h-10zM${a + 28} ${y - 13}v15h9z"/>`;
  },
  // Weeks zero, one and two as measured, and the week that is asked.
  plant(start, grow, week) {
    const unit = 62 / (start + 2 * grow), bar = (i, h, text) => {
      const x = 46 + i * 66, top = +(98 - h).toFixed(1);
      let leaf = '';
      for (let y = 88, k = 0; y > top + 6; y -= 12, k++) leaf += box(k % 2 ? '#7fd05c' : '#5cbf58', k % 2 ? x + 2 : x - 13, y, 12, 5);
      return box('#3f9e4d', x - 2, top, 5, 98 - top) + leaf + box('#ff85a5', x - 6, top - 7, 13, 9) + box('#ffd23f', x - 2, top - 4, 5, 4) + word(text, x + 22, top + 5, 13);
    };
    return box(sky, 0, 0, 320, 98) + cloud(118, 8) + box('#7d4a2b', 0, 98, 320, 22) + box('#a5673c', 0, 98, 320, 3) + [0, 1, 2].map(i => bar(i, (start + i * grow) * unit, start + i * grow) + word(i, 46 + i * 66, 115, 13, 'style="fill:#fff"')).join('')
      + word('…', 216, 84, 22) + `<path fill="none" stroke="#3f9e4d" stroke-width="5" stroke-dasharray="6 5" d="M264 98V20"/>` + word('?', 288, 50, 30) + word(week, 264, 115, 13, 'style="fill:#fff"');
  },
  // The sail with its base and its height, square to each other.
  sail(base, high) {
    const k = Math.min(210 / base, 78 / high), w = +(base * k).toFixed(1), h = +(high * k).toFixed(1), x = +(160 - w / 2).toFixed(1), tip = x + w * .36, y = 90;
    return box(sky, 0, 0, 320, 120) + cloud(20, 12) + cloud(262, 20) + `<path fill="#ff8a5c" stroke="${dark}" stroke-width="3" stroke-linejoin="round" d="M${x} ${y}H${x + w}L${tip.toFixed(1)} ${y - h}z"/><path fill="#ffb07a" d="M${(x + 6).toFixed(1)} ${y - 3}H${tip.toFixed(1)}V${y - h + 7}z"/>`
      + `<path stroke="${dark}" stroke-width="2.500" stroke-dasharray="5 4" d="M${tip.toFixed(1)} ${y}V${y - h}"/><path fill="none" stroke="${dark}" stroke-width="2" d="M${tip.toFixed(1)} ${y - 9}h9v9"/>` + tag(high + ' m', +(tip + 30).toFixed(1), +(y - h * .3).toFixed(1)) + tag(base + ' m', 160, 107);
  },
  // Two tanks and their taps. The lead of A and the faster tap of B are what to look at.
  tanks(a, fillA, b, fillB) {
    const scale = 46 / Math.max(a, b), tank = (x, name, litres, fill, c) => {
      const h = +(litres * scale).toFixed(1);
      return box('#8ba1ad', x + 28, 6, 22, 7) + box('#6b818d', x + 34, 13, 10, 8) + box('#66c5f0', x + 37, 21, 4, 78 - h) + `<path fill="#fff" fill-opacity=".75" d="M${x} 36h78v66h-78z"/>` + box(c, x, 102 - h, 78, h) + box('#ffffff66', x, 102 - h, 78, 3) + box('#66c5f0', x + 37, 36, 4, 66 - h)
        + `<path fill="none" stroke="${dark}" stroke-width="3" stroke-linejoin="round" d="M${x} 34v69h78V34"/>` + word(litres + ' L', x + 39, 96, 15) + tag(`+${fill}`, x + 74, 18, '#ffe08a') + word(name, x - 14, 74, 22);
    };
    return box('#e2f4ea', 0, 0, 320, 120) + box('#c9a27a', 0, 104, 320, 16) + tank(50, 'A', a, fillA, '#5cb7e8') + tank(206, 'B', b, fillB, '#5cb7e8');
  },
};
export const problemArt = ([kind, ...numbers]) => `<svg class="at-problem" viewBox="0 0 320 120" aria-hidden="true">${art[kind](...numbers)}</svg>`;
