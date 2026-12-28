// Miniature island landmarks. Blocks share a dimetric projection with a
// sunlit top and shaded east face. No font, texture, or network dependency.
const colours = {
  grass: ['#a1df5e', '#5aba66', '#28916a'], sand: ['#ffe8a4', '#fbbb63', '#c17441'],
  wood: ['#ffbd77', '#b86a43', '#843f3d'], red: ['#ff926b', '#e95c48', '#aa3e46'],
  ink: ['#56758f', '#304966', '#233052'], blue: ['#77e6ec', '#2caac4', '#2372a6'],
  cream: ['#fffdf2', '#ffedca', '#e5bb94'], gold: ['#fff484', '#ffb929', '#ed7d1d'],
  leaf: ['#54d994', '#249b77', '#147574'], grape: ['#cb98ee', '#935bc9', '#673c99'],
};
const point = (x, y, h) => [72 + (x - y) * 5, 48 + (x + y) * 2.45 - 5 * h];
const poly = (colour, ...p) => `<polygon fill="${colour}" points="${p.join(' ')}"/>`;
export function block(x, y, z, w, d, h, colour) {
  const [a, b, c] = colours[colour];
  const base = (u, v) => point(x + u, y + v, z);
  const top = (u, v) => point(x + u, y + v, z + h);
  return poly(b, base(0, d), base(w, d), top(w, d), top(0, d))
    + poly(c, base(w, d), base(w, 0), top(w, 0), top(w, d))
    + poly(a, top(0, 0), top(0, d), top(w, d), top(w, 0));
}

function cabin(floors, roof) {
  const height = 3 * floors;
  let art = block(2, 1, 0, 6, 5, height, 'cream');
  for (let z = 0; z < floors; z++) {
    for (const x of [2.7, 6.3]) art += block(x, 6, z * 3 + 1, 1, .2, 1.3, 'blue');
    for (const y of [2, 4]) art += block(8, y, z * 3 + 1, .2, 1, 1.3, 'blue');
  }
  art += block(4.3, 6, 0, 1.4, .3, 2.2, 'wood');
  for (let i = 0; i < 3; i++) art += block(1.6, .6 + i, height + i * .72, 6.8, 5.8 - 2 * i, .75, roof);
  return art;
}

export function landmark(id) {
  let a = '';
  if (id === 'trade') {
    a += block(2, 2, 0, 6, 5, 1.4, 'wood') + block(1, 2, 1.4, 8, 5, .6, 'red');
    a += block(4.7, 4, 2, .5, .5, 8, 'wood');
    for (let i = 0; i < 6; i++) a += block(2 + i * .4, 4.5, 3 + i, 6 - i * .8, .45, 1, i === 2 ? 'gold' : 'cream');
    return a + block(5, 4, 9.5, 2, .4, 1, 'red');
  }
  if (id === 'bridge') {
    for (const y of [1, 7]) a += block(1, y, 0, 8, 2, .45, 'grass');
    for (const y of [1, 7]) for (const x of [2, 7]) a += block(x, y, .4, 1, 1, 4, 'wood');
    for (let i = 0; i < 8; i++) a += block(2, 1 + i, 2, 6, .94, .5, i % 2 ? 'sand' : 'wood');
    for (const x of [2, 7]) a += block(x, 1, 4.2, .8, 7, .55, 'red');
    return a;
  }
  if (id === 'weather' || id === 'light') {
    for (let i = 0; i < 3; i++) a += block(3, 2, i * 2.3, 4, 4, 2.3, i === 1 ? 'red' : 'cream');
    a += block(2.6, 1.6, 6.9, 4.8, 4.8, .6, 'ink') + block(3.4, 2.4, 7.5, 3.2, 3.2, 2, id === 'light' ? 'gold' : 'blue');
    a += block(3, 2, 9.5, 4, 4, .7, 'red') + block(4, 3, 10.2, 2, 2, .8, 'red');
    if (id === 'weather') a += block(7, 7, 0, .45, .45, 6, 'ink') + block(7, 7, 5, 3, .4, 1.1, 'gold');
    return a;
  }
  if (id === 'architect') {
    for (const x of [2, 7]) for (const y of [1, 5]) a += block(x, y, 0, 1, 1, 4, 'wood');
    return a + block(2, 1, 4, 6, 5, .6, 'cream') + block(3, 1, 4.6, 1, 1, 4, 'gold')
      + block(1, 1, 8.6, 9, 1, .8, 'gold') + block(9, 1, 5.5, .3, .3, 3.1, 'ink') + block(8, 1, 4.5, 2, 2, 1, 'red');
  }
  a = cabin(id === 'hotel' ? 3 : 1, id === 'hotel' ? 'blue' : id === 'detective' ? 'grape' : 'red');
  if (id === 'restaurant') {
    for (let x = 2; x < 8; x++) a += block(x, 6, 2.5, 1, 1.8, .45, x % 2 ? 'red' : 'cream');
    a += block(6, 2, 4, 1, 1, 3, 'wood');
  }
  if (id === 'detective') a += block(7.5, 7, 0, .6, .6, 4, 'ink') + block(7, 6.5, 4, 1.6, 1.6, 1.5, 'gold');
  return a;
}

export function island(id, lit = false) {
  const sea = ['bridge', 'trade'].includes(id);
  const tree = block(.9, 7, 0, .8, .8, 2, 'wood') + block(.1, 6.2, 2, 2.4, 2.4, 2, 'leaf')
    + block(.5, 6.6, 4, 1.6, 1.6, 1.4, 'grass');
  return `<svg class="ex-isle" aria-hidden="true" viewBox="11 0 122 109">
    <ellipse cx="72" cy="85" rx="52" ry="15" fill="#117c94" opacity=".3"/>
    <path d="M8 78h17m-11 5h5m96 6h13m-96 9h12m62-35h18" stroke="#bafaff" stroke-width="2.4"/>
    ${lit ? '<circle class="ex-glow" cx="72" cy="52" r="44" fill="#fff19f" opacity=".75"/>' : ''}
    ${block(0, 0, -1.6, 10, 10, 1, 'sand') + block(0, 0, -.6, 10, 10, .6, sea ? 'blue' : 'grass')}
    ${landmark(id)}${sea ? '' : tree + block(8, 8, 0, .9, .9, .8, 'gold')}
  </svg>`;
}

export const put = (x, y, size, art) => `<g transform="translate(${x} ${y}) scale(${size}) translate(-72 -70)">${art}</g>`;
export const buoy = lit => block(3, 3, 0, 4, 4, 1.4, 'red') + block(3.8, 3.8, 1.4, 2.4, 2.4, 3.4, 'cream')
  + block(3.4, 3.4, 4.8, 3.2, 3.2, 2.4, lit ? 'gold' : 'ink') + block(3.8, 3.8, 7.2, 2.4, 2.4, .8, 'red');
export const haven = () => block(0, 0, -1.6, 10, 10, 1, 'sand') + block(0, 0, -.6, 10, 10, .6, 'grass') + landmark('light');

export function diagram(v, input = '') {
  if (!v) return '';
  const { type, values, labels, a, b, unit } = v;
  if (type === 'nets') {
    const net = (x, label, lid) => `<g transform="translate(${x} 3)"><text x="0" y="34">${label}</text>
      ${[[0,1],[1,1],[2,1],[1,0],[1,2], ...(lid ? [[1,3]] : [])].map(([a,b]) =>
    `<rect x="${17 + a * 16}" y="${b * 16}" width="16" height="16" stroke="#156880" fill="#82e2d6"/>`).join('')}</g>`;
    return `<svg class="ex-diagram" viewBox="0 0 165 70">${net(2, 'A', true)}${net(92, 'B', false)}</svg>`;
  }
  if (type === 'pie') {
    return `<svg class="ex-diagram" viewBox="-41 -41 82 82"><defs><pattern id="ex-stripe" width="6" height="6" patternUnits="userSpaceOnUse">
      <rect width="6" height="6" fill="#ffdb6b"/><path stroke="#704022" stroke-width="2" d="M0 0V6"/></pattern></defs>
      ${Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${i * 45})" d="M0 0V-39A39 39 0 0 1 27.577-27.577Z"
          stroke="#163f55" stroke-width="1.5" fill="${i < v.parts ? 'url(#ex-stripe)' : '#9aebea'}"/>`).join('')}</svg>`;
  }
  if (type === 'table') return `<table class="ex-table"><caption>${unit}</caption><thead><tr>${labels.map(l => `<th>${l}</th>`).join('')}</tr></thead>
    <tbody><tr>${values.map(x => `<td>${x}</td>`).join('')}</tr></tbody></table>`;
  if (type === 'bars') {
    const last = Number(input) || 0;
    const max = Math.max(...values, last);
    return `<div class="ex-bars">${labels.map((l, i) => `<div><b>${l}</b><i style="width:${(values[i] ?? last) * 66 / max}%"></i>
      <span>${values[i] ?? (last || '?')} ${unit}</span></div>`).join('')}</div>`;
  }
  if (type === 'grid') {
    const step = 15, down = 15 + b * step; // a step north is as long as a step east
    return `<svg class="ex-diagram" viewBox="0 0 ${39 + a * step} ${26 + b * step}"><path d="M17 ${down}h${a * step}V15" stroke="#008d94" stroke-width="4" fill="none"/>
    ${Array.from({ length: b + 1 }, (_, row) => Array.from({ length: a + 1 }, (_, col) =>
    `<circle cx="${17 + col * step}" cy="${down - row * step}" r="2.2" fill="#18455f"/>`).join('')).join('')}
    <text x="1" y="${down + 9}">A</text><text x="${23 + a * step}" y="13">B</text></svg>`;
  }
  const w = a * 6, h = b * 6;
  return `<svg class="ex-diagram" viewBox="0 0 ${w + 50} ${h + 22}"><rect x="4" y="18" width="${w}" height="${h}" fill="#91d981" stroke="#237f68" stroke-width="2"/>
    ${v.cut ? `<rect x="4" y="18" width="18" height="12" fill="#56c4e7"/>` : ''}
    <text x="4" y="13">${a} ${unit}</text><text x="${w + 10}" y="${23 + h / 2}">${b} ${unit}</text></svg>`;
}
