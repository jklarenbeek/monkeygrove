// The treasure chest at the end of a lesson, in blocks like the island itself. The lid, the
// light and the prizes move in style.css (.chest-*).
const box = (x, y, w, h, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`;
const bands = (y, h) => [22, 86].map(x => box(x, y, 12, h, '#ffc93e') + box(x, y, 3, h, '#ffe28a')).join('');
const COINS = [[12, 43], [24, 39], [36, 41], [48, 36], [60, 38], [72, 35], [84, 40], [96, 43]]; // a pile, highest in the middle

export const chestArt = `<svg viewBox="0 0 120 104" aria-hidden="true">
  <g class="chest-inside">${box(10, 34, 100, 22, '#3d2110')}${COINS.map(([x, y], i) => box(x, y, 12, 20, i % 2 ? '#f7b62c' : '#ffd24d') + box(x, y, 12, 4, '#fff0a8')).join('')}</g>
  ${box(6, 50, 108, 48, '#a8642f')}${box(6, 50, 108, 5, '#d08c4c')}${box(6, 66, 108, 3, '#8a4f24')}${box(6, 81, 108, 3, '#8a4f24')}${box(6, 93, 108, 5, '#6f3e1c')}${bands(50, 48)}
  <g class="chest-lid">${box(14, 14, 92, 8, '#d8965a')}${box(8, 20, 104, 28, '#bd7638')}${box(8, 32, 104, 3, '#9a5c29')}${box(4, 45, 112, 8, '#8a4f24')}
    ${box(22, 14, 12, 39, '#ffc93e')}${box(22, 14, 3, 39, '#ffe28a')}${box(86, 14, 12, 39, '#ffc93e')}${box(86, 14, 3, 39, '#ffe28a')}
    ${box(51, 40, 18, 24, '#ffc93e')}${box(51, 40, 18, 4, '#ffe28a')}${box(57, 48, 6, 10, '#6f3e1c')}</g></svg>`;

export const sparks = Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30 + (i % 3) * 7}deg;--far:${88 + (i * 37) % 46}px;--c:${['#ffc93e', '#ff7fae', '#5fd0ff', '#8be07a'][i % 4]};--w:${(i % 4) * 45}ms"></i>`).join('');
