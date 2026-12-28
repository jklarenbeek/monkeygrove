// The town and the coast that a child builds wear the season, on paper and on foot, from this one list.
// Lawns, wild flowers, hedges and the small trees nobody painted turn. Paint stays paint: a red roof is
// red in every season, and a painted tree only gets snow on its branches.
import { islandTime } from '../seasons.js';
import { renderSettings } from '../state.js';

const part = (hex, at) => parseInt(hex.slice(at, at + 2), 16);
export const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t).toString(16).padStart(2, '0')).join('');

const snow = '#f6fbff', leaves = ['#f58a2e', '#f3a73a', '#e2672f'];
const lawns = { spring: ['#b2f287', .4], autumn: ['#e6c65c', .66], winter: ['#edf6fd', .93] };
const blades = {
  spring: ['#5fbf55', '#d8f78f', '#ffb7d0'], summer: ['#64ba4c', '#cced76', '#fdf4c8'],
  autumn: ['#c4832f', '#eacb62', '#ee8a30'], winter: ['#8dbfae', '#ffffff', '#cbe1ef'],
};
// The lawns of four kinds of districts, in checks of four shades.
export const soils = [
  ['#94d961', '#a8e069', '#8fdb75', '#a1db55'],
  ['#ffdc84', '#ffe59d', '#ffedb4', '#ffd793'],
  ['#69d696', '#79dda0', '#6ee0ad', '#89e7a1'],
  ['#a4e7e0', '#bdede0', '#c4f7ed', '#a3e6e2'],
];
export const seasonNow = () => islandTime(new Date(), renderSettings()).season;
export const turf = (colour, season) => lawns[season] ? mix(colour, ...lawns[season]) : colour;
export const tufts = season => blades[season] || blades.summer;

// The colour of the sides and of the top of a block.
//   turf   ground that nobody painted      crown  a small green tree
//   paint  the branches of a painted tree  hedge  a bush or a stem        bloom  a wild flower
export function wear(kind, colour, season, n = 0) {
  if (kind === 'turf') { const c = turf(colour, season); return [c, c]; }
  if (season === 'winter') {
    const side = kind === 'paint' ? colour : mix(colour, kind === 'bloom' ? snow : '#4d8f82', .7);
    return [side, snow];
  }
  const c = season === 'autumn' && kind === 'crown' ? mix(leaves[Math.abs(Math.round(n)) % 3], colour, .12) : colour;
  return [c, c];
}

// Blocks of one batch that change with the season. climate.js calls `wear` on the finished mesh when a
// scene opens and when the season changes; settle.js then notices the new colours by itself.
export function closet() {
  const worn = [];
  return {
    hang: (at, kind, colour, n) => { if (kind) worn.push([at, kind, colour, n]); },
    close(mesh) {
      if (!worn.length) return mesh;
      const { color } = mesh.geometry.attributes, tint = mesh.material.color.clone();
      mesh.wear = season => {
        for (const [at, kind, colour, n] of worn) {
          const [side, cap] = wear(kind, colour, season, n);
          // A box has six sides of four corners. The third looks up.
          for (let i = 0; i < 24; i++) { if (i % 4 === 0) tint.set(i === 8 ? cap : side); color.setXYZ(at + i, tint.r, tint.g, tint.b); }
        }
        color.needsUpdate = true;
      };
      return mesh;
    },
  };
}
