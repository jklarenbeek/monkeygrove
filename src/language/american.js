import { common } from './en/interface.js';
import { align, goals } from './us/standards.js';
import { mechanics } from './us/mechanics.js';
import { sentences } from './us/sentences.js';
import { texts } from './us/texts.js';
import { harbour } from './us/sources.js';
import { forest } from './us/forest.js';
import { sea } from './us/sea.js';
import { tower } from './us/tower.js';

const bank = mechanics.flatMap((rows, tier) =>
  [...rows, ...sentences[tier], ...texts[tier]].map((q, index) => ({
    ...align(q, 4 + tier), id: tier * 100 + index, difficulty: 495 + tier * 105 + (index % 3 - 1) * 22,
  })));

const tales = [forest, sea, tower].map(tale => ({
  ...tale, pages: tale.pages.map(page => ({ ...page, tasks: page.tasks.map((q, tier) => align(q, 4 + tier)) })),
}));

const words = {
  ...common, year: 'Grade', write: 'Your turn to write', source: 'Investigate two reports',
  cases: ['The stowaway seal', 'The lighthouse puzzle'],
  replace: 'Starting a new puzzle replaces your open practice question.',
  rooms: [
    'The hand points to a feather. Inside the door, letters fall like snow. Pip opens one addressed to Hand Wash Only. It is a thank-you note from his coat.',
    'The hand points to a wave. You step onto a moonlit beach. Hum lifts a shell to his ear. “Did you save my seat?” says a voice. He moves over. A very small herring sits beside him.',
    'The hand points to a star. Tomorrow is setting the table for breakfast. Your shadow saves a seat for you and a second one for the friend who promised to come back.',
  ],
  coda: [
    'A tiny crab knocks on the inside of your pocket. She has brought a door the size of a postage stamp. Three gears turn in its lock. Your friends know exactly what to do.',
    'Below the roots, beneath the sea, inside the clock, the same kitchen light was burning. The crab packed her house in her suitcase. Now all three front doors lead to her friends. “One problem,” says Pip. “Who gets to ring the bell?”',
    'Your tune slips through the mail slot. The Crab King pulls up an eighth chair. A little card reads “Pip.” The mole takes the card home, just in case.',
    'An empty chair faces the piano. Try bringing a tune of your own from The seventh voice. Who might come to listen?',
  ],
  yearNote: 'US English · Massachusetts · Choose a grade for new books and practice. Open books keep their grade and page.',
  practice: 'Mix the skills or pick one to practice. Your numbers show how many puzzles you solved on your own.',
  review: 'Read it aloud. Check the details, capital letters, verbs, and punctuation. Would a friend understand?',
};

export const pack = { id: 'EN_US_MA', words, goals, bank, harbour, tales };
