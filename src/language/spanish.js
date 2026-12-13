import { ES } from './curricula.js';
import { gradedPack } from './graded.js';
import { goals, align } from './es/standards.js';
import { words } from './es/interface.js';
import { mechanics } from './es/mechanics.js';
import { sentences } from './es/sentences.js';
import { texts } from './es/texts.js';
import { harbour } from './es/sources.js';
import { forest } from './es/forest.js';
import { sea } from './es/sea.js';
import { tower } from './es/tower.js';

export const pack = gradedPack(ES, {
  words, goals, align, mechanics, sentences, texts, harbour, stories: [forest, sea, tower],
});
