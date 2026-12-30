// Does a village page fit on the screen? A question, Mimi's help and the answers may together be
// taller than a phone, and then the answers would fall off it (screens/roomy.js).
const PICTURE = 56;
const ON_VIEW = '.v-bars, .v-sky > div, .v-tag, .v-ring, .v-beacon, .v-chart, .v-clock';

export function allInView(root) {
  if (root.scrollHeight > root.clientHeight || root.scrollWidth > root.clientWidth + 1) return false;
  const edge = root.getBoundingClientRect().bottom;
  const view = root.querySelector('.v-world').getBoundingClientRect();
  if (view.height < PICTURE) return false;
  for (const { left, right, top, bottom } of [...root.querySelectorAll(ON_VIEW)].map(el => el.getBoundingClientRect())) {
    if (top < view.top - 1 || bottom > view.bottom + 1 || left < 0 || right > innerWidth) return false;
  }
  return [...root.querySelectorAll('button')].every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().bottom <= edge);
}
