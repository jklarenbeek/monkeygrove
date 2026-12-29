// The sea of the seven lights, behind every page of the expeditions and by the light of the hour.
// Every light that a child earns burns on its buoy, brings the boat a buoy nearer to the harbour
// and takes away some of the mist.
import { put, buoy, haven, landmark } from './art.js';

const hours = { // high and low sky, far and near water, the far coast, waves
  dawn: ['#86bce6', '#ffdcbc', '#8fc3cc', '#2f82a6', '#8fb3c4', '#e2fbff'],
  day: ['#55bcef', '#e4f8f0', '#62cad8', '#1d7ea8', '#8bcdbd', '#e2fbff'],
  dusk: ['#36629f', '#ffb78c', '#c99c98', '#246b95', '#6f7f9c', '#ffe2c4'],
  night: ['#0d2750', '#3a7f97', '#2f718b', '#113a60', '#24506f', '#8fd0e0'],
};
const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}z`;
const cloud = (x, y, k) => rect(x, y, 34 * k, 6 * k) + rect(x + 8 * k, y - 5 * k, 17 * k, 5.4 * k);

export function openSea(count, wide, hour = 'day') {
  const [W, H, far] = wide ? [640, 420, 118] : [390, 844, 176];
  const [high, low, distant, near, coast, wave] = hours[hour] || hours.day, dark = hour === 'night';
  const way = i => wide ? [62 + i * 66, far + 58 + (i % 2 ? 28 : 0)] : [32 + i * 42, far + 44 + (i % 2 ? 24 : 0)];
  const size = wide ? .68 : .56, [harbourX, harbourY] = wide ? [548, far + 24] : [338, far + 14];
  const glow = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#sea-shine)"/>`;
  const buoys = Array.from({ length: 7 }, (_, i) => {
    const [x, y] = way(i), lit = i < count;
    return (lit ? glow(x, y - 22 * size, 46 * size) : '') + put(x, y, size, buoy(lit));
  });
  let hills = '';
  for (let x = -20, i = 0; x < W; x += 30, i++) { const h = 8 + (i * 7 % 5) * 5; hills += rect(x, far - h, 30.5, h + 1); }
  let waves = '';
  for (let i = 0; i < 46; i++) {
    const y = far + 10 + (i / 46) ** 1.3 * (H - far - 20), long = 9 + 20 * (y - far) / (H - far);
    waves += rect(+((i * .618 % 1) * W - 8).toFixed(1), +y.toFixed(1), +long.toFixed(1), long > 18 ? 3 : 2);
  }
  const stars = Array.from({ length: 36 }, (_, i) => rect(+((i * 61.7) % W).toFixed(1), +((i * 23.9) % (far - 40)).toFixed(1), 2, 2)).join('');
  const thick = 1 - count / 7;
  const mist = [[.02, 4, .5], [.42, -12, .6], [.24, 40, .55], [.66, 62, .4], [-.06, 88, .5], [.4, 108, .6]]
    .map(([x, y, w], i) => `<path d="M${(x * W).toFixed()} ${far + y}h${(w * W).toFixed()}v13h${(-.2 * w * W).toFixed()}v11h${(-.55 * w * W).toFixed()}v-11h${(-.25 * w * W).toFixed()}z" opacity="${((dark ? .3 : .55) * thick * (i % 2 ? .8 : 1)).toFixed(2)}"/>`).join('');
  const [boatX, boatY] = count ? way(count - 1) : wide ? [12, far + 74] : [-2, far + 56];
  const sun = dark ? '#fff3c4' : hour === 'day' ? '#fff3a8' : '#ffe2a0', sunX = wide ? 130 : 70, sunY = wide && hour === 'day' ? 34 : far - 74;
  return `<svg aria-hidden="true"${dark || hour === 'dusk' ? ' class="dark-sky"' : ''} viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMin slice"><defs>
    <linearGradient id="sea-air" x2="0" y2="1"><stop stop-color="${high}"/><stop offset="1" stop-color="${low}"/></linearGradient>
    <linearGradient id="sea-water" x2="0" y2="1"><stop stop-color="${distant}"/><stop offset=".6" stop-color="${near}"/></linearGradient>
    <radialGradient id="sea-shine"><stop stop-color="#fff3b0" stop-opacity=".9"/><stop offset="1" stop-color="#ffe27a" stop-opacity="0"/></radialGradient></defs>
    <path fill="url(#sea-air)" d="${rect(0, 0, W, far + 1)}"/>${dark ? `<path fill="#fff6cf" d="${stars}"/>` : ''}
    <path fill="${sun}" d="${rect(sunX, sunY + 6, 40, 28)}${rect(sunX + 6, sunY, 28, 40)}"/>
    <path fill="#fff" fill-opacity="${dark ? .16 : .8}" d="${cloud(W * .34, 74, 1.3)}${cloud(W * .74, 40, 1.6)}${cloud(W * .03, far - 46, 1)}"/>
    <path fill="${coast}" d="${hills}"/><path fill="url(#sea-water)" d="${rect(0, far, W, H - far)}"/><path fill="${wave}" fill-opacity=".45" d="${waves}"/>
    ${count === 7 ? glow(harbourX, harbourY - 60 * size, 130 * size) : ''}${put(harbourX, harbourY, size * 1.6, haven())}
    ${buoys.filter((_, i) => i % 2 === 0).join('')}${buoys.filter((_, i) => i % 2).join('')}
    ${put(boatX + (wide ? 34 : 22), boatY + 12, size * 1.1, landmark('trade'))}<g fill="${dark ? '#b9d6e6' : '#f2f8fb'}">${mist}</g></svg>`;
}
