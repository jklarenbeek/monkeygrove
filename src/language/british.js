import { GB } from './curricula.js';
import { gradedPack } from './graded.js';
import { words as shared } from './en/words.js';
import { goals, align, mechanics, sentences, texts } from './gb/years.js';
import { harbour } from './gb/sources.js';
import { stories } from './gb/books.js';

const words = {
  ...shared, yearNote: 'England · Key Stage 2 · Set your year for new books and practice. Open books keep their year.',
  cases: ['The vanishing bus', 'Who counted the bats?'], source: 'Compare two accounts',
  write: 'Write to the island paper',
};

export const pack = gradedPack(GB, { words, goals, align, mechanics, sentences, texts, harbour, stories });
