import { test } from 'vitest';
import assert from 'node:assert/strict';
import { seedName } from '../src/atlas/estate.js';
import { fitting } from '../src/atlas/paper.js';
import { whole } from '../src/screens/core.js';
import { prizeText } from '../src/atlas/seedprize.js';

const long = html => +html.match(/--long:(\d+)/)[1];

test('the longest word decides the letters, and a seed may break at a hyphen', () => {
  assert.equal(long(fitting('1.º ano')), 3);
  assert.equal(long(fitting('Pré-escolar')), 11);
  assert.equal(long(seedName('Sonnenblume')), 11);
  assert.equal(long(seedName('Sternblume ×\u00a03')), 10);
  assert.equal(long(seedName('Hortelã-pimenta')), 7);
  assert.equal(long(seedName('Подсол\u00adнечник')), 6);
});

test('the drop of water stays on the line of the seed', () => {
  assert.match(prizeText({ bananas: 2, seed: 1, water: 1 }), /^🍌 \+2 · 🌱\u00a0.+\u00a0·\u00a0💧\u00a0\+1$/u);
  assert.equal(prizeText({ bananas: 2, water: 1 }), '🍌 +2 · 💧\u00a0+1');
  assert.equal(prizeText({ bananas: 2 }), '🍌 +2');
});

test('a sum stays on one line, and only words outside the tags change', () => {
  const s = '\u00a0';
  assert.equal(whole('<b>12 + 6 − 4 = 14</b>'), `<b>12${s}+${s}6${s}−${s}4${s}=${s}14</b>`);
  assert.equal(whole('<b>Price 18 − Deposit 6 = Borrow 12</b>'), `<b>Price 18 −${s}Deposit 6 =${s}Borrow 12</b>`);
  assert.equal(whole('<div>Pay +10 · 🍲 Food −4 · 🪙 12</div>'), `<div>Pay${s}+10 · 🍲${s}Food${s}−4 · 🪙${s}12</div>`);
  assert.equal(whole('<small>6 × 🍌2 = 🍌12</small>'), `<small>6${s}×${s}🍌2${s}=${s}🍌12</small>`);
  assert.equal(whole('<p>1/2 + 1/4 + 1/8 + 1/16 = 15/16</p>'), `<p>1/2 +${s}1/4 +${s}1/8 +${s}1/16 =${s}15/16</p>`);
  const tag = '<i style="width:calc(1px + 2px)" title="1 + 2">';
  assert.equal(whole(tag + '4 × ?</i>'), `${tag}4${s}×${s}?</i>`);
});
