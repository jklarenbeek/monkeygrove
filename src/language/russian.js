import { RU } from './curricula.js';
import { gradedPack } from './graded.js';
import { goals, align } from './ru/standards.js';
import { words } from './ru/interface.js';
import { mechanics } from './ru/mechanics.js';
import { sentences } from './ru/sentences.js';
import { texts } from './ru/texts.js';
import { harbour } from './ru/sources.js';
import { forest } from './ru/forest.js';
import { sea } from './ru/sea.js';
import { tower } from './ru/tower.js';

export const pack = gradedPack(RU, {
  words, goals, align, mechanics, sentences, texts, harbour, stories: [forest, sea, tower],
});
