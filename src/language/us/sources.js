import { pick } from '../items.js';
import { at, align } from './standards.js';

const papers = [
  [
    ['A · Dot’s log, Saturday', 'At 9:00 a.m. I tied the ferry to Pier 2 in Boston Harbor. At 9:10 I found a wet flipper print on the empty seat. I never saw a passenger.'],
    ['B · The Gull Gazette, Sunday', 'A seal rode the ferry into Boston yesterday! Our reporter heard about a flipper print from Dot. We have no photos of the trip.'],
  ], [
    ['A · Keeper’s record', 'At 8:00 p.m. my counter recorded six flashes in one minute. It counts every flash, including the red ones. Two flashes were red and the rest were white.'],
    ['B · Letter from the beach', 'At 8:00 p.m. I counted only white flashes for one minute. I saw four. Someone said the keeper counted six. Two lights must be broken!'],
  ],
];
const ask = (number, ...args) => at('RI' + number, pick('source', ...args));
const report = (question, tell) => ({ ...question, tell });

const investigations = [
  [
    ask(6, 'Which writer saw the print in person?', 'Dot', 'The reporter', 'A photographer', 'Look for “I found.”', 'Dot describes what she saw on the seat.'),
    ask(1, 'Where did Dot find the print?', 'On a seat', 'On a rope', 'Under the pier', 'Read past the time of arrival.', 'The log names the empty seat.'),
    report(ask(9, 'Which fact appears in both accounts?', 'There was a print.', 'Dot saw a seal.', 'There was a photo.', 'Find a detail both writers mention.', 'Both describe a flipper print. Only one names a rider.'),
      'Draw the seat and write a caption that sticks to what Dot saw.'),
    ask(1, 'Which color did the beach writer count?', 'White', 'Red', 'Both colors', 'Find the word only.', 'The writer chose just white flashes.'),
    ask(1, 'How many flashes did the keeper count in all?', 'Six', 'Four', 'Two', 'Find the total before the colors.', 'The counter included every flash.'),
    report(ask(9, 'Which flashes explain the extra two?', 'The red ones', 'The white ones', 'Two blue ones', 'Which color is missing from one count?', 'The counter included two red flashes that the writer skipped.'),
      'Tell a friend what each person counted. Use both colors.'),
  ], [
    ask(1, 'Which words can you quote from Dot to show what she did not witness?', '“I never saw a passenger.”', '“I saw the seal.”', '“No passenger rode.”', 'Check the exact words.', 'Not seeing a passenger is different from knowing nobody rode.'),
    ask(6, 'How does the newspaper change the account?', 'It identifies an animal.', 'It adds a photograph.', 'It denies the print.', 'Compare the first sentence of B with A.', 'The newspaper names a seal. Dot reports a print.'),
    report(ask(8, 'What detail does the reporter use to support the story?', 'The flipper print', 'A ticket', 'A video', 'Look for what Dot told the reporter.', 'The print suggests an animal, though it does not identify one.'),
      'Write a headline that makes clear the animal’s identity is a guess.'),
    ask(1, 'Which is an accurate paraphrase of A?', 'The counter included both colors.', 'Only red flashes counted.', 'Six flashes were white.', 'Check what every means.', 'The six include red and white flashes.'),
    ask(6, 'What did the two observers do alike?', 'Counted for one minute', 'Used the same counter', 'Ignored red flashes', 'Compare the time spans.', 'Both started at eight and counted for a minute.'),
    report(ask(9, 'How many white flashes does each report support?', 'Four in each', 'Six in each', 'Two in each', 'Remove the two red flashes from the total.', 'Six minus two is four, the beach count.'),
      'Write a new letter to the keeper. Include a detail from each record.'),
  ], [
    ask(6, 'Which opening most clearly tries to excite readers?', '“A seal rode the ferry into Boston yesterday!”', '“At 9:00 a.m. I tied the ferry”', '“I never saw a passenger.”', 'Check the punctuation and certainty.', 'The bold claim and exclamation mark announce a surprise.'),
    ask(8, 'Which part of the newspaper claim needs more evidence?', 'A seal rode during the trip.', 'The reporter heard from Dot.', 'There was a flipper print.', 'A mark after arrival cannot tell the entire story.', 'The print might have been made at the dock.'),
    report(ask(9, 'What does Dot record that B leaves out?', 'A ten-minute gap after docking', 'A passenger’s name', 'An interview with a seal', 'Compare the times in A.', 'B omits the gap between docking and the discovery.'),
      'Write two sentences about why that gap matters. Explain another way the mark could have appeared.'),
    ask(1, 'What changed between the two counting methods?', 'Which colors counted', 'The time span', 'The starting time', 'Match the time details first.', 'The shared times leave the color rule as the difference.'),
    ask(8, 'Which claim lacks support?', 'Two lights must be broken.', 'The counter recorded six.', 'The beach writer counted four white flashes.', 'Find a conclusion beyond the counts.', 'The difference follows from the color rules.'),
    report(ask(9, 'What would make another comparison fair?', 'Agree on colors and timing first.', 'Start an hour apart.', 'Change both counters and colors.', 'Control the counting rule.', 'Matching rules make the results comparable.'),
      'Write instructions for two new observers to follow at the same time.'),
  ], [
    ask(9, 'Which part of the story does the newspaper emphasize?', 'An unusual passenger', 'How to tie a ferry', 'The pier’s construction', 'Study the opening claim.', 'The story leads with a seal, while the log leads with docking.'),
    ask(8, 'Why are these two texts not independent sightings?', 'The reporter relies on Dot.', 'Both mention Boston.', 'Both were written Saturday.', 'Trace the print report back to its source.', 'One observation has been repeated.'),
    report(ask(8, 'Which evidence would best test when the print appeared?', 'Time-stamped video of the seat', 'A list of local seals', 'A map of Boston', 'Look for a record spanning the trip and docking.', 'A continuous recording could establish the sequence.'),
      'Write a question for the reporter that challenges the claim without accusing anyone of lying.'),
    ask(8, 'What assumption leads to the beach writer’s conclusion?', 'Both counts should include the same flashes.', 'The keeper counted for an hour.', 'All the flashes were red.', 'Which difference has the writer overlooked?', 'The writer compares a subset with the whole.'),
    ask(9, 'How does A help us interpret B?', 'It gives the number of red flashes.', 'It names a broken bulb.', 'It says the writer is wrong about the time.', 'Find the information B lacks.', 'Two red flashes explain the numerical gap.'),
    report(ask(8, 'Which check directly tests the explanation?', 'Repeat separate red and white counts together.', 'Count passing ships.', 'Ask who likes red best.', 'Measure the categories in question.', 'Separate counts let us check the sum.'),
      'Write a short reply that acknowledges why the total looked strange. Use one fact from each record.'),
  ], [
    ask(9, 'Where does B go beyond the facts in A?', 'It turns a trace into a definite voyage.', 'It disputes which city the ferry reached.', 'It places the arrival on Friday.', 'Separate the physical observation from the interpretation.', 'The animal and the trip are inferred from a single mark.'),
    ask(8, 'Which alternative most directly weakens the inference about the voyage?', 'An animal boarded after docking.', 'The ferry had paint on it.', 'The pier was numbered.', 'Use the interval before the print was found.', 'A visit at the pier could leave a print without a voyage.'),
    report(ask(1, 'Which pair most strongly justifies a cautious correction?', 'Delayed discovery and no sighting', 'City and pier number', 'Publication day and city', 'Which facts limit what we know?', 'The ten-minute interval and lack of a witness leave the timing open.'),
      'Draft a correction. Attribute the observation, state the uncertainty, and name evidence that could resolve it.'),
    ask(9, 'How should an editor classify the two counts?', 'Compatible measurements of different sets', 'Conflicting records of identical events counted alike', 'Unrelated times', 'Check the definitions of a counted flash.', 'Both sources allow exactly four white flashes.'),
    ask(8, 'What flaw remains in the claim about broken lights?', 'A flash count does not identify faulty lights.', 'The letter never states a time.', 'The counter missed the red flashes.', 'A single lamp can flash repeatedly.', 'Even an unexpected count would not tell how many lamps failed.'),
    report(ask(9, 'Which conclusion preserves all supported facts?', 'Four white and two red flashes explain both counts.', 'All lamps must be working.', 'Two white lights definitely failed.', 'Distinguish a count from a diagnosis.', 'The numbers reconcile without proving anything about equipment failure.'),
      'Write a fact-check that quotes each record and explains what a technician would still need to inspect.'),
  ],
];

// IDs are local to the course. A resumed case retains its grade and step.
export const harbour = investigations.flatMap((questions, tier) => questions.map((item, step) => {
  const caseIndex = Math.floor(step / 3);
  return { ...align(item, 4 + tier), step, total: questions.length, id: 800 + tier * 10 + step,
    difficulty: 495 + 105 * tier, caseIndex, sources: papers[caseIndex] };
}));
