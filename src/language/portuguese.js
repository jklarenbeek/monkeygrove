import { PT } from './curricula.js';
import { gradedPack } from './graded.js';
import { goals, align } from './pt/standards.js';
import { words } from './pt/interface.js';
import { mechanics } from './pt/mechanics.js';
import { sentences } from './pt/sentences.js';
import { texts } from './pt/texts.js';
import { harbour } from './pt/sources.js';
import { forest } from './pt/forest.js';
import { sea } from './pt/sea.js';
import { tower } from './pt/tower.js';

export const pack = gradedPack(PT, {
  words, goals, align, mechanics, sentences, texts, harbour, stories: [forest, sea, tower],
});
