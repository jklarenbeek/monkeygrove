// A full page such as the map or the settings lies over the island. Only a tenth of what
// is below shines through, and blurred at that. Drawing it sixty times a second cost as
// much as playing. So the picture rests: one a second is plenty.
const OPENING = 600;  // ms: the page fades in over a living island
const RESTING = 1000; // ms between two pictures below a page
const DENSE = .85;

// Is there anything to see through this background? Every layer of a page counts.
export function dense({ backgroundColor = '', backgroundImage = '' }) {
  const alphas = text => [...text.matchAll(/rgba?\(([^)]*)\)/g)].map(([, v]) => {
    const parts = v.split(/[\s,/]+/).filter(Boolean);
    return parts.length > 3 ? parseFloat(parts[3]) * (parts[3].endsWith('%') ? .01 : 1) : 1;
  });
  if (alphas(backgroundColor)[0] >= DENSE) return true;
  // One closed layer is enough, whatever lies on top of it. Only a plain slope counts:
  // a circle or a pattern may have holes.
  return backgroundImage.split(/,\s*(?=(?:repeating-)?(?:linear|radial|conic)-gradient\(|url\()/).some(layer => {
    const all = layer.startsWith('linear-gradient(') && !/\btransparent\b/.test(layer) ? alphas(layer) : [];
    return all.length > 0 && all.every(a => a >= DENSE);
  });
}

export class Cover {
  constructor(host, view = window) {
    this.host = host;
    this.view = view;
    this.drawn = -Infinity;
    this.resting = false;
    view.addEventListener('resize', () => { this.since = null; }); // a canvas of a new size is empty
  }

  // May this picture be skipped?
  hides(now) {
    this.resting = this._covered(now);
    if (this.resting && now - this.drawn < RESTING) return true;
    this.drawn = now;
    return false;
  }

  _covered(now) {
    const page = this.host.lastElementChild;
    if (!page?.classList.contains('screen')) { this.page = this.since = null; return false; }
    if (page !== this.page || page.className !== this.look || this.since == null) {
      this.page = page;
      this.look = page.className;
      this.since = now;
      this.closed = null;
    }
    if (now - this.since < OPENING) return false;
    this.closed ??= dense(this.view.getComputedStyle(page)) && page.clientWidth >= this.view.innerWidth - 1 && page.clientHeight >= this.view.innerHeight - 1;
    return this.closed;
  }
}
