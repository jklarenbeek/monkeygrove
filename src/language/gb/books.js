import { forest } from '../en/forest.js';
import { sea } from '../en/sea.js';
import { tower } from '../en/tower.js';
import { pick, write } from '../items.js';
import { build } from '../en/tasks.js';

// The three mysteries share their narrative and gifts with the English
// editions. The four tasks per page belong to this edition alone.
const find = (prompt, answer, why) => write('read', prompt, answer, 'Copy one word from the page.', why);
const choose = (skill, prompt, a, b, c, why) => pick(skill, prompt, a, b, c,
  ['source', 'read'].includes(skill) ? 'Which exact detail supports your choice?' : 'Read the whole sentence with each choice.', why);
const infer = (...args) => choose('read', ...args);
const word = (...args) => choose('meaning', ...args);
const fix = (...args) => choose('edit', ...args);
const join = (a, b, c) => build([a, b, c], 'Start with the capital. Then check which idea follows.', [a, b, c].join(' '));
const clause = (prompt, a, b, c, why) => choose('syntax', prompt, a, b, c, why);

const wood = [
  [
    find('Which part of your hand feels the tickle?', 'thumb', 'Your thumb feels the runaway name.'),
    word('What does spindly suggest about the legs?', 'Long and thin', 'Thick and hairy', 'Short and flat', 'Spindles are long, narrow shapes.'),
    clause('Wash, … coat carries instructions, introduces himself.', 'whose', 'who', 'which', 'Whose connects Wash with his coat.'),
    infer('Why is the introduction funny?', 'An instruction becomes a name.', 'Wash already knows you.', 'The label belongs to a tree.', 'Wash reads a command as if it were a name badge.'),
  ], [
    find('Which punctuation marks did the uncle lose?', 'commas', 'Wash mentions three missing commas.'),
    choose('marks', 'Give the mouths their teeth.', 'the mouths’ teeth', 'the mouth’s teeth', 'the mouths teeth', 'More than one mouth gives mouths, then the apostrophe.'),
    word('What effect does darts have?', 'The attack feels sudden.', 'The tree seems sleepy.', 'The tongue sticks fast.', 'Darts suggests a quick, aimed movement.'),
    infer('What makes the story about breath a joke?', 'The uncle loses pauses with his commas.', 'Commas are sharp.', 'Verbs need air.', 'Written punctuation changes what a person can do in the story.'),
  ], [
    find('What insect unfolds from the M?', 'moth', 'Midge is an ink moth.'),
    join('Beside the jar,', 'Wash', 'listened carefully.'),
    choose('verb', 'Keep the cause uncertain. Someone … be upset.', 'might', 'must', 'will definitely', 'Wash recognises a sound without seeing the speaker.'),
    fix('Report what Wash knows.', 'He hears a sound like stifled tears.', 'He sees a crying tree.', 'The jar belongs to Mum.', 'Hearing a sound does not identify who made it.'),
  ], [
    find('What colour is the ink? Copy the word.', 'green', 'Twig turns over the map with green writing.'),
    word('Which word names a very young tree?', 'seedling', 'parent', 'nickname', 'A seedling has just begun to grow.'),
    clause('Twig hopes … his mother will answer.', 'that', 'whose', 'despite', 'That introduces the idea he hopes is true.'),
    choose('source', 'Which test uses the map’s claim most directly?', 'Ask for the secret nickname.', 'Compare leaf sizes.', 'Call every tree louder.', 'The map says a parent knows something specific about its seedling.'),
  ], [
    join('Please', 'bring', 'my letter home.'),
    join('Between two beats,', 'the hidden clock', 'ticked.'),
    join('Although my letter has no address,', 'I hope', 'you find me.'),
    join('Only after the eighth tick', 'did', 'the secret room open.'),
  ],
];

const waves = [
  [
    find('What catches the first drip?', 'teacup', 'Dot catches it in a teacup.'),
    word('What two meanings make school funny?', 'A group of fish and a place to learn', 'A cup and a boat', 'Rain and a lesson', 'The fish mention lessons just as their group arrives.'),
    clause('The herring, … is late, squeaks.', 'which', 'whose', 'where', 'Which introduces more information about the herring.'),
    infer('What makes the upstairs waves especially strange?', 'The harbour below is dry.', 'Dot drinks tea.', 'The fish are small.', 'The contrast suggests the sea has changed places.'),
  ], [
    find('Where are the letters HUM stitched?', 'cap', 'His name appears on a cap.'),
    choose('class', 'Find the determiner in his glasses.', 'his', 'glasses', 'glass', 'His tells us whose glasses they are.'),
    choose('verb', 'Each breath … another wave upstairs.', 'sends', 'send', 'sending', 'Each breath is singular.'),
    infer('What is the likely purpose of the remark about the Pacific?', 'To exaggerate how lost the glasses are', 'To give precise directions', 'To measure a wave', 'Naming an ocean makes the search sound absurdly hard.'),
  ], [
    find('What is the keeper sitting on?', 'cork', 'The keeper is balancing on a cork.'),
    word('What does frayed suggest?', 'The cord is worn.', 'It is made of gold.', 'It has vanished.', 'Frayed strands have begun to come apart.'),
    join('Because Hum feared a flood,', 'he moved', 'the sea upstairs.'),
    choose('source', 'What is still unexplained after the keeper speaks?', 'Why the alarm rang', 'Where Hum put the sea', 'What Hum feared', 'The keeper explains Hum’s response but has yet to explain the signal.'),
  ], [
    find('Copy the word that describes the tide in Dot’s log.', 'low', 'The log records low tide.'),
    clause('Choose a phrase with details about the crab.', 'the little crab in the boot', 'pulls on a cord', 'very quickly', 'The phrase names the crab and says where it is.'),
    choose('source', 'Which is a rule rather than a record?', 'The keeper’s sign', 'Dot’s log', 'The trapped claw', 'The sign tells people what they should do.'),
    infer('Which detail challenges a claim that the crab meant to cause trouble?', 'Its claw is stuck.', 'The cord is long.', 'Dot can write.', 'A trapped claw could pull the cord by accident.'),
  ], [
    join('Knock', 'on', 'the wooden door.'),
    join('Between the waves,', 'we found', 'a hidden door.'),
    join('When the current weakens,', 'put the message', 'through the letterbox.'),
    join('Only after the sea fell still', 'could', 'we hear the clock.'),
  ],
];

const clock = [
  [
    find('Where is the shadow standing on the tower?', 'roof', 'The shadow is on the roof.'),
    word('What does ON STRIKE mean here?', 'Refusing to work', 'Hitting the roof', 'Making a sound', 'She has stopped copying your movements.'),
    clause('The shadow, … holds a sign, wants a rest.', 'who', 'whose', 'where', 'The shadow acts like a person and who introduces her action.'),
    infer('Why repeat two short sentences at the start?', 'The reader experiences the loop.', 'Two people are talking.', 'The shadow cannot read.', 'The repeated rhythm makes the repeated morning feel real.'),
  ], [
    find('Which bird is the watchman?', 'owl', 'The owl is wearing pyjamas.'),
    choose('marks', 'Choose the punctuated instruction.', '“Take the lift,” he said.', '“Take the lift, he said.”', 'Take the lift” he said.', 'Only the spoken words and their comma go inside the marks.'),
    word('What does pants suggest about the owl?', 'He is out of breath.', 'He is asleep.', 'He is whispering calmly.', 'Chasing yesterday up the stairs is tiring.'),
    infer('Why is March an odd place to leave a lift?', 'It is a time instead of a floor.', 'Owls cannot fly in March.', 'It is always cold.', 'The joke replaces a destination in space with one in time.'),
  ], [
    find('How many times does the clock strike? Write the word.', 'thirteen', 'The clock strikes an extra time.'),
    join('Just before midnight,', 'the shadow', 'pulled the cord.'),
    choose('verb', 'Keep the claim tentative. The thread … be a clue.', 'could', 'must', 'will certainly', 'Could leaves room for other explanations.'),
    fix('Keep only what the narrator observes.', 'A thread runs to my feet.', 'I designed the clock.', 'The crab broke it.', 'The thread is visible. Its maker and purpose are unknown.'),
  ], [
    find('Which word did the writer mean to use?', 'soon', 'The second note corrects the first.'),
    word('What does the wet ink suggest?', 'The note is recent.', 'The paper is old.', 'The pen is broken.', 'Fresh ink takes time to dry.'),
    clause('The note, … ink was wet, explained everything.', 'whose', 'who', 'when', 'Whose links the ink to the note.'),
    choose('source', 'Why give weight to the second note?', 'It explicitly corrects the first.', 'Its letters are larger.', 'It mentions a ship.', 'A direct correction and fresh ink support the later meaning.'),
  ], [
    join('Please', 'wait', 'for the crab.'),
    join('Under the window,', 'a traveller', 'was waiting.'),
    join('The key,', 'which had been hidden,', 'finally turned.'),
    join('Had we left any earlier,', 'we would have missed', 'the last chime.'),
  ],
];

export const stories = [forest, sea, tower].map((tale, i) => ({
  ...tale, pages: tale.pages.map((page, j) => ({ ...page, tasks: [wood, waves, clock][i][j] })),
}));
