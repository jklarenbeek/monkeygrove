import { FR } from './curricula.js';
import { gradedPack } from './graded.js';
import { goals, align } from './fr/standards.js';
import { words } from './fr/interface.js';
import { mechanics } from './fr/mechanics.js';
import { sentences } from './fr/sentences.js';
import { texts } from './fr/texts.js';
import { harbour } from './fr/sources.js';
import { forest } from './fr/forest.js';
import { sea } from './fr/sea.js';
import { tower } from './fr/tower.js';

export const pack = gradedPack(FR, {
  words, goals, align, mechanics, sentences, texts, harbour, stories: [forest, sea, tower],
});
