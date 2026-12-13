import { pick, write } from '../items.js';
import { build } from './tasks.js';

// The knot of the mystery is the difference between a name and a label.
export const forest = {
  title: 'The Wood Without Names',
  hook: 'Your name grows six legs and makes a run for it.',
  gates: ['A village letter or Hum the whale', 'The clock tower or your island tune'],
  pages: [
    {
      text: 'Something tickles your thumb. Your name has crawled off an envelope on six spindly legs. Letters swarm out of the trees. The post mole checks the only words left on his coat. “WASH WITH LIKE COLOURS,” he reads. “Pleased to meet you. My friends call me Wash.”',
      tasks: [
        pick('read', 'Where did the mole get his new name?', 'From his coat', 'From a tree', 'From your thumb', 'What did he check?', 'He reads the words left on his coat.'),
        pick('meaning', 'What does like mean on the label?', 'Similar', 'Enjoy', 'Wish for', 'Think of sorting clothes before washing.', 'Like colours are similar colours. The mole has mistaken a washing instruction for a name.'),
        pick('read', 'What turns the name into a living thing?', 'It crawls on spindly legs.', 'The mole owns a coat.', 'There is an envelope.', 'Find something ink cannot normally do.', 'The writer gives the name a body and movement.'),
        pick('edit', 'Which title keeps the washing joke and hints at a mystery?', 'My Friend Wash and the Runaway Names', 'A Label on a Coat', 'A Guide to Tunnels', 'Find the title that hints at a lost name and the words on the coat.', 'Wash recalls the label and Runaway Names makes us wonder why the names fled.'),
      ],
      reveal: 'One letter stays behind. A tiny M with two golden eyes. It hooks a foot round your finger and points into the wood.',
    },
    {
      text: 'A tree bristles with letterboxes. A paper tongue darts from every slot. “It eats mistakes,” whispers Wash. “My uncle lost three commas here. Hasn’t paused for breath since.” One mouth opens wide. Its teeth are made of verbs.',
      tasks: [
        write('verb', 'Every night the tree … a mistake. Use eat.', 'eats', 'One tree does this regularly.', 'A singular subject takes eats in the simple present.'),
        write('verb', 'Yesterday the tree … my address. Use steal.', 'stole', 'Yesterday needs a past form. Change the vowel.', 'Stole is the simple past of steal.'),
        write('verb', 'By dusk it had … three commas. Use eat.', 'eaten', 'Which form comes after had?', 'Had eaten puts the meal before dusk.'),
        write('verb', 'Three commas have been … by the tree. Use swallow.', 'swallowed', 'The commas receive the action. Complete the passive form.', 'Have been swallowed puts the missing commas first.'),
      ],
      reveal: 'The trunk yawns. Under its roots hangs a library of glass jars. Every jar is full of someone’s breath.',
    },
    {
      text: 'The M unfolds into an ink moth. “Midge,” she says, bowing. “Someone whispers the trees’ names into jars.” A sound rolls round the smallest jar. Wash puts his ear to the glass. “That’s the noise you make when you’re trying very hard not to cry.”',
      tasks: [
        write('spell', 'One glass, six …', 'glasses', 'Listen for an extra syllable after ss.', 'Glass ends in ss, so add es.'),
        write('marks', 'The names belong to many trees. Add an apostrophe to “the trees names”.', 'the trees’ names', 'Keep the plural ending.', 'The plural trees ends in s, so its apostrophe comes last.'),
        write('syntax', 'Copy the relative clause. The jar that trembled held a secret.', 'that trembled', 'Start with that. Which jar?', 'That trembled identifies the jar.'),
        pick('read', 'Why describe a sound before revealing who made it?', 'It lets us feel concern before we meet the culprit.', 'It proves Wash stole the names.', 'It explains how jars are made.', 'Think about your reaction to someone trying not to cry.', 'The sound builds sympathy and keeps the identity hidden.'),
      ],
      reveal: 'A sapling with a runny nose sticks its head out of the jar. On each root is a tiny lace-up boot.',
    },
    {
      text: '“I’m Twig. Every name I call makes one tree answer. If they all answer together, perhaps I’ll hear Mum.” He unfolds a map. On the back, in green ink, it says that only a parent tree knows the secret nickname of its own seedling.',
      tasks: [
        pick('read', 'Why did Twig collect the names?', 'To find his mum', 'To open a shoe shop', 'To sell the jars', 'Which voice does he hope to hear?', 'He hopes his mum will answer.'),
        pick('source', 'Which part of the map suggests a way to recognise Mum?', 'The note about nicknames', 'The folds', 'The colour of the paper', 'What would only a parent know?', 'The note gives a way to tell one tree from the others.'),
        pick('source', 'Which question tests the note without giving away the answer?', 'What do you call this seedling?', 'Is his nickname Little Boot?', 'Could you repeat Little Boot?', 'The right tree must supply the name.', 'An open question lets the tree provide the evidence.'),
        pick('source', 'A tree uses Twig’s nickname. What would weaken the evidence most?', 'Every tree overheard it earlier.', 'Its leaves are green.', 'The map was folded twice.', 'The test depends on a secret.', 'An overheard nickname would allow other trees to give the same answer.'),
      ],
      reveal: '“My little Tumbletoe!” calls a voice from underground. Twig puts down roots so fast he splits both boots. Now what about all those stolen names?',
    },
    {
      text: 'In the secret root room lies an envelope without an address. Between two heartbeats you hear an eighth tick. A tiny crab has snipped her message into strips. Put it back together.',
      tasks: [
        build(['A little crab', 'needs', 'a home.'], 'Who needs something?', 'Needs agrees with the single crab.'),
        build(['When the forest sleeps,', 'the crab', 'writes home.'], 'Give the time before the action.', 'The comma closes the opening time clause.'),
        build(['The crab', 'whose claws are inky', 'has written', 'to every tree.'], 'Keep the description of the crab next to its owner.', 'Whose connects the claws to the crab.'),
        build(['Only when the trees fall silent', 'can', 'the crab', 'hear the ticking.'], 'After Only when, place the helping verb before the subject.', 'Inversion places special emphasis on the silence.'),
      ],
      reveal: 'A door handle grows on the envelope. Beside it is the print of a very small claw. You take a rubbing.',
    },
  ],
  endings: [
    { label: 'Unscrew every lid', text: 'Names billow up like pollen. Each tree catches its own. Wash gets back his real name, Pip, plus a stray Q. He pronounces it with a hiccup.', gift: 'Midge brings a jar containing one giggle.' },
    { label: 'Fold a fleet of letters', text: 'Every name sails home on a paper boat. Pip delivers the last one to himself. Twig and his mum plant a letterbox for anyone who gets lost.', gift: 'Midge sails in on a folded letter.' },
    { label: 'Sing the names home', text: 'You sing a name. The roots take up the tune. With each note a letter pops into place. The mole is Pip again. Even silence has a name now. Hush.', gift: 'Midge carries a singing letter between her wings.' },
  ],
  tell: 'Write Twig a note for the next time he gets lost. Give two directions in order. Can a friend follow them?',
};
