import { pick, write } from '../items.js';
import { build } from '../en/tasks.js';
import { at } from './standards.js';

export const tower = {
  title: 'The Thirteenth Chime',
  hook: 'Your shadow quit. Tomorrow has been canceled until further notice.',
  gates: ['Three Moon Bay signals or the wood', 'The lantern workshop, Hum, or your island tune'],
  pages: [
    {
      text: 'At sunrise you yawn. At sunrise you yawn. At sunrise you catch your shadow sneaking up the clock tower. She waves a cardboard sign. “I QUIT. You get to yawn. I have to cut a hole in my head.” A little crab waits at the pier with a suitcase.',
      tasks: [
        pick('read', 'Who is carrying a suitcase?', 'The crab', 'The shadow', 'The clock', 'Look by the pier.', 'The suitcase belongs to the waiting crab.'),
        pick('read', 'Why does the shadow complain about yawning?', 'She has to copy the open mouth.', 'The sun is too cold.', 'She lost the suitcase.', 'Picture the shape of a yawn.', 'The shadow describes the mouth as a hole in her head.'),
        at('RL5', pick('read', 'What does repeating the opening sentence do?', 'Makes the reader experience the loop', 'Moves us across the ocean', 'Explains how a clock works', 'Notice what happens to you as you read.', 'The reader restarts the morning just like the character.')),
        pick('read', 'What suggests the shadow has plans of her own?', 'She sneaks away and carries a protest sign.', 'She waits for you to move.', 'She stays at your feet.', 'Find two independent actions.', 'Climbing and protesting both break the usual pattern of copying.'),
        at('RL6', pick('read', 'How does the sign change the reader’s perspective?', 'It gives the shadow a voice and a grievance.', 'It shows that the crab wrote the story.', 'It proves tomorrow is safe.', 'Whose experience was missing?', 'Direct speech lets us consider the cost of copying someone all day.')),
      ],
      reveal: 'Your shadow folds the sign into a paper airplane. It circles the crab three times before flying into the clock.',
    },
    {
      text: 'Owl guards the elevator in striped pajamas. He has a toothpaste mustache and one very tired eyebrow. “The buttons are mixed up,” he sighs. “I pushed Tuesday and got out on my sixth birthday. I had to eat that terrible carrot cake all over again.”',
      tasks: [
        write('verb', 'Owl … the elevator right now. Use is and guard.', 'is guarding', 'Keep the action going.', 'The present progressive describes an ongoing action.'),
        write('verb', 'Before he stepped out, Owl … the wrong button. Use the past perfect of push.', 'had pushed', 'Show which action came first.', 'Had pushed comes before stepped.'),
        pick('syntax', 'Which sentence puts the pajamas on Owl?', 'Wearing pajamas, Owl guarded the elevator.', 'Wearing pajamas, the elevator carried Owl.', 'The elevator in pajamas carried Owl.', 'Who follows the opening phrase?', 'The subject after the comma wears the pajamas.'),
        write('marks', 'Add the comma between equal adjectives. A tired grumpy owl frowned.', 'A tired, grumpy owl frowned.', 'Read it with and between the words.', 'Tired and grumpy each describe Owl.'),
        write('verb', 'Owl demands that the elevator … at noon. Use the subjunctive of stop.', 'stop', 'Use the base form after a demand.', 'The subjunctive leaves off the usual s.'),
      ],
      reveal: 'You push NOW. The elevator dings. It is full of yesterday’s socks. One is still warm.',
    },
    {
      text: 'Through a crack you see your shadow tug a black cord. The clock strikes thirteen. Sunrise. The crab sets down her suitcase, checks her ticket, and sighs. A scrap of the ticket blows under the door. “One way. Departure tomorrow.”',
      tasks: [
        pick('read', 'What does your shadow pull?', 'A black cord', 'A suitcase', 'A sock', 'Look through the crack.', 'The shadow tugs the cord just before the chimes.'),
        pick('read', 'Why is the crab still waiting?', 'Tomorrow never arrives.', 'She wants a new suitcase.', 'Her ticket is for yesterday.', 'Connect the ticket to the repeated sunrise.', 'Restarting today keeps the departure one day away.'),
        pick('read', 'Which event most directly links your shadow to the loop?', 'She pulls the cord just before the extra chime.', 'She has a cardboard sign.', 'The crab has a ticket.', 'Look at the order of events.', 'The action repeatedly precedes the reset.'),
        pick('read', 'What motive might explain the loop?', 'Keeping the crab from leaving', 'Helping the ferry leave earlier', 'Finding Owl’s cake', 'Use both the ticket and the repeated morning.', 'A departure set for tomorrow cannot happen in an endless today.'),
        at('RL6', pick('read', 'The crab cannot see into the tower. What do we know that she may not?', 'Someone inside keeps resetting the day.', 'She is carrying a ticket.', 'She plans to sail.', 'Compare the view from the pier with the view through the crack.', 'The audience sees the cause while the crab sees only the delay.')),
      ],
      reveal: '“One more day,” your shadow whispers. “Just until I can say goodbye.” The cord has rubbed a hole through her hand.',
    },
    {
      text: 'Under the clock you find two notes. The first says “I’ll never come back.” The second says “My pen skipped a line! I meant I’ll never forget you. I’ll come back.” The paper airplane has been hiding the second note under its wing.',
      tasks: [
        pick('read', 'Where was the second note?', 'Under a paper wing', 'Inside a shoe', 'Behind the pier', 'Check the last sentence.', 'The airplane hid the correction.'),
        pick('read', 'What promise is in the correction?', 'The crab will return.', 'The crab will stay forever.', 'The clock will stop.', 'Read the final words of the second note.', 'The writer promises to come back.'),
        pick('edit', 'Which summary keeps the reason for the misunderstanding?', 'A skipped line made the goodbye sound permanent.', 'The friends dislike clocks.', 'The ship lost a wing.', 'Explain why the messages differ.', 'The pen error changed the meaning.'),
        pick('edit', 'The shadow showed the crab her note. Which version clearly assigns the note to the crab?', 'The shadow showed the crab the crab’s own note.', 'She showed her the note.', 'The shadow showed the crab the shadow’s note.', 'Name the owner explicitly.', 'Repeating the owner makes the reference clear.'),
        at('RL1', pick('read', 'Which evidence most strongly challenges the fear of a permanent goodbye?', 'The explicit promise in the correction', 'The one-way ticket alone', 'The torn cord', 'A ticket covers one trip. Look for an intention.', 'The writer directly corrects the phrase that caused the fear.')),
      ],
      reveal: 'Your shadow lets go. The clock coughs up one spare chime. In your palm it ticks eight times.',
    },
    {
      text: 'The eighth tick opens a drawer. Inside is a brass key with loose teeth. Each tooth bears a piece of the message your shadow has been trying to send.',
      tasks: [
        build(['Save', 'a seat', 'for my shadow.'], 'Start with the command.', 'The final phrase tells who needs the seat.'),
        build(['When you return,', 'I will have learned', 'to whistle.'], 'Start with the future moment.', 'The learning will be finished by the return.'),
        build(['Watching from the tower,', 'I saw', 'your sail turn gold.'], 'Put the watcher after the comma.', 'I am watching the sail.'),
        build(['Even if you leave,', 'we can still', 'share our mornings.'], 'Start with the possibility of leaving.', 'We and our include both friends.'),
        build(['If I were brave enough,', 'I would wave', 'with both hands.'], 'Start with the imagined condition.', 'Were and would express an unreal condition and its result.'),
      ],
      reveal: 'The key turns in midair. Far below, under a tree and a sea, a small kitchen light goes on.',
    },
  ],
  endings: [
    { label: 'Give the chime a day off', text: 'The spare chime curls up in Owl’s pocket. Your shadow waves. You copy her for a change. The crab laughs so hard her suitcase opens.', gift: 'Owl carries a sleeping chime that snores at noon.' },
    { label: 'Plant a second', text: 'A tiny tree grows a crop of extra seconds. You use one to hug your shadow. Owl uses six to finish his cake. He says it has improved.', gift: 'Owl brings a flower that stretches one second.' },
    { label: 'Turn the chime into stars', text: 'The sky fills with little sparks. From far across the water a lantern answers. It flashes eight times, pauses, and flashes eight more.', gift: 'Owl shakes a star out of his mustache.' },
  ],
  tell: 'Write two versions of the last sunrise. Let the crab tell one and the shadow tell the other. What can each character see?',
};
