// The place a page belongs to, as a still picture behind its card. It is drawn once for a
// tall screen and once for a wide one, by the light of the hour, and lies in a layer of its own: a tap on the card
// never draws it again.
import './backdrop.css';
import { islandTime } from '../seasons.js';
import { renderSettings } from '../state.js';

export function backdrop(draw) {
  const views = {};
  return () => {
    const wide = innerWidth > innerHeight, settings = renderSettings();
    // High contrast keeps the clear picture of the day.
    const phase = settings.highContrast ? 'day' : islandTime(new Date(), settings).phase;
    return ['div', { class: 'page-view', 'aria-hidden': 'true', innerHTML: views[wide + phase] ??= draw(wide, phase) }];
  };
}
