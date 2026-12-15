import { compileMessageTemplate } from '@jarenjs/core/message';
import * as tables from './tables.js';
import { baseLanguage, documentLanguage } from '../locales.js';

// Only apply spelling differences to authored UI text, before filling slots.
// School work in the three English language courses has its own vocabulary.
const uk = { gray: 'grey', color: 'colour', colors: 'colours', math: 'maths' };
const us = { organiser: 'organizer', spilt: 'spilled', postbox: 'mailbox', plait: 'braid', moustache: 'mustache',
  harbour: 'harbor', mum: 'mom', millimetres: 'millimeters', colour: 'color', colours: 'colors', coloured: 'colored', neighbour: 'neighbor', neighbours: 'neighbors',
  favourite: 'favorite', favourites: 'favorites', centre: 'center', metres: 'meters', metre: 'meter',
  litres: 'liters', litre: 'liter', centimetres: 'centimeters', millilitres: 'milliliters',
  kilometres: 'kilometers', practise: 'practice', practising: 'practicing', practised: 'practiced',
  maths: 'math', cosy: 'cozy', organised: 'organized', grey: 'gray', travelling: 'traveling', travelled: 'traveled' };
export const regional = (text, lang) => !lang?.startsWith('en-') ? text : text.replace(/\b[a-z]+\b/gi, word => {
  const match = (lang === 'en-US' ? us : uk)[word.toLowerCase()];
  if (!match || typeof match !== 'string') return word;
  return word[0] === word[0].toLowerCase() ? match : match[0].toUpperCase() + match.slice(1);
});

// Only select forms in authored templates. Player names and answers are
// interpolated afterwards. Russian distinguishes one, few and many and
// uses the second form for fractions. The other tables use singular/plural.
const rules = new Map();
export function countForms(lang, template, values) {
  if (!values || !template.includes('[')) return template;
  if (!rules.has(lang)) rules.set(lang, new Intl.PluralRules(documentLanguage(lang)));
  return template.replace(/\{(\w+)\} \[([^/\]]+)\/([^/\]]+)(?:\/([^\]]+))?\]/g, (_, key, one, few, many) => {
    const n = String(values[key]).replace(',', '.').replace('½', '.5');
    const form = rules.get(lang).select(Number(n));
    return '{' + key + '} ' + (form === 'one' ? one : form === 'many' && many ? many : few);
  });
}

// The one place where values enter a message. Keep compiled templates only: a
// filled message can contain a child's name.
const compiled = new Map();
export function fill(template, values) {
  let write = compiled.get(template);
  if (!write) compiled.set(template, write = compileMessageTemplate(template));
  return write(values);
}

export function message(lang, key, values) {
  const table = tables[baseLanguage(lang)] || tables.en;
  return countForms(lang, regional(table[key] ?? key, lang), values);
}

// Activity pairs use the English source as a stable message identifier.
// Named slots are filled later. Numbered slots belong to procedural tasks.
export function phrase(lang, dutch, english, ...slots) {
  if (lang === 'nl') return dutch;
  if (Array.isArray(english)) return english.map((word, i) => phrase(lang, dutch[i], word));
  if (typeof english !== 'string') return english;
  if (english === '.' && dutch === ',' && !lang?.startsWith('en')) return ',';
  let text = english;
  if (Object.hasOwn(tables, lang) && lang !== 'en') {
    text = tables[lang].activities[english];
    if (text == null) {
      if (!/[a-zA-Z]/.test(english)) return english;
      throw new Error('Untranslated activity ' + lang + ' · ' + english);
    }
  }
  text = regional(text, lang);
  return slots.length ? fill(countForms(lang, text, slots), slots) : text;
}
