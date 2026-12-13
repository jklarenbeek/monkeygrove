import { AVATAR_CREATURES, FURS, HATS, TRAILS } from '../models.js';
import { looks } from '../atlas/grove.js';

// IDs are part of saved outfits. Labels, sort order and prices can change.
const pieces = rows => rows.map(([id, nl, en, price = 0]) => ({ id, label: [nl, en], price, bag: 'costumes' }));
const dyes = looks.map(({ name, price, color }, i) => ({
  id: ['sun', 'sea', 'berry', 'lilac'][i], label: name, price, color, bit: 1 << i, bag: 'dyes',
}));
const shop = (items, bag) => items.map(({ id, nameKey, price }) => ({ id, nameKey, price, bag }));

export const rack = {
  creature: AVATAR_CREATURES.map(({ id, nameKey }) => ({ id, nameKey, price: 0 })),
  fur: shop(FURS, 'furs'),
  hat: [...pieces([
    ['duck', 'Badeend', 'Ducky'], ['bloom', 'Madelief', 'Daisy'], ['hawk', 'Hanenkam', 'Mohawk'],
    ['sprout', 'Spruit', 'Sprout'], ['stack', 'Pannenkoek', 'Pancakes', 4],
    ['saturn', 'Saturnus', 'Saturn', 6], ['froggy', 'Kikker', 'Froggy', 9], ['disco', 'Disco', 'Disco', 12],
  ]), ...shop(HATS, 'hats')],
  face: pieces([
    ['shades', 'Stoer', 'Cool'], ['blush', 'Hartjes', 'Hearts'], ['moustache', 'Snor', 'Whiskers'],
    ['specs', 'Professor', 'Professor', 3], ['clown', 'Clown', 'Clown', 4],
    ['mask', 'Superheld', 'Hero', 6], ['goggles', 'Duikbril', 'Goggles', 8], ['visor', 'Laser', 'Neon', 10],
  ]),
  coat: pieces([
    ['bee', 'Bijtje', 'Bumblebee'], ['petals', 'Bloesem', 'Petals'], ['rock', 'Rocker', 'Rocker'],
    ['overalls', 'Tuinbroek', 'Overalls'], ['mariner', 'Matroos', 'Sailor', 4],
    ['star', 'Sterrenpak', 'Stardust', 6], ['hero', 'Held', 'Hero', 7], ['melon', 'Meloen', 'Melon', 9],
  ]),
  back: pieces([
    ['butterfly', 'Vlinder', 'Butterfly'], ['cape', 'Cape', 'Cape'], ['pack', 'Rugzak', 'Backpack'],
    ['windup', 'Opwindveer', 'Wind-up', 3], ['bat', 'Vleermuis', 'Bat', 5],
    ['rocket', 'Raket', 'Rocket', 8], ['splash', 'Vinnen', 'Fins', 9], ['rainbow', 'Regenboog', 'Rainbow', 12],
  ]),
  scarf: dyes, paint: dyes, trail: shop(TRAILS, 'trails'),
};

const parts = (name, creature, hat, face, coat, back) => ({
  name, look: { creature, fur: 'classic', hat, face, coat, back, scarf: null, paint: null, trail: null },
});
export const outfits = [
  parts(['Kwakkie', 'Quackers'], 'monkey', 'duck', 'moustache', 'bee', 'pack'),
  parts(['Bloemfee', 'Daisy fairy'], 'bunny', 'bloom', 'blush', 'petals', 'butterfly'),
  parts(['Rockster', 'Rock star'], 'dragon', 'hawk', 'shades', 'rock', 'cape'),
  parts(['Tuinhulp', 'Sprout'], 'redpanda', 'sprout', null, 'overalls', 'pack'),
  parts(['Chef Flip', 'Chef Flip'], 'piglet', 'stack', 'moustache', 'mariner', null),
  parts(['Maanreis', 'Moonbeam'], 'owl', 'saturn', 'visor', 'star', 'rocket'),
  parts(['Waterpret', 'Splash'], 'turtle', 'froggy', 'goggles', 'melon', 'splash'),
  parts(['Supereend', 'Superduck'], 'duckling', 'hawk', 'mask', 'hero', 'cape'),
  parts(['Feestbeest', 'Party cat'], 'kitten', 'disco', 'clown', 'star', 'rainbow'),
  parts(['Nachtuil', 'Night owl'], 'mimi', 'bloom', 'specs', 'rock', 'bat'),
];
export const slots = Object.keys(rack);
export const base = { creature: 'monkey', fur: 'classic', hat: null, face: null, coat: null, back: null,
  scarf: null, paint: null, trail: null };

export const item = (slot, id) => rack[slot]?.find(it => it.id === id);
export function fits(creature, slot, it) {
  if (it?.bag === 'hats') return creature === 'monkey';
  return slot !== 'fur' || it.id === 'classic' || creature === 'monkey' || creature === 'mimi';
}

export function change(look, slot, id) {
  const next = { ...look, [slot]: id };
  if (slot === 'creature') {
    for (const k of ['hat', 'fur']) {
      if (!fits(id, k, item(k, look[k]))) next[k] = base[k];
    }
  }
  return next;
}
