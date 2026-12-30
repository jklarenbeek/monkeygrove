// Large letters on a small screen. A question, Mimi's help and the answers may together be
// taller than a phone, and then the answers fall off it. The page keeps the letters the child
// chose as long as everything fits, and otherwise gets the largest ones that do. Every page
// fits at `SURE` (scripts/village-layout.mjs measures it), so the search ends there.
const SURE = 1.3, STEP = .1, PICTURE = 56;
const ON_VIEW = '.v-bars, .v-sky > div, .v-tag, .v-ring, .v-beacon, .v-chart, .v-clock';

function fits(root) {
  if (root.scrollHeight > root.clientHeight || root.scrollWidth > root.clientWidth + 1) return false;
  const edge = root.getBoundingClientRect().bottom;
  const view = root.querySelector('.v-world').getBoundingClientRect();
  if (view.height < PICTURE) return false;
  for (const { left, right, top, bottom } of [...root.querySelectorAll(ON_VIEW)].map(el => el.getBoundingClientRect())) {
    if (top < view.top - 1 || bottom > view.bottom + 1 || left < 0 || right > innerWidth) return false;
  }
  return [...root.querySelectorAll('button')].every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().bottom <= edge);
}

/** `lay` places the picture between the question and the answers. */
export function roomy(root, lay) {
  root.style.removeProperty('--text-scale');
  lay();
  let scale = parseFloat(document.documentElement.style.getPropertyValue('--text-scale')) || 1;
  while (scale > SURE && !fits(root)) {
    root.style.setProperty('--text-scale', scale = Math.max(SURE, Math.round((scale - STEP) * 100) / 100));
    lay();
  }
}
