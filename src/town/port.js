import { reducedMotion } from '../a11y.js';
import { carrier } from './haul.js';
import { block } from './models.js';
import { ocean, point } from './hex-paper.js';
import { lift } from './budget.js';

// The same little hoist appears in the budget preview and on the quay.
export const crane = `<g class="fr-crane" stroke="#573422" stroke-width="1.5" stroke-linejoin="round">
  <path fill="#d77b21" d="M-25 1h14v5h-14zM-22 1v-42h7V1z"/>
  <path fill="#ffcd38" d="M-26 -34h44v-6h-44zM-23 -4l8 -8 -8 -8 8 -8 -8 -6z"/>
  <path fill="#3ec6c7" d="M-26 -34h14v11h-14z"/>
  <path fill="none" d="M13 -34v9l-5 5m5 -5 5 5"/>
  <path fill="#ed9846" d="M6 -20h14v11H6z"/><path fill="#ffed92" d="M11 -20h4v11h-4z"/>
</g>`;

const canopy = `<path fill="#84482b" d="M-14 -12H14V13H-14Z"/>
  <path fill="#ffb238" d="M-16 4H16V12H-16Z"/>
  <path fill="#fff0bd" d="M-17 3H17V6H-17ZM-18 -14L-13 -23H13L18 -14V-8H-18Z"/>
  <path fill="#ef4e39" d="M-18 -14L-13 -23H-8L-11 -14V-8H-18ZM-4 -14L-3 -23H3L4 -14V-8H-4ZM11 -14L8 -23H13L18 -14V-8H11Z"/>
  <path fill="#ff5441" d="M-10 -3H-4V3H-10ZM-3 -4H2V3H-3Z"/><path fill="#91d949" d="M-10 -5H-5V-2H-10ZM-4 -6H1V-3H-4Z"/>
  <path fill="#56d8ff" d="M5 -4H11V3H5Z"/>`;
const fruit = `<path fill="#fb473e" d="M-9 -5H9V3H6V7H3V10H-3V7H-6V3H-9Z"/>
  <path fill="#299c45" d="M-7 -8H-2V-11H1V-8H7V-4H2V-2H-2V-4H-7Z"/>
  <path fill="#fffab0" d="M-6 -2H-4V0H-6ZM3 -1H5V1H3ZM-1 3H1V5H-1Z"/>`;
const drop = `<path fill="#139ee4" d="M-2 -10H2V-6H5V-2H8V6H5V9H-5V6H-8V-2H-5V-6H-2Z"/>
  <path fill="#adfcff" d="M-5 0H-2V4H1V6H-5Z"/>`;
const at = (i, body) => `<g transform="translate(${point(i)})">${body}</g>`;
// A shallower camera than the terrain so the cargo shows above the wheels.
const cargo = [false,true].map(boat => {
  const box = (x,z,y,w,d,h,c) => block(x, z*.56, y*1.14, w, d*.56, h*1.14, c);
  return `<g transform="scale(.74) translate(-27 -18)">${carrier(boat,box)}</g>`;
});

// Show the real saved route. Animation only illustrates the saved shipment,
// so closing it, changing layouts or playing without motion never blocks trade.
export function port(a, lines, sent) {
  let trails = '', flags = '', trip = '';
  lines.forEach(({ path, load }, i) => {
    if (path.length < 2) return;
    const points = path.map(point);
    const stop = path.at(-1), colour = i ? '#075d90' : '#9a411c';
    const shift = lines[1-i].path.at(-1) === stop ? (i ? 16 : -16) : 0;
    trails += `<g fill="none" stroke-linejoin="round" stroke-linecap="round">
      <polyline points="${points.join(' ')}" stroke="${colour}" stroke-width="8"/>
      <polyline points="${points.join(' ')}" stroke="${i ? '#6be6ff' : '#ffff90'}" stroke-width="4" stroke-dasharray="3 7"/></g>`;
    flags += at(stop, `<g transform="translate(${shift} -23)"><path fill="${colour}" d="M-5 11H5L0 22Z"/>
      <circle r="14" fill="#ffffec" stroke="${colour}" stroke-width="2"/>${i ? drop : fruit}</g>`);
    if (i === sent && !reducedMotion()) {
      trip = `<g class="fr-trip"><animateMotion path="M${points.reverse().join(' L')}" begin="indefinite"
        dur="${Math.min(3.2,.9 + path.length*.32)}s" fill="freeze" calcMode="paced"/>${cargo[i]}</g>`;
    } else if (load) flags += at(stop, `<g transform="translate(${shift} 10) scale(${shift ? .66 : 1})">${cargo[i]}</g>`);
  });
  return ocean(a, trails + at(9, canopy + (lift(a.p) ? '<g transform="translate(-13 -6)">' + crane + '</g>' : '')) + flags + trip);
}
