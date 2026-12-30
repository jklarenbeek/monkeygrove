// Large letters on a small screen. A page keeps the letters the child chose as long as it `fits`,
// and otherwise gets the largest ones that do. Every page fits at 130 % (the layout checks
// measure it), so the search ends there. `lay` places what depends on the letters.
const SURE = 1.3, STEP = .1;

export function roomy(root, fits, lay = () => {}) {
  root.style.removeProperty('--text-scale');
  lay();
  let scale = parseFloat(document.documentElement.style.getPropertyValue('--text-scale')) || 1;
  while (scale > SURE && !fits(root)) {
    root.style.setProperty('--text-scale', scale = Math.max(SURE, Math.round((scale - STEP) * 100) / 100));
    lay();
  }
}
