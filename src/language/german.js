import { BY } from './curricula.js';
import { gradedPack } from './graded.js';
import { goals, align } from './de/standards.js';
import { words } from './de/interface.js';
import { mechanics } from './de/mechanics.js';
import { sentences } from './de/sentences.js';
import { texts } from './de/texts.js';
import { harbour } from './de/sources.js';
import { forest } from './de/forest.js';
import { sea } from './de/sea.js';
import { tower } from './de/tower.js';

export const pack = gradedPack(BY, {
  words, goals, align, mechanics, sentences, texts, harbour, stories: [forest, sea, tower],
});
