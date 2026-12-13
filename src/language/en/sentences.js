import { pick, write } from '../items.js';
import { build } from './tasks.js';

const kind = (...args) => pick('class', ...args);
const find = (...args) => write('syntax', ...args);
const clause = (...args) => pick('syntax', ...args);

export const sentences = [
  [
    kind('Which word names a thing in “Two kites soared”?', 'kites', 'Two', 'soared', 'Find the noun.', 'Kites names the things that went up.'),
    kind('Which word describes the hat in “A soggy hat fell”?', 'soggy', 'hat', 'fell', 'How did the hat feel?', 'Soggy is an adjective describing the hat.'),
    kind('Which word replaces Dot in “Dot said she could row”?', 'she', 'said', 'could', 'Find a pronoun.', 'She stands in for Dot.'),
    find('Copy the whole subject. The tiny moth sneezed.', 'The tiny moth', 'Who sneezed? Include the describing word.', 'The whole group names the creature doing the action.'),
    find('Copy the object. Pip found a brass key.', 'a brass key', 'What did Pip find? Include a.', 'The key is the thing Pip found.'),
    find('Copy the two words telling where. Crabs danced under water.', 'under water', 'Leave out who and what they did.', 'Under water gives the location.'),
    build(['A green boot', 'floated', 'past the ferry.'], 'Find what floated first.', 'The subject comes before the verb floated.'),
    build(['Three little fish', 'carried', 'a suitcase.'], 'Start with the travellers.', 'Carried connects the fish to their luggage.'),
    build(['Did', 'the moon', 'fall asleep?'], 'Put the subject after Did.', 'A question with did uses the base form fall.'),
    build(['In the morning,', 'our tent', 'grew legs.'], 'Start with when. Who grew legs?', 'The opening phrase gives the time.'),
  ], [
    kind('In “We light the lamp”, what is light?', 'A verb', 'A noun', 'An adjective', 'What action do we perform?', 'Light tells what we do to the lamp.'),
    kind('In “A light bag bounced”, what is light?', 'An adjective', 'A verb', 'A pronoun', 'Does it tell you how heavy the bag is?', 'Light describes the noun bag.'),
    kind('Which word tells how in “Hum sang softly”?', 'softly', 'Hum', 'sang', 'Find the adverb.', 'Softly describes the way Hum sang.'),
    find('Copy the reason without the full stop. We left because the cave shook.', 'because the cave shook', 'Start with because.', 'This clause explains why we left.'),
    find('Copy the main clause without punctuation. When it rained, the stones sang.', 'the stones sang', 'Which words could make a sentence on their own?', 'The stones sang works as a complete thought.'),
    clause('Which word joins two contrasting ideas? “It was cold, yet Hum swam.”', 'yet', 'was', 'swam', 'Find the word that signals a surprise.', 'Yet makes the swim surprising in cold weather.'),
    build(['When the shell cracked,', 'a tune', 'escaped.'], 'Begin with the time clause.', 'The comma separates the opening clause from the main idea.'),
    build(['The jetty shook', 'because', 'the whale sneezed.'], 'Put the effect before the reason.', 'Because connects the shake to its cause.'),
    build(['Although I whispered,', 'the whole island', 'heard me.'], 'What unexpected thing happened?', 'Although sets up a contrast.'),
    build(['If the sand glows,', 'follow', 'the blue footprints.'], 'Give the condition before the instruction.', 'If tells the reader when to act.'),
  ], [
    kind('In “The barely visible path vanished”, what does barely modify?', 'visible', 'path', 'vanished', 'How visible was the path?', 'The adverb barely changes the degree of the adjective visible.'),
    kind('Which word signals possibility in “The gull might return”?', 'might', 'return', 'gull', 'Find the modal verb.', 'Might leaves the outcome open.'),
    kind('In “A flock of gulls landed”, which noun names the group?', 'flock', 'gulls', 'landed', 'Find the collective noun.', 'A flock is a group of birds.'),
    find('Copy the relative clause. The rope that held the bell snapped.', 'that held the bell', 'Start with that and stop before the main verb.', 'The clause identifies the rope.'),
    clause('Which version says that the keeper owns the cat?', 'The keeper whose cat escaped ran out.', 'The keeper who chased a cat ran out.', 'The keeper near the cat ran out.', 'Look for a relative word showing possession.', 'Whose connects the keeper with the cat.'),
    find('Copy the complete subject. A box of wet matches floated past.', 'A box of wet matches', 'Include the phrase that begins with of.', 'Box is the main noun. The matches tell us what the box holds.'),
    build(['The moth', 'that carried the key', 'landed', 'on my wrist.'], 'Keep the description next to moth.', 'The relative clause identifies the moth before the main action.'),
    build(['While the tide was out,', 'we searched', 'for the lost anchor.'], 'Start with the time clause. Look for the verb that takes for.', 'The main clause explains what we did at low tide.'),
    build(['The bell,', 'which had been silent for years,', 'began', 'to hum.'], 'Fit the extra fact between the commas.', 'The main sentence works if you leave out the relative clause.'),
    build(['Unless someone moves the moon,', 'the bridge', 'will stay closed.'], 'Find the condition that could change the result.', 'Unless introduces the exception.'),
  ], [
    kind('Which word signals a concession in “Although exhausted, Dot carried on”?', 'Although', 'exhausted', 'carried', 'Find the word that means even though.', 'Although introduces a difficulty that fails to stop Dot.'),
    kind('What is swimming in “Swimming takes courage”?', 'A verb form acting as a noun', 'An adjective describing courage', 'A conjunction', 'Which activity is the subject?', 'The ing form names an activity here. It is a gerund.'),
    kind('Which word connects two independent clauses in “The tide fell, so we sailed”?', 'so', 'fell', 'we', 'Which word introduces a result?', 'So joins the ideas and signals a consequence.'),
    clause('“Dot told Pip that she was late.” How do you show clearly that Pip was late?', 'Dot told Pip, “You’re late.”', 'Pip told Dot, “You’re late.”', 'Dot told Pip, “I’m late.”', 'Keep Dot as the speaker. Who is the listener?', 'In Dot’s direct speech, you refers to Pip.'),
    find('Copy the subordinate clause without punctuation. Even though the fog lifted, nobody moved.', 'Even though the fog lifted', 'Include the full opening link.', 'Even though introduces an unexpected contrast.'),
    clause('Which sentence puts the lost map first but keeps the thief unnamed?', 'The map was stolen at dawn.', 'A thief stole the map at dawn.', 'At dawn the map disappeared.', 'Use a passive construction starting with the map.', 'The passive voice foregrounds the map and leaves out the agent.'),
    build(['What surprised the owl', 'was', 'the silence', 'after the chime.'], 'Build a sentence starting with What. Use was to reveal the answer.', 'Putting the surprise first delays the reveal.'),
    build(['Had the key fitted,', 'we would have', 'opened', 'the eighth door.'], 'Begin with an unreal condition. What would have followed?', 'Had the key fitted means if the key had fitted.'),
    build(['The keeper,', 'whose boots were still dry,', 'denied', 'crossing the river.'], 'Set the clue between the commas.', 'The extra detail matters to the mystery but the sentence works without it.'),
    build(['Not until the bell rang', 'did', 'the sea', 'fall silent.'], 'After Not until, put the helping verb before the subject.', 'Inversion emphasises just how long the noise lasted.'),
  ],
];
