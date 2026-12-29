// The help card under "For parents": six short answers, what happened last on this
// device, and one button for each help desk that an addition brought. The game
// itself brings none, so by itself it has no such button and sends nothing.
import { t } from '../i18n.js';
import { settings } from '../state.js';
import { baseLanguage } from '../locales.js';
import { helpTexts, subjects } from '../help/texts.js';
import { allowSteps, lastSteps, stepsMessage, stepsOn } from '../steps.js';
import { helpDesks } from '../openings.js';
import { button } from '../ui.js';

// Places the game already has a name for, in every language.
const named = { 'place.villages': 'village.map', 'place.workshop': 'start.workshop', 'place.ferry': 'start.ferry', 'place.business': 'business.title' };

export function helpText(key, values = {}, lang = settings().lang) {
  const table = helpTexts[baseLanguage(lang)] ?? helpTexts.en;
  return (table[key] ?? helpTexts.en[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
}

const placeOf = name => name.startsWith('world.') ? t(name) : named[name] ? t(named[name]) : helpText(name);

/** The latest steps in plain words, newest first. */
export function stepLines(steps = lastSteps()) {
  return steps.map(([name, result, seconds]) => {
    const line = `${placeOf(name)}: ${helpText(result)}`;
    return seconds >= 60 ? `${line} · ${helpText('later', { n: Math.round(seconds / 60) })}` : line;
  }).reverse();
}

/** `state.along` is the parent's choice to hand the steps to a help desk. It starts as no. */
export function helpCard(state) {
  const lines = stepLines(), desks = helpDesks(), on = stepsOn();
  return ['section', { class: 'card', 'data-help': true },
    ['h3', {}, `🛟 ${helpText('title')}`],
    subjects.map(id => ['details', { class: 'help-subject' },
      ['summary', { style: 'padding:9px 0;cursor:pointer;font-weight:700' }, helpText('q.' + id)],
      ['p', { style: 'margin:0 0 10px;line-height:1.5' }, helpText('a.' + id, { details: t('start.details'), settings: t('settings.title') })]]),
    ['h3', { style: 'margin-top:18px' }, helpText('last')],
    ['p', { style: 'font-size:.88em;line-height:1.5' }, helpText('lastHow')],
    button('help-steps', 'soft', 'helpSteps', helpText(on ? 'stop' : 'keep'), { 'aria-pressed': String(on) }),
    on && (lines.length ? ['ol', { class: 'help-steps', reversed: true, style: 'line-height:1.6' }, lines.map(line => ['li', {}, line])] : ['p', {}, helpText('none')]),
    desks.length > 0 && [
      on && lines.length > 0 && ['label', { class: 'help-along' },
        ['input', { type: 'checkbox', checked: !!state.along, on: { change: 'helpAlong' } }], ' ' + helpText('along')],
      ['div', { class: 'menu-row', style: 'justify-content:flex-start' },
        desks.map(desk => button(desk.id, 'soft', { action: 'helpDesk', with: desk.id }, desk.label))]]];
}

/** The actions of the card. `draw` paints the page again after the switch answered. */
export function helpActions(state, draw) {
  return {
    helpSteps() {
      state.along = false;
      allowSteps(!stepsOn()).then(draw);
    },
    helpAlong: (_, event) => { state.along = event.currentTarget.checked; },
    // A desk gets the steps only when the parent saw them here and said so.
    helpDesk: id => helpDesks().find(desk => desk.id === id)?.open({ steps: state.along ? stepsMessage() : null }),
  };
}
