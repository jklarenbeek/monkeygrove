import { createDomRenderer } from '@jarenjs/view';
import { own } from './screens/core.js';
import { t } from './i18n.js';

// A screen drawn from data. `view` returns the content as nodes of
// [tag, attributes, ...children]. An element names an action in `on`, or
// { action, with } to pass a value. Every action draws the screen again on the
// same elements, so the player keeps the focus and the scroll position.
//
// Returns `draw` for changes that arrive later. Once another screen has opened it
// does nothing. It always returns the root element of this screen.
export function open(view, actions, { className = '', music = null } = {}) {
  const box = document.getElementById('screens');
  const props = { class: className ? 'screen ' + className : 'screen', tabindex: -1 };
  let live = true;
  const paint = createDomRenderer(box, {
    onEvent(binding, event) {
      const { action = binding, with: value } = binding;
      actions[action](value, event);
      draw();
      // Larger text can push the control out from under the player's thumb.
      if (live) event.currentTarget.scrollIntoView?.({ block: 'nearest' });
    },
  });
  own(music, () => { live = false; paint.destroy(); });
  paint(['div', props, ...view()]);
  const root = box.firstElementChild;
  root.focus({ preventScroll: true });
  const draw = () => {
    if (live) paint(['div', props, ...view()]);
    return root;
  };
  return draw;
}

// Our messages contain no other markup than <b>. Only use this for text without
// a name or an answer in it. Plain strings never become elements.
export const rich = text => [null, ...text.split(/<\/?b>/).map((part, i) => i % 2 ? ['b', {}, part] : part)];

export const heading = text => ['h2', {}, text];

// `kind` is the colour of the button, with any extra classes. `more` adds attributes.
export const button = (id, kind, action, label, more) =>
  ['button', { class: 'btn ' + kind, id, ...more, on: { click: action } }, label];

export const closeButton = () =>
  ['button', { class: 'round-btn screen-close', id: 'scr-back', 'aria-label': t('nav.back'), on: { click: 'close' } }, '✖️'];
