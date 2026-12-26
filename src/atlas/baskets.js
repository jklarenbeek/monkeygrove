import { friend } from '../screens/figures.js';

// The price and quantity are also written on each button, so the picture
// never has to be counted to understand an offer.
function basket(count, bread = false, size = '100%') {
  const fruit = Array.from({ length: count }, (_, i) => {
    const columns = count === 6 ? 3 : 2;
    const x = 56 + 26 * (i % columns - (columns - 1) / 2);
    const y = 42 - Math.floor(i / columns) * 21;
    return bread ? `<g transform="translate(${x} ${y}) rotate(-24)">
      <ellipse rx="14" ry="10" fill="#db7123" stroke="#903a16"/>
      <path d="M-7 -6l4 9m2-11 5 10m2-9 4 7" stroke="#ffe997" stroke-width="3"/></g>`
      : `<g transform="translate(${x} ${y})">
        <path d="M0 -7q6-15 13-9Q9-6 0-7" fill="#187949"/>
        <path d="M0-9C-19-17-13 13 0 11C13 13 19-17 0-9" fill="#ee423b" stroke="#a82530"/>
        <ellipse cx="-6" cy="-4" rx="3" ry="2" fill="#ffe5ae"/></g>`;
  }).reverse().join('');
  return `<svg width="112" viewBox="0 0 112 83" style="max-width:${size}" aria-hidden="true">
    <ellipse cx="56" cy="76" rx="48" ry="5" fill="#913c212b"/>
    <path d="M16 52Q56 -38 96 52" stroke="#995026" stroke-width="6" fill="none"/>
    ${fruit}<path d="M9 49H103L93 75H19Z" fill="#c57734" stroke="#753919" stroke-width="2"/>
    <path d="M12 56H100M16 66H96" stroke="#ffce71" stroke-width="5"/>
    <path d="M28 49L33 75M84 49L79 75" stroke="#8c4722" stroke-width="5"/>
    <rect x="4" y="46" width="104" height="7" rx="3" fill="#924821"/></svg>`;
}

export function offer(pick) {
  if (pick === 'three') return '<span style="display:flex">' + basket(2, false, '33%').repeat(3) + '</span>';
  if (pick === 'two' || pick === 'four') return basket(pick === 'two' ? 2 : 4, true);
  if (pick === 'small' || pick === 'big') return basket(pick === 'small' ? 2 : 6);
  return '';
}

// A clue groups the coins by apple. Before the clue the player sees only
// the quantity for sale, so the first response remains independent.
function showCost(count, price) {
  const coins = Array.from({ length: price / count }, (_, i) =>
    `<circle cx="16" cy="${40 + 16 * i}" r="7" fill="#ffdb49" stroke="#794317" stroke-width="2"/>`).join('');
  const column = `<svg width="34" viewBox="0 0 32 82"><text x="1" y="24" font-size="24">🍎</text>${coins}</svg>`;
  return '<div style="display:flex;justify-content:center">' + column.repeat(count) + '</div>';
}

export function picnic(key, hint) {
  const pair = ['pair','left','extra','each','bread'].includes(key);
  const groups = hint && (key === 'each' || key === 'bulk');
  const display = groups ? showCost(pair ? 2 : 6, pair ? 6 : 12)
    : key === 'left' || key === 'each' ? basket(2)
    : ['bulk','extra','saved'].includes(key) ? basket(6)
    : key ? '' : basket(6) + basket(2, true);
  return `<div aria-hidden="true" style="background:linear-gradient(#a9edff 63%,#8cd879 63%);border-radius:16px;padding:8px;font-size:1.55em">
    <div>${['🐒', '🐢', ...pair ? [] : ['🐰', '🐷', '🐥', '🦉']].map(friend).join(' ')}</div>
    ${display}</div>`;
}
