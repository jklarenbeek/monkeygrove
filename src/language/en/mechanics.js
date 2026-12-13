import { write, pick } from '../items.js';
import { sound, local } from './tasks.js';

const spell = (...args) => write('spell', ...args);
const verb = (...args) => write('verb', ...args);
const mark = (...args) => write('marks', ...args);
const choose = (...args) => pick('marks', ...args);

export const mechanics = [
  [
    sound('We joined the … for the ferry. Use cue or queue.', 'queue', 'cue', 'People are waiting in a line.', 'A queue is a line. A cue tells someone when to start.'),
    sound('A … dug out the lost star. Use miner or minor.', 'miner', 'minor', 'Which ending often names a person who does a job?', 'A miner works in a mine. Minor can mean small.'),
    sound('The wind … my hat away. Use blue or blew.', 'blew', 'blue', 'Use the past tense of blow.', 'Blew tells what the wind did. Blue names a colour.'),
    local('Write the New Zealand spelling of color.', 'colour', 'color', 'Look for a missing vowel before r.', 'In New Zealand we write colour with our at the end.'),
    spell('One leaf, five …', 'leaves', 'Swap the final f for two letters before adding s.', 'Leaf changes f to v and adds es.'),
    verb('Every evening the bell … . Use ring.', 'rings', 'It happens every day. One bell does it.', 'A single bell rings in the present tense.'),
    verb('Yesterday we … across the stream. Use swim.', 'swam', 'Change the middle vowel.', 'Swam is the simple past of swim.'),
    verb('Two moths … missing today. Use the present of be.', 'are', 'There is more than one moth.', 'A plural subject takes are.'),
    verb('Right now the mole is … a tunnel. Use dig.', 'digging', 'Keep the short i sound when adding ing.', 'Double the final g before ing.'),
    verb('Last week I … a letter. Use write.', 'wrote', 'Think of the past form, without have.', 'Wrote is the simple past of write.'),
    mark('Copy with a capital and a full stop. the hat sneezed', 'The hat sneezed.', 'Change the beginning and the end.', 'A statement starts with a capital and ends with a full stop.'),
    mark('Copy this as a question. is it dark', 'Is it dark?', 'Start with a capital. Show the reader you are asking.', 'The question mark shows that an answer is wanted.'),
    mark('Add the missing comma. Yes I can fly.', 'Yes, I can fly.', 'Separate the reply from what follows.', 'A comma sets off Yes.'),
    choose('Which list is clear?', 'I packed ink, pens and paper.', 'I packed ink pens and, paper.', 'I packed, ink pens and paper.', 'Separate the first two items.', 'The comma shows that ink and pens are separate items.'),
  ], [
    spell('Change invent into a noun ending in tion.', 'invention', 'Keep all the letters of invent but use only one t at the join.', 'Invention names the thing someone invents.'),
    spell('Write the opposite of possible using im.', 'impossible', 'Put the prefix before possible.', 'The prefix im changes the meaning to not possible.'),
    local('Write the New Zealand spelling of harbor.', 'harbour', 'harbor', 'It ends like colour.', 'Harbour has the same our ending as colour.'),
    spell('One shelf, several …', 'shelves', 'Compare leaf and leaves.', 'The f changes to v before es.'),
    sound('The tide covered the … . Use quay or key.', 'quay', 'key', 'Which word means a place to tie up a boat?', 'A quay is where boats moor. A key might open a lock.'),
    verb('Yesterday Dot slipped but … the rope. Use catch.', 'caught', 'Use the same time as slipped. Think of taught.', 'Caught is the simple past of catch.'),
    verb('The owl has … to the tower. Use fly.', 'flown', 'After has, use a past participle.', 'Fly, flew, flown. Has goes with flown.'),
    verb('Neither of the clocks … working now. Use the singular present of be.', 'is', 'Treat neither as not one.', 'In this formal sentence neither takes a singular verb.'),
    verb('At noon we were … the gate. Use close.', 'closing', 'What happens to silent e before ing?', 'Drop the silent e before adding ing.'),
    verb('Last night they … the light on. Use leave.', 'left', 'Use a single past-tense word.', 'Left is the simple past of leave.'),
    mark('Use an apostrophe to shorten “the boat of Dot” to two words.', 'Dot’s boat', 'One owner. Put the mark just after her name.', 'Dot owns the boat, so add apostrophe and s.'),
    mark('One nest belongs to two gulls. Add an apostrophe to “the gulls nest”.', 'the gulls’ nest', 'Both birds own it. Keep the plural s.', 'For a regular plural owner the apostrophe follows s.'),
    mark('Shorten “they are” to one word.', 'they’re', 'The missing a leaves a mark.', 'An apostrophe replaces a in are.'),
    choose('Which sentence means the crab owns a hat?', 'The crab lost its hat.', 'The crab lost it’s hat.', 'The crab lost its’ hat.', 'Could you replace the word with it is?', 'Its shows ownership. It’s means it is or it has.'),
  ], [
    sound('The tunnel goes … the hill. Write the word that sounds like threw.', 'through', 'threw', 'Think of a word ending in ough.', 'Through means in one side and out the other.'),
    sound('Please … the logbook as a source. Use site or cite.', 'cite', 'site', 'You are naming where information came from.', 'To cite a source is to identify it. A site is a place.'),
    spell('Change decide to a noun ending in sion.', 'decision', 'Start with deci.', 'Decision keeps the meaning but changes the ending and sound.'),
    spell('Write the adjective from mystery ending in ious.', 'mysterious', 'Replace the y before adding the ending.', 'Mysterious describes something hard to explain.'),
    spell('Use New Zealand spelling for the verb. We … the tune daily. Use practice or practise.', 'practise', 'The action uses s. The noun uses c.', 'We practise a tune during band practice.'),
    verb('By the time I arrived, the bell had … . Use ring.', 'rung', 'The ringing happened first. Use the form after had.', 'Had rung puts the sound before the arrival.'),
    verb('The lanterns were … by the wind. Use break.', 'broken', 'The lanterns receive the action.', 'Were broken is passive. The wind did the breaking.'),
    verb('The box of keys … under the stairs. Use the present of lie, meaning rest.', 'lies', 'The subject is box. Count the boxes.', 'The singular box lies there, even though it holds many keys.'),
    verb('The crab has … the lock twice. Use try.', 'tried', 'After a consonant, change y to i before ed.', 'Has tried describes attempts made up to now.'),
    verb('I wish I … a whale. Use be in the formal subjunctive.', 'were', 'This wish imagines something unreal.', 'Were marks an imagined situation in this formal construction.'),
    mark('Add two commas. Hum our youngest whale sings.', 'Hum, our youngest whale, sings.', 'Remove the extra detail. What sentence remains?', 'Our youngest whale gives extra information about Hum.'),
    mark('One boat belongs to the children. Add the apostrophe. The childrens boat sank.', 'The children’s boat sank.', 'Children is already plural.', 'Children does not end in s, so add apostrophe and s.'),
    choose('Which sentence addresses Pip directly?', 'Wait, Pip!', 'Wait Pip!', 'Wait! Pip?', 'A comma can separate the name of the listener.', 'The comma shows who should wait.'),
    mark('Use brackets around the aside. The owl (or so I heard flew south.', 'The owl (or so I heard) flew south.', 'Find where the main sentence resumes.', 'The paired brackets enclose a comment about the source.'),
  ], [
    spell('Write the noun from pronounce meaning the way a word is spoken.', 'pronunciation', 'The middle changes from noun to nun.', 'In pronunciation the middle is nun, even though we write pronounce.'),
    spell('Add the prefix meaning not to legal.', 'illegal', 'Use the form of in that ends like the first sound in legal.', 'The prefix becomes il before l, so both l letters remain.'),
    spell('Change reliable into a noun ending in ity.', 'reliability', 'Change able to ability.', 'Reliability names the quality of being reliable.'),
    local('Use New Zealand spelling for the middle of a circle. Write center or centre.', 'centre', 'center', 'Check the order of the last two letters.', 'Centre ends in re in New Zealand English.'),
    sound('The two colours … each other. Use complement or compliment.', 'complement', 'compliment', 'The colours work well together. Nobody is praising anyone.', 'Complement means go well with. Compliment means praise.'),
    verb('Neither the captain nor her two mates … ready. Use the present of be.', 'are', 'The nearer subject is plural.', 'With nor, the nearer subject here is two mates.'),
    verb('By Friday the crew will have … the map. Use redraw.', 'redrawn', 'The future perfect needs a past participle.', 'Will have redrawn looks back from a future point.'),
    verb('The code might have been … by a child. Use write.', 'written', 'The code receives the action. Which form follows been?', 'Might have been written expresses a possibility in the passive voice.'),
    verb('If the gate had …, we would have escaped. Use open.', 'opened', 'Look for the past perfect.', 'Had opened names a past condition that did not come true.'),
    verb('Before the tide turned, Hum had … the bell to the reef. Use take.', 'taken', 'Use the participle of take.', 'Had taken places the journey earlier than the turn of the tide.'),
    mark('Replace the comma with a semicolon. One clock stopped, the other raced.', 'One clock stopped; the other raced.', 'Each half could stand alone.', 'A semicolon can link these related independent clauses.'),
    mark('Add a colon to introduce the explanation. The answer was obvious the clock was upside down.', 'The answer was obvious: the clock was upside down.', 'The explanation begins with the clock.', 'The colon introduces the reason the answer was obvious.'),
    choose('Only the blue boats sank. Which punctuation keeps that meaning?', 'The boats that were blue sank.', 'The boats, which were blue, sank.', 'The boats, that were blue sank.', 'The colour identifies a subset.', 'Without commas, the clause picks out the blue boats.'),
    mark('Add the hyphen to describe a shark that eats maps. A map eating shark appeared.', 'A map-eating shark appeared.', 'Join the two words that describe the shark.', 'The hyphen groups map and eating as one modifier.'),
  ],
];
