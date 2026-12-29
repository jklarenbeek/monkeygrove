import { createDomRenderer } from '@jarenjs/view';
import { glued, own } from './screens/core.js';
import { t } from './i18n.js';

// A sum in the text of a screen stays on one line.
const tidy = node => typeof node === 'string' ? glued(node) : Array.isArray(node) ? node.map(tidy) : node;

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
  const paint = createDomRenderer(box, {
    onEvent(binding, event) {
      // A late second activation must not resubmit a job after its receipt opened.
      if (!root.isConnected || !root.contains(event.currentTarget)) return;
      const { action = binding, with: value } = binding;
      actions[action](value, event);
      draw();
      // Larger text can push the control out from under the player's thumb.
      if (root.isConnected) event.currentTarget.scrollIntoView?.({ block: 'nearest' });
    },
  });
  own(music, () => paint.destroy());
  paint(['div', props, ...view().map(tidy)]);
  const root = box.firstElementChild;
  root.focus({ preventScroll: true });
  const draw = () => {
    if (root.isConnected) paint(['div', props, ...view().map(tidy)]);
    return root;
  };
  return draw;
}

// Our messages contain no other markup than <b>. Only use this for text without
// a name or an answer in it. Plain strings never become elements.
export const rich = text => [null, ...text.split(/<\/?b>/).map((part, i) => i % 2 ? ['b', {}, part] : part)];

// The longest word decides how large the letters of a title or a key can be.
const long = text => '--long:' + Math.max(...text.split(' ').map(word => word.replace('’', '').length));

export const heading = (text, tag = 'h2') => [tag, { style: long(text) }, text];

// `kind` is the colour of the button, with any extra classes. `more` adds attributes.
export const button = (id, kind, action, label, more) =>
  ['button', { class: 'btn ' + kind, id, ...more, on: { click: action } }, label];

export const closeButton = (label = '✖️') =>
  ['button', { class: 'round-btn screen-close', id: 'scr-back', 'aria-label': t('nav.back'), on: { click: 'close' } }, label];

// The number pad under a question. Every key does the action `key`: a digit, 'del' or 'ok'.
export const numpad = (id, typed, disabled = false) => {
  const key = (value, label = value, extra = '', name = label) => ['button', {
    class: 'btn soft numpad-key ' + extra, 'data-np': value, 'aria-label': name, disabled, on: { click: { action: 'key', with: value } },
  }, label];
  return [
    ['div', { class: 'numpad-display', id, 'aria-live': 'polite' }, typed || '\u00a0'],
    ['div', { class: 'checkup-numpad' }, [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => key(n)), key('del', '⌫'), key(0), key('ok', heading(t('ui.ok'), 'span'), 'green', t('ui.ok'))],
  ];
};

// What is typed after a digit or 'del'. No more than `most` digits fit.
export const press = (typed, key, most) => key === 'del' ? typed.slice(0, -1) : typed.length < most ? typed + key : typed;
