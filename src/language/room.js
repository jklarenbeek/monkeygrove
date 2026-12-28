// The room where the language books live: a wall of shelves at night, with the clock of the
// eighth tick, a lantern and the finds of the island between the books. One drawing for every
// screen. It repeats like wallpaper, and the page darkens the middle, where the text is.
const [W, H, bay, step] = [900, 560, 300, 80];
const spines = [['#2f6470', '#5d98a0'], ['#6b3c56', '#a2708a'], ['#7a5230', '#b98a55'], ['#2f4d80', '#6a8cc0'], ['#47643f', '#82a271'], ['#7c3d3d', '#b97366'], ['#54487f', '#8b7fb8']];
const finds = { '0/1': 'lantern', '1/0': 'plant', '1/2': 'globe', '2/1': 'clock', '3/0': 'lantern', '3/2': 'crab', '4/1': 'plant', '5/2': 'lantern', '5/0': 'clock', '6/1': 'globe' };
const things = { // each stands on y = 0, in the middle of 44 wide
  lantern: '<circle cx="22" cy="-22" r="62" fill="url(#lamp)"/><path fill="#5b4327" d="M10-3h24v3H10zM10-38h24v4H10zM19-46h6v8h-6z"/><path fill="#ffd66b" d="M12-34h20v31H12z"/><path fill="#fff3c0" d="M18-26h8v20h-8z"/>',
  plant: '<path fill="#a5603c" d="M12-16h20v5h-3v11H15v-11h-3z"/><path fill="#4f9a5a" d="M19-40h6v24h-6zM9-34h6v6h4v6h-10zM29-38h6v12h-10v-6h4z"/><path fill="#7cc07a" d="M19-46h6v6h-6zM9-38h6v4H9zM29-42h6v4h-6z"/>',
  globe: '<path fill="#8c6238" d="M12-4h20v4H12zM20-10h4v6h-4z"/><path fill="#3f86b5" d="M14-42h16v4h4v4h4v16h-4v4h-4v4H14v-4h-4v-4H6v-16h4v-4h4z"/><path fill="#7fc07c" d="M14-36h10v4h-4v8h-6v-4h-4v-6h4zM26-26h8v6h-4v4h-4z"/>',
  clock: '<path fill="#8c6238" d="M4-48h36v4h4v40h-4v4H4v-4H0v-40h4z"/><path fill="#f6ecd0" d="M8-42h28v4h4v28h-4v4H8v-4H4v-28h4z"/><path fill="#2b3350" d="M21-34h3v12h9v3H21z"/><path fill="#c9584a" d="M21-41h3v3h-3zM21-10h3v3h-3zM5-26h3v3H5zM36-26h3v3h-3z"/>',
  crab: '<path fill="#c9503d" d="M10-20h24v4h4v10h-4v4H10v-4H6v-10h4zM0-26h8v8H4v4H0zM36-26h8v12h-4v-4h-4zM12-28h4v8h-4zM28-28h4v8h-4z"/><path fill="#fff6e0" d="M12-30h4v4h-4zM28-30h4v4h-4z"/><path fill="#e98a6f" d="M12-18h20v3H12z"/>',
};

export function shelves() {
  const paths = {};
  const put = (c, x, y, w, h) => { paths[c] = (paths[c] || '') + `M${x} ${y}h${w}v${h}h${-w}z`; };
  let seed = 8, extras = '';
  const roll = n => (seed = seed * 16807 % 2147483647) % n;
  for (let row = 0; row < H / step; row++) for (let col = 0; col < W / bay; col++) {
    const floor = (row + 1) * step - 8, left = col * bay + 9, find = finds[`${row}/${col}`], gap = left + 50 + roll(150);
    let x = left + 4 + roll(5);
    while (x < left + bay - 26) {
      if (find && x >= gap && !extras.includes(`(${col} ${row})`)) {
        extras += `<g data-at="(${col} ${row})" transform="translate(${x + 5} ${floor})">${things[find]}</g>`;
        x += 56;
        continue;
      }
      const [body, light] = spines[roll(spines.length)], w = 9 + roll(8), h = 40 + roll(23);
      if (roll(23) === 0) { x += 10 + roll(12); continue; }
      put(body, x, floor - h, w, h);
      put(light, x, floor - h, w, 2);
      put(light, x + 2, floor - h + 8, w - 4, 2 + roll(3));
      if (w > 12) put(light, x + 2, floor - 12, w - 4, 3);
      x += w + 1;
    }
  }
  for (let y = step - 8; y < H; y += step) { put('#4a3546', 0, y, W, 8); put('#6b4f5c', 0, y, W, 2); }
  for (let x = 0; x < W; x += bay) put('#3d2c3d', x, 0, 9, H);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><radialGradient id="lamp"><stop stop-color="#ffcf6b" stop-opacity=".6"/><stop offset="1" stop-color="#ffb545" stop-opacity="0"/></radialGradient></defs>
    <path fill="#15243d" d="M0 0h${W}v${H}H0z"/>${Object.entries(paths).map(([c, d]) => `<path fill="${c}" d="${d}"/>`).join('')}${extras.replace(/ data-at="[^"]*"/g, '')}</svg>`;
}

let wall;
export function furnish(root) {
  wall ??= `url("data:image/svg+xml,${encodeURIComponent(shelves())}")`;
  root.style.setProperty('--shelves', wall);
}
