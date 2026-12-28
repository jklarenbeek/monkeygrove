const svg = content => `<svg viewBox="0 0 280 126" aria-hidden="true">${content}</svg>`;
const line = (x, y, a, b) => `<path stroke="#467690" stroke-width="2" d="M${x} ${y}L${a} ${b}"/>`;
const text = (x, y, n) => `<text x="${x}" y="${y}" fill="#173451" text-anchor="middle" font-size="13">${n}</text>`;

export function drawing({ skillId, meta: { a, b, c, values, s, map } }) {
  if (skillId === 'chart' || skillId === 'average') {
    const bars = values.map((n, i) => {
      const x = 68 + 72 * i, h = 76 * n / Math.max(...values);
      return `<rect fill="${['#00928d', '#df7043', '#6163bc'][i]}" x="${x - 20}" y="${98 - h}" width="40" height="${h}" rx="5"/>` +
        text(x, 91 - h, n) + text(x, 116, 'ABC'[i]);
    });
    return svg(bars.join('') + line(22, 98, 258, 98)) + '<table><tbody><tr>' +
      values.map((_, i) => '<th>' + 'ABC'[i] + '</th>').join('') + '</tr><tr>' +
      values.map(v => '<td>' + v + '</td>').join('') + '</tr></tbody></table>';
  }
  if (skillId === 'coordinates') {
    const [x, y] = values, u = 40 + x * 12, v = 108 - y * 5;
    const marks = Array.from({ length: 17 }, (_, i) =>
      line(40 + i * 12, 108, 40 + i * 12, 111) + line(37, 108 - 5 * i, 40, 108 - 5 * i)).join('');
    return svg(marks + line(40, 12, 40, 108) + line(40, 108, 253, 108) + text(20, 17, 'y') + text(265, 112, 'x') +
      text(29, 119, 0) + `<path d="M${u} ${v}h${12 * a}v-${5 * b}" stroke="#c75138" stroke-width="3" fill="none"/>
      <circle cx="${u}" cy="${v}" r="4" fill="#006655"/>` + text(u + 6 * a, v + 15, a) +
      text(u + 12 * a + 12, v - 2 * b, b) + text(u + 12 * a, v - 5 * b - 6, '★'));
  }
  if (skillId === 'frac_terms') {
    return svg(Array.from({ length: b }, (_, i) =>
      `<rect x="${18 + 244 * i / b}" y="44" width="${244 / b - 1}" height="31" rx="3" fill="${i < a ? '#138f91' : '#dbd6bc'}"/>`).join('') +
      text(18, 99, 0) + text(262, 99, 1));
  }
  if (skillId === 'estimate' || skillId === 'scale') {
    const axis = (value, y, lo, hi, label) => line(28, y, 252, y) + text(28, y + 22, lo) + text(252, y + 22, hi) +
      Array.from({ length: 11 }, (_, i) => line(28 + i * 22.4, y - 5, 28 + i * 22.4, y + 5)).join('') +
      text(28 + 224 * (value - lo) / (hi - lo), y - 10, label);
    if (skillId === 'scale') return svg(axis(map * s, 62, 0, s * 10, '★'));
    return svg([a, b].map((n, i) => {
      const lo = Math.floor(n / 10) * 10;
      return axis(n, 30 + 64 * i, lo, lo + 10, n);
    }).join(''));
  }
  const box = skillId === 'volume', z = box ? 4 * c : 0;
  const scale = Math.min(196 / a, (90 - z) / b);
  const width = scale * a, height = scale * b, x = 140 - (width + z) / 2, y = 58 - (height - z) / 2;
  const depth = box ? `<path fill="#f3b551" d="M${x} ${y}l${z} -${z}h${width}l-${z} ${z}Z"/>
    <path fill="#297993" d="M${x + width} ${y}l${z} -${z}v${height}l-${z} ${z}Z"/>` +
    text(x + width + z + 10, y - z + 7, c) : '';
  const outline = skillId === 'perimeter';
  const grid = skillId === 'area' ? Array.from({ length: a - 1 }, (_, i) => line(x + scale * (i + 1), y, x + scale * (i + 1), y + height)).join('') +
    Array.from({ length: b - 1 }, (_, i) => line(x, y + scale * (i + 1), x + width, y + scale * (i + 1))).join('') : '';
  return svg(depth + `<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${outline ? '#fff2d6' : '#a2e8d8'}"
    stroke="${outline ? '#dc612e' : '#13757b'}" stroke-width="3"/>` + grid +
    text(x - 15, y + height / 2 + 5, b) + text(x + width / 2, y + height + 18, a) +
    (outline ? text(x + width + 15, y + height / 2 + 5, b) + text(x + width / 2, y - 5, a) : ''));
}

// What a hint may say before the answer: the way there, or for the parts of a fraction where to look.
export const cue = q => q.skillId === 'frac_terms' ? `${q.meta.a}/${q.meta.b} ${q.meta.flip ? '▲' : '▼'}` : reasoning(q);

export function reasoning({ skillId, answer, meta: { a, b, c, flip, values, map, s } }) {
  switch (skillId) {
    case 'scale': return map + ' × ' + s;
    case 'coordinates': return flip ? values[0] + ' + ' + a : values[1] + ' + ' + b;
    case 'frac_terms': return flip ? '▲ ' + a : '▼ ' + b;
    case 'estimate': return Math.round(a / 10) * 10 + ' + ' + Math.round(b / 10) * 10;
    case 'perimeter': return [a, b, a, b].join(' + ');
    case 'area': return a + ' × ' + b;
    case 'volume': return [a, b, c].join(' × ');
    case 'chart': return Math.max(...values) + ' − ' + Math.min(...values);
    case 'average': return '(' + values.join(' + ') + ') ÷ 3';
    default: return String(answer);
  }
}
