// Does a village page fit on the screen? A question, Mimi's help and the answers may together be
// taller than a phone, and then the answers would fall off it (screens/roomy.js).
const PICTURE = 56;
const ON_VIEW = '.v-destination > span, .v-bars, .v-sky > div, .v-tag, .v-ring, .v-beacon, .v-chart, .v-clock';

export function allInView(root) {
  if (root.scrollHeight > root.clientHeight || root.scrollWidth > root.clientWidth + 1) return false;
  const edge = root.getBoundingClientRect().bottom;
  const view = root.querySelector('.v-world').getBoundingClientRect();
  if (view.height < PICTURE) return false;
  for (const { left, right, top, bottom } of [...root.querySelectorAll(ON_VIEW)].map(el => el.getBoundingClientRect())) {
    if (top < view.top - 1 || bottom > view.bottom + 1 || left < 0 || right > innerWidth) return false;
  }
  for (const b of root.querySelectorAll('button')) {
    const { left, right, bottom } = b.getBoundingClientRect();
    if (b.scrollWidth > b.clientWidth + 1 || bottom > edge || left < 0 || right > innerWidth) return false;
  }
  return !crowded([...root.querySelectorAll('footer button')].map(b => b.getBoundingClientRect()));
}

/** Do two buttons lie on top of each other? */
function crowded(boxes) {
  return boxes.some((a, i) => boxes.slice(i + 1).some(b =>
    a.right > b.left + 1 && a.left < b.right - 1 && a.bottom > b.top + 1 && a.top < b.bottom - 1));
}
