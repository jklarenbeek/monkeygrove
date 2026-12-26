// Render any voxel model as a static isometric SVG — pure data in, an <svg> string
// out. No three.js, no canvas, no mount step, so a DOM card (a ceremony, the dev
// gallery) can show the REAL creature model, not an emoji stand-in. Faces are culled
// against neighbours (like voxel.js) and painted back-to-front with top/right/front
// shading. Extracted from devtools so the line-draw ceremony (SUPER_PROMPT Phase 6:
// "a friend comes home") can reuse it in production.
const ISO = { tw: 14, th: 7, vh: 11 }; // tile width, depth-height, voxel up-height

export function shadeHex(hex, f) {
  const n = parseInt(String(hex).slice(1), 16);
  if (!Number.isFinite(n)) return hex;
  const c = (s) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `#${((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1)}`;
}

export function voxelSvg(model, opts = {}) {
  const o = { ...ISO, ...opts };
  const pal = model?.palette || {};
  const vox = [];
  (model?.layers || []).forEach((layer, y) => {
    layer.forEach((row, z) => {
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ' || !pal[ch]) continue;
        vox.push({ x, y, z, hex: pal[ch] });
      }
    });
  });
  if (!vox.length) return '';
  const occ = new Set(vox.map((v) => `${v.x},${v.y},${v.z}`));
  const has = (x, y, z) => occ.has(`${x},${y},${z}`);
  // Back to front: slice by slice, and in a slice from the ground up.
  vox.sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x);

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const pt = (x, y, z) => {
    // A shallower turn keeps a small character's face readable on a grid.
    const turn = o.turn ?? 1;
    const sx = (x - z * turn) * (o.tw / 2);
    const sy = (x * turn + z) * (o.th / 2) - y * o.vh;
    if (sx < minX) minX = sx; if (sx > maxX) maxX = sx;
    if (sy < minY) minY = sy; if (sy > maxY) maxY = sy;
    return `${sx.toFixed(1)},${sy.toFixed(1)}`;
  };
  // Faces that cannot cover each other and share a colour are one shape, and neighbours in a
  // row one face: a figure then needs less than half the shapes and shows no seams.
  const shapes = [];
  let sides = new Map(), fronts = new Map();
  const face = (into, hex, ...corners) => into.set(hex, (into.get(hex) || '') + `M${corners.join('L')}Z`);
  const paint = faces => { for (const [hex, d] of faces) shapes.push(`<path fill="${hex}" d="${d}"/>`); faces.clear(); };
  const at = new Map(vox.map(v => [`${v.x},${v.y},${v.z}`, v.hex]));
  const run = (v, open) => { // how many faces this one starts; 0 when hidden or already part of a run
    const same = x => at.get(`${x},${v.y},${v.z}`) === v.hex && open(x);
    if (!open(v.x) || same(v.x - 1)) return 0;
    let n = 1;
    while (same(v.x + n)) n++;
    return n;
  };
  vox.forEach((v, i) => {
    const { x, y, z, hex } = v, next = vox[i + 1];
    const top = run(v, i => !has(i, y + 1, z)), front = run(v, i => !has(i, y, z + 1));
    if (top) face(sides, hex, pt(x, y + 1, z), pt(x + top, y + 1, z), pt(x + top, y + 1, z + 1), pt(x, y + 1, z + 1)); // brightest
    if (!has(x + 1, y, z)) face(sides, shadeHex(hex, 0.8), pt(x + 1, y, z), pt(x + 1, y, z + 1), pt(x + 1, y + 1, z + 1), pt(x + 1, y + 1, z));
    if (front) face(fronts, shadeHex(hex, o.front ?? 0.62), pt(x, y, z + 1), pt(x + front, y, z + 1), pt(x + front, y + 1, z + 1), pt(x, y + 1, z + 1)); // darkest
    if (next?.y !== y || next.z !== z) paint(sides);
    if (next?.z !== z) paint(fronts);
  });
  const pad = 2;
  const w = (maxX - minX) + pad * 2;
  const h = (maxY - minY) + pad * 2;
  return `<svg class="mg-dev-voxel" viewBox="${(minX - pad).toFixed(1)} ${(minY - pad).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet">${shapes.join('')}</svg>`;
}
