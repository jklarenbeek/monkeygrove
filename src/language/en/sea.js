import { pick, write } from '../items.js';
import { build, sound, local } from './tasks.js';

export const sea = {
  title: 'The Sea in the Attic',
  hook: 'A whole school of fish drips through the ceiling.',
  gates: ['Dot’s ferry or the clock tower', 'The wood or your island tune'],
  pages: [
    {
      text: 'Dot catches the first drip in a teacup. The second is a herring. The third is a whole school of them. “Late for swimming lessons!” squeaks the smallest. Outside, the harbour is dry as dust. Overhead, waves crash against the attic door.',
      tasks: [
        pick('meaning', 'What is a school of herring?', 'A group of fish', 'A school building', 'A swimming teacher', 'What fell into the room?', 'School is a word for a group of fish.'),
        pick('meaning', 'Why is the swimming lesson funny here?', 'School has two meanings.', 'Dot is a teacher.', 'Teacups are usually wet.', 'Think of a group of fish and a place to learn.', 'The fish form a school and act like pupils on their way to class.'),
        pick('read', 'Which pair of clues best suggests the sea has moved?', 'The dry harbour and the waves upstairs', 'The teacup and the squeak', 'The first and second drips alone', 'Compare where water belongs with where it is heard.', 'Together the two clues suggest a change of place.'),
        pick('edit', 'What does the sequence drip, herring, school do?', 'It builds an increasingly absurd surprise.', 'It lists objects from largest to smallest.', 'It tells us exactly who caused the flood.', 'Imagine catching each thing in one cup.', 'The scale grows from ordinary to impossible in three beats.'),
      ],
      reveal: 'The stairs roll under your feet. Above the hatch floats a huge whale in a swimming cap six sizes too small.',
    },
    {
      text: 'HUM is stitched on the cap. Every time Hum breathes out, another piece of the harbour shoots upstairs. Dot fishes a damp note from his ear. “Read it for me,” he mouths. “My glasses are somewhere under the Pacific.”',
      tasks: [
        sound('I … the ferry before the tide came in. Use tied or tide.', 'tied', 'tide', 'What did the writer do with a rope?', 'Tied is the past of tie. The tide is the rising and falling sea.'),
        local('The … is empty. Choose the New Zealand spelling, harbor or harbour.', 'harbour', 'harbor', 'Use the ending in colour.', 'New Zealand English uses harbour with a u.'),
        write('marks', 'The cap belongs to Hum. Add the apostrophe. Hums cap is tiny.', 'Hum’s cap is tiny.', 'One owner. Mark where his name ends.', 'Apostrophe and s show that Hum owns the cap.'),
        pick('marks', 'Which line asks Hum to stop swallowing?', 'Please stop swallowing, Hum!', 'Please stop swallowing Hum!', 'Please, stop swallowing Hum!', 'Is Hum the one listening or the one being swallowed?', 'A comma before the name shows that Hum is the listener.'),
      ],
      reveal: 'The rest of the note reads “Is anybody in there?” A tiny voice replies from inside Hum. “Yes! Could you please stop swallowing?”',
    },
    {
      text: 'A lighthouse keeper sits on a cork behind a strip of whalebone. “Hum heard the flood bell. He thought our island was sinking, so he blew the sea upstairs to save us.” A frayed cord runs from the bell into the dark.',
      tasks: [
        pick('class', 'Which word describes the cord?', 'frayed', 'runs', 'dark', 'Look just before cord.', 'Frayed is an adjective telling us the cord is worn.'),
        pick('syntax', 'Which word signals the result in the keeper’s explanation?', 'so', 'our', 'was', 'Find the link before Hum’s action.', 'So connects what Hum thought to what he did.'),
        write('verb', 'The sea was … upstairs. Use blow.', 'blown', 'Complete the passive verb after was.', 'Was blown puts the sea first, although Hum did the blowing.'),
        pick('source', 'Which part of the account is hardest for the keeper to observe directly?', 'What Hum thought', 'Where the cork is', 'The cord on the bell', 'Can you see another creature’s thoughts?', 'The keeper may infer a motive. Only Hum can confirm what he thought.'),
      ],
      reveal: 'The keeper climbs along the cord. Far below, an old gumboot in the harbour hops each time Hum hiccups.',
    },
    {
      text: 'Dot’s log says the bell rang at low tide. The keeper’s sign says “Sound the alarm only at high tide.” In the boot a little crab is tugging at the cord. Her claw is caught in a knot!',
      tasks: [
        pick('read', 'What has trapped the crab?', 'A knot in the cord', 'The keeper’s sign', 'A teacup', 'Look at her claw.', 'The knot holds her claw as she tries to pull free.'),
        pick('source', 'Which two details make the alarm surprising?', 'Low tide in the log and high tide on the sign', 'A boot and a cup', 'A cork and a cap', 'Compare the actual tide with the rule.', 'The recorded tide does not meet the condition on the sign.'),
        pick('source', 'Which explanation fits the log, the sign and the trapped claw?', 'The crab rang the bell by accident.', 'The keeper planned a drill at high tide.', 'There was no bell.', 'One clue explains why a rule was broken.', 'The crab could pull the cord at low tide without meaning to raise an alarm.'),
        pick('edit', 'Choose the most accurate report for the harbour office.', 'The bell rang at low tide, apparently when a trapped crab pulled the cord.', 'The crab deliberately flooded the island.', 'The bell proves there was a flood.', 'Distinguish observations from a likely explanation.', 'Apparently signals that the cause is inferred from evidence.'),
      ],
      reveal: 'You loosen the knot. The bell falls quiet. But Hum is so shaken that he has forgotten how to get downstairs.',
    },
    {
      text: 'A pocket of air opens between two waves. Inside stands a wooden door with a tiny letterbox. The eighth tick comes from the other side. The current has scrambled the instructions.',
      tasks: [
        build(['Tap', 'the door', 'twice.'], 'Start with the command.', 'Tap gives the action and twice tells you how often.'),
        build(['Before you dive,', 'take', 'a deep breath.'], 'Put the time clause first.', 'The instruction tells you what to do before diving.'),
        build(['The door', 'that faces the reef', 'opens', 'at low tide.'], 'Keep the clue about the reef next to the door.', 'The relative clause identifies the right door.'),
        build(['Should the water rise,', 'hold', 'the little shell', 'to your ear.'], 'Start with the condition. What must you hold?', 'Should the water rise means if the water rises.'),
      ],
      reveal: 'Behind the door is a bed of sea foam. Just for a moment you see the prints of two tiny boots with roots for toes.',
    },
  ],
  endings: [
    { label: 'Whistle down the rail', text: 'You whistle into the handrail. Hum follows the sound nose first. The sea pours down one step at a time. The herring earn their swimming badges. Dot earns a very wet staircase.', gift: 'Hum whistles through a bit of brass handrail.' },
    { label: 'Build steps of light', text: 'Each patch of light turns into a step. Hum slides down on his tummy. Dot catches the moon in her cup just in time and tips it back into the sky.', gift: 'Hum brings a glowing drop in a teacup.' },
    { label: 'Fold the sea into a song', text: 'By the chorus the sea is as small as a tear. Hum carries it outside on his nose. One sneeze fills the harbour. And the mayor’s shoes.', gift: 'Hum sneezes a wave that splashes in time to the music.' },
  ],
  tell: 'Tell a friend why the alarm rang. Ask them to retell the rescue. Which clue would you add to make the explanation clearer?',
};
