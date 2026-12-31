import { reducedMotion } from '../a11y.js';
import { canopy, cargo, crane, drop, fruit } from './cargo.js';
import { ocean, point } from './hex-paper.js';
import { lift } from './budget.js';

const at = (i, body) => `<g transform="translate(${point(i)})">${body}</g>`;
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
