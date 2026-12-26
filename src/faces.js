// Whoever speaks shows the head he has on the island, not an emoji. The drawings come after
// the first words, outside the first download. Until then, and for things, the emoji stays.
let figures;

export function showFace(el, emoji) {
  el.textContent = emoji;
  const draw = () => {
    const art = el.textContent === emoji && figures.head(emoji);
    if (art) el.innerHTML = art;
  };
  if (figures) return draw();
  import('./screens/figures.js').then(module => { figures = module; draw(); }).catch(() => {});
}
