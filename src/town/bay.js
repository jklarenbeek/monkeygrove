import { say as s } from '../atlas/paper.js';
import { reducedMotion } from '../a11y.js';
import { seasonNow, soils, tufts, turf } from './wear.js';
import { west, east, kit, row, col, colours } from './plan.js';
import { linksAt, working } from './life.js';
import { model, asphalt, block as b, group, path, point, top, duck } from './models.js';

const xy = i => [74 + 60 * col(i) - 12 * row(i), 40 + 52 * row(i) + 8 * col(i)];
const center = i => [xy(i)[0] + 24, xy(i)[1] + 30];
const foam = '#faffde', yellow = '#ffdf58';

function road(tiles, i, index) {
  const links = linksAt(tiles, i, index);
  const c = asphalt[tiles[i].style];
  let out = '';
  for (const [r, paint] of [[19, foam], [16, c]]) {
    out += top(30 - r, 30 - r, 0, r * 2, r * 2, paint);
    for (const d of links) {
      if (Math.abs(d) === 1) out += top(d < 0 ? 0 : 30, 30 - r, 0, 30, r * 2, paint);
      else out += top(30 - r, d < 0 ? 0 : 30, 0, 2 * r, 30, paint);
    }
  }
  for (const d of links) {
    out += Math.abs(d) === 1 ? top(d < 0 ? 3 : 40, 28, 0, 17, 4, yellow) : top(28, d < 0 ? 3 : 40, 0, 4, 17, yellow);
  }
  return out;
}

function harbour(right, open) {
  let out = b(0, 15, -4, 31, 31, 4, '#a35c36');
  for (let i = 0; i < 5; i++) out += b(6 * i, 15, 0, 5.7, 31, 2, '#ffc273');
  for (const z of [14, 43]) out += b(9, z, -3, 5, 5, 10, '#9d4e2f') + b(9, z, 7, 5, 5, 2, '#fff3b1');
  return out + b(10, 15, 9, 3, 3, 32, '#734932') + b(9, 14, 41, 5, 5, 5, yellow)
    + b(right ? -8 : 13, 16, 27, 18, 2, 13, right && !open ? '#ff4a31' : '#018694')
    + b(right ? -1 : 19, 18, 31, 6, 1, 6, foam);
}

function shore(tiles, index, select, hints) {
  const season = seasonNow(), grass = soils[index % soils.length].map(c => turf(c, season)), [blade, , petal] = tufts(season);
  let ground = b(-5, -5, -22, 310, 310, 4, '#9effef') + b(-3, -3, -18, 306, 306, 9, '#ffc574')
    + b(-1, -1, -9, 302, 302, 7, '#c7833d') + b(0, 0, -3, 300, 300, 3, season === 'winter' ? '#bdd6e6' : turf('#58b55a', season)); // also the lines between the lots
  for (const [i, t] of tiles.entries()) {
    const picked = select === i, mark = hints.includes(i);
    const x = col(i) * 60, z = row(i) * 60;
    const plot = grass[(i + row(i) + index) % grass.length];
    ground += top(x + .55, z + .55, 0, 58.9, 58.9, picked ? '#ffed90' : mark ? '#d9ee7a' : plot);
    if (!t && !mark) {
      const px = x + 5 + i * 7 % 33, pz = z + 6 + i * 13 % 32;
      ground += top(px, pz, 0, 7, 4, (season === 'summer' ? '#fff9a7' : petal) + 'aa') + top(px + 7, pz + 6, 0, 4, 6, blade + 'aa');
    }
    if (t?.id === 'road') ground += group(...point(x, z), road(tiles, i, index));
    if (picked || mark) {
      const pts = [[3, 3], [57, 3], [57, 57], [3, 57]].map(([u, v]) => point(x + u, z + v));
      ground += `<polygon points="${pts.join(' ')}" fill="none" stroke="${picked ? '#fff' : '#237558'}"
        stroke-width="${picked ? 4 : 2}" stroke-dasharray="${picked ? 'none' : '5 3'}"/>`;
    }
    if (mark) ground += group(...point(x + 30, z + 30),
      path('M-3 -10h6v7h7v6H3v7h-6V3h-7v-6h7Z', '#267653'), 'bt-float');
  }
  return group(74, 40, ground);
}

function bus(route, calm, guest) {
  const stops = route.map(i => center(i));
  const [x, y] = stops[0];
  const d = 'M' + stops.map(([px, py]) => [px - x, py - y]).join('L');
  const motion = calm ? '' : `<animateMotion path="${d}" dur="${Math.max(3, stops.length * .55)}s" repeatCount="indefinite"/>`;
  let van = top(-13, -7, 0, 34, 20, '#193f5344') + b(-15, -9, 4, 31, 18, 12, '#ffc532')
    + b(-15, -9, 16, 31, 18, 3, '#fff5af');
  for (const px of [-12, -3, 6]) van += b(px, 9, 9, 7, 1, 6, '#175378');
  van += b(16, -7, 9, 1.5, 14, 6, '#185c82') + b(16, 6, 5, 3, 3, 4, foam);
  for (const px of [-11, 6]) van += b(px, 8, 0, 6, 3, 7, '#163d55');
  const rider = guest ? guest.replace('<svg ', '<svg x="-20" y="-55" width="40" height="40" ') : '';
  return `<g transform="translate(${x} ${y})"><g>${motion}${van}${rider}</g></g>`;
}

function customers(count) {
  let guests = '';
  for (let n = 0; n < count; n++) {
    const x = 10 + n * 38;
    const scoop = b(x + 5, 2, 5, 3, 3, 6, '#eb8b39') + b(x + 4, 1, 11, 6, 6, 5, n ? '#ef5484' : foam);
    guests += group(0, 0, duck(x - 6, -6, 1) + scoop, 'bt-float');
  }
  return group(...point(0, 53), guests, 'bt-customers');
}

function details(tiles, info, raised) {
  let art = '';
  for (const [i, t] of tiles.entries()) {
    if (!t || t.id === 'road') continue;
    const live = working(tiles, info, i);
    const look = model(t, live) + (info.sales.has(i) ? customers(info.sales.get(i)) : '');
    art += group(...xy(i), look, raised === i ? 'bt-pop' : '');
  }
  return art;
}

function ferry() {
  const hull = top(0, -5, -4, 48, 21, '#ddffeb') + b(4, -3, -1, 39, 17, 7, '#ec573c') +
    b(1, -3, 5, 45, 17, 4, foam) + b(9, -1, 9, 17, 13, 10, '#25abbb') +
    b(11, 12, 12, 10, 1, 5, '#d4faff') + b(6, -3, 19, 23, 16, 3, yellow) +
    b(13, 0, 22, 6, 6, 6, '#184b66') + duck(28, -2, 9);
  return group(38, 342, hull, 'bt-float');
}

function waves() {
  let out = '';
  for (let i = 0; i < 28; i++) out += group(i * 83 % 382, (i * 193 + 9) % 355,
    path('M0 0h8v-2h10v2h-7v2H0Z', i % 2 ? '#f5ffffaa' : '#70e4db'));
  return out + ferry() + group(354, 304, duck(0, 0, 0) + duck(13, 10, 0), 'bt-float');
}

export function paintBay(tiles, index, info, selected, hints, raised, guest) {
  const start = west(index), end = east(index);
  const [ax, ay] = xy(start), [bx, by] = xy(end);
  const dock = group(Math.max(5, ax - 30), ay - 4, harbour(false, true)) +
    group(Math.min(368, bx + 60), by + 8, harbour(true, !!info.route));
  const grid = tiles.map((t, i) => {
    const label = t ? s(...kit(t.id).name) : hints.includes(i) ? s('Weg hier', 'Road here') : s('Gras', 'Grass');
    const address = String.fromCharCode(65 + col(i)) + (row(i) + 1);
    return `<button type="button" class="bt-tile" id="bt-lot-${i}" aria-label="${address} · ${label}" aria-pressed="${selected === i}"></button>`;
  }).join('');
  return `<svg class="bt-sea" aria-hidden="true" viewBox="0 0 388 362">
    ${waves()}${shore(tiles, index, selected, hints)}${dock}${details(tiles, info, raised)}
    ${info.route ? bus(info.route, reducedMotion(), guest) : ''}</svg>
    <div class="bt-grid">${grid}</div>`;
}

export function postcard(tiles) {
  const lawn = turf('#a4e588', seasonNow());
  const squares = tiles.map((t, i) => {
    const fill = !t ? lawn : t.id === 'road' ? '#375871' : colours[t.paint];
    return `<rect x="${col(i) * 10}" y="${row(i) * 10}" width="10" height="10" rx="1" fill="${fill}"/>`;
  });
  return `<svg viewBox="0 0 50 50" aria-hidden="true">${squares.join('')}</svg>`;
}
