// The place a page belongs to, as a still picture behind its card. It is drawn once for a
// tall screen and once for a wide one, and lies in a layer of its own: a tap on the card
// never draws it again.
import './backdrop.css';

export function backdrop(draw) {
  const views = {};
  return () => {
    const wide = innerWidth > innerHeight;
    return ['div', { class: 'page-view', 'aria-hidden': 'true', innerHTML: views[wide] ??= draw(wide) }];
  };
}
