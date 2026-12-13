import { pick, write } from '../items.js';
import { build } from '../en/tasks.js';
import { at } from './standards.js';

export const forest = {
  title: 'The Wood Without Names',
  hook: 'Your name just mailed itself. The return address is a tree.',
  gates: ['A village letter or Hum the whale', 'The clock tower or your island tune'],
  pages: [
    {
      text: 'Your name peels off your library card, grows six legs, and dives into a mailbox. The mailbox burps. A mole in a blue uniform offers his paw. “I’m Hand Wash Only,” he says. “At least that’s what it says inside my collar.” His name tag is blank.',
      tasks: [
        pick('read', 'Where did the mole find the words he uses as a name?', 'Inside his collar', 'On his name tag', 'In a book', 'Which part of his uniform does he mention?', 'His collar has words. His tag is blank.'),
        pick('read', 'Why is the mole’s introduction funny?', 'He uses washing directions as a name.', 'He has six legs.', 'He owns the library.', 'Imagine finding that label on a sweater.', 'The directions explain how to wash the uniform.'),
        at('L5', pick('meaning', 'What effect does “The mailbox burps” create?', 'It seems to have eaten the name.', 'It makes the mole sound sleepy.', 'It tells us the time.', 'What might you do after a big meal?', 'A human action turns the mailbox into a hungry character.')),
        pick('read', 'Which details suggest the missing names are a pattern?', 'Your runaway name and the blank tag', 'The blue coat and the paw', 'The collar and the mailbox color', 'Find one loss for each character.', 'Both you and the mole have lost a way to identify yourselves.'),
        at('RL6', pick('read', 'What can the reader understand before the mole does?', 'His new name is an instruction.', 'The uniform belongs to a fish.', 'The mailbox has his real name for sure.', 'Think about what a clothing label is for.', 'We recognize the label while the mole accepts it as his identity.')),
      ],
      reveal: 'The mailbox spits out a receipt. Destination, the last maple. Postage due, one secret.',
    },
    {
      text: 'Every maple has a brass mail slot. Behind the last one somebody is sobbing in alphabetical order. “Aaaa. B-b-b. Ceee.” The mole whispers, “My secret is that I’m afraid of the letter Q. You never know what it’s dragging behind it.”',
      tasks: [
        pick('marks', 'Which line quotes the first sob with correct punctuation?', 'It cried, “Aaaa.”', 'It cried “Aaaa”.', 'It, cried “Aaaa.”', 'Look for a comma before the quotation and a period inside.', 'A comma introduces the quote. The final period goes inside.'),
        write('marks', 'Add a comma to address the mole. Listen Wash!', 'Listen, Wash!', 'Who is being spoken to?', 'The name is set off from the command.'),
        write('marks', 'Add two commas. The last maple a giant began to shake.', 'The last maple, a giant, began to shake.', 'Set off the extra description.', 'A giant can be removed without breaking the sentence.'),
        write('marks', 'Add the comma between equal adjectives. A low shaky voice answered.', 'A low, shaky voice answered.', 'Try low and shaky.', 'Both words independently describe voice.'),
        pick('marks', 'Someone cuts off Wash in the middle of a word. Which ending shows that?', '“The lett—”', '“The lett?”', '“The lett.”', 'Find the abrupt break.', 'A dash can show that speech stops suddenly.'),
      ],
      reveal: 'The slot opens. A small Q walks out, its tail dragging a wagon full of glass jars.',
    },
    {
      text: 'An ink moth named Midge guards the jars. An oak tree’s name is asleep in one. In another, your name is doing jumping jacks. “I locked them up,” Midge admits. “Someone is calling every name in the forest. Once a tree answers, it has to follow.”',
      tasks: [
        write('verb', 'Right now my name … . Use is and jump.', 'is jumping', 'The action is still happening.', 'Is jumping puts the action in progress.'),
        write('verb', 'Before the Q arrived, Midge … the jars. Use the past perfect of lock.', 'had locked', 'Show which action came first.', 'Had locked places the locking before the arrival.'),
        pick('syntax', 'Which line makes Midge the guard?', 'Guarding the jars, Midge watched us.', 'Guarding the jars, we saw Midge.', 'Guarding the jars, a tree saw Midge.', 'Who comes right after the opening phrase?', 'The subject Midge is the one guarding the jars.'),
        pick('edit', 'Replace “it” in “Midge put the name in the jar because it was in danger.” The name needs protection.', 'because the name was in danger.', 'because the jar was in danger.', 'because it was.', 'Repeat the noun at risk.', 'Naming the endangered word removes the ambiguity.'),
        write('verb', 'Put the names first. Midge locked the names away. The names … away by Midge.', 'were locked', 'Keep the past tense and plural subject.', 'Were locked shifts the focus from guard to captives.'),
      ],
      reveal: 'A tiny maple in lace-up boots steps out of the dark. “Has anybody seen my mom?”',
    },
    {
      text: 'The seedling’s map says “Only family knows your nickname.” A voice under the roots calls, “Come home, Tumbletoe!” The seedling drops the map. “Mom!” His boots split as his roots go down. One little lace waves goodbye.',
      tasks: [
        pick('read', 'Which word does the voice use as a nickname?', 'Tumbletoe', 'Mom', 'Family', 'Read what the voice calls out.', 'The voice calls the seedling Tumbletoe.'),
        pick('read', 'Why can the seedling stop calling every name?', 'He recognizes his mother.', 'The jars broke.', 'He lost the map yesterday.', 'What does he shout?', 'Mom shows that he has found the person he wanted.'),
        pick('read', 'Why does the map matter to the reunion?', 'It explains why the nickname is evidence.', 'It shows the way to Boston.', 'It lists every tree.', 'Connect the rule to the voice.', 'The private nickname signals a family connection.'),
        pick('read', 'Which pair supports the conclusion that the seedling feels safe?', 'He calls out Mom and puts down roots.', 'The map has ink and the boots have laces.', 'The mole talks and a wagon rolls.', 'Use a reaction and a choice to stay.', 'The response and new roots suggest recognition and belonging.'),
        at('RL4', pick('read', 'What double meaning does putting down roots carry?', 'Growing roots and finding a home', 'Growing taller and flying away', 'Losing a map and reading it', 'Think of a tree and a family.', 'The literal growth also expresses settling somewhere.')),
      ],
      reveal: 'Your name hops back onto your card. The mole turns out to be Pip. He is a little disappointed. “Wash sounded mysterious.”',
    },
    {
      text: 'Under the boots lies a postcard with a tiny claw print. It ticks eight times. A crab has clipped the last line into pieces. Can you restore her message?',
      tasks: [
        build(['Meet me', 'under', 'the oldest tree.'], 'Begin with the command.', 'The phrase gives a meeting place.'),
        build(['By the time you read this,', 'I will have reached', 'the tower.'], 'Put the time limit first.', 'The future perfect marks an expected arrival.'),
        build(['Following the roots,', 'I found', 'a hidden door.'], 'Name the explorer after the comma.', 'The opening phrase attaches to I.'),
        build(['Only my friends', 'know where', 'I buried the key.'], 'Restrict who knows the secret.', 'Only narrows the subject.'),
        build(['I wish', 'the tide', 'were on my side.'], 'Begin with the wish.', 'Were expresses a wish contrary to the present situation.'),
      ],
      reveal: 'The stamp curls back. Beneath it is a keyhole just big enough for a grain of sand.',
    },
  ],
  endings: [
    { label: 'Open the jars', text: 'Names float up like dandelion seeds. Pip catches his own twice and a strange little Q once. Now he hiccups in cursive.', gift: 'Midge brings a jar of laughter. The lid is loose.' },
    { label: 'Send the names by mail', text: 'Every envelope knows its way home. One circles Pip three times before landing on his nose. It says “Thank you, Wash.”', gift: 'Midge arrives on a folded thank-you note.' },
    { label: 'Call roll under the trees', text: 'You sing each name. The whole forest answers “Here!” Last comes a tiny voice from your pocket. It belongs to the missing eighth tick.', gift: 'Midge carries a singing letter on one wing.' },
  ],
  tell: 'Write a postcard in Pip’s voice. Tell the seedling which clue mattered most. Include one line of dialogue.',
};
