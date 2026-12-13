import { goals, align } from './de/standards.js';
import { words } from './de/interface.js';
import { mechanics } from './de/mechanics.js';
import { sentences } from './de/sentences.js';
import { texts } from './de/texts.js';
import { harbour } from './de/sources.js';
import { forest } from './de/forest.js';
import { sea } from './de/sea.js';
import { tower } from './de/tower.js';

const bank = mechanics.flatMap((rows, tier) =>
  [...rows, ...sentences[tier], ...texts[tier]].map((q, index) => ({
    ...align(q, 3 + tier), id: tier * 100 + index, difficulty: 495 + tier * 105 + (index % 3 - 1) * 22,
  })));

const tales = [forest, sea, tower].map(tale => ({
  ...tale, pages: tale.pages.map(page => ({ ...page, tasks: page.tasks.map((q, tier) => align(q, 3 + tier)) })),
}));

export const pack = { id: 'DE_BY', words, goals, bank, harbour, tales };
