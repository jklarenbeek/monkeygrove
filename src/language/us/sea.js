import { pick, write } from '../items.js';
import { local, build } from '../en/tasks.js';
import { at } from './standards.js';

export const sea = {
  title: 'The Sea in the Attic',
  hook: 'The harbor is dry. Something upstairs just asked for a bigger towel.',
  gates: ['Dot’s ferry or the clock tower', 'The wood or your island tune'],
  pages: [
    {
      text: 'Dot sets a bucket under a leak. Plink. A drop. Plunk. A fish. Then an entire school of herring pours through the ceiling. The smallest carries a hall pass. Through the window you see the ferry resting on bare sand.',
      tasks: [
        local('Spell the US word for the place where Dot keeps the ferry. Start with har.', 'harbor', 'harbour', 'End in or.', 'The ferry rests on the dry harbor floor.'),
        at('L5', pick('meaning', 'Why is a hall pass funny here?', 'A school can be fish or students.', 'A bucket is a classroom.', 'Herring never swim.', 'Look at the word before herring.', 'The pass makes the fish seem like students.')),
        pick('read', 'Which detail outside suggests where the leak came from?', 'The ferry rests on bare sand.', 'Dot owns a bucket.', 'A fish has a pass.', 'What is missing from below?', 'The missing water outside may be falling inside.'),
        pick('read', 'What does the order drop, fish, school do?', 'It makes each surprise bigger.', 'It lists objects by color.', 'It slows the leak.', 'Compare the size of each arrival.', 'The growing scale turns a leak into a flood.'),
        at('RL4', pick('read', 'How do “Plink” and “Plunk” prepare us for the fish?', 'The heavier sound hints at a heavier arrival.', 'They explain why the harbor dried.', 'They tell us who speaks.', 'Say both words aloud.', 'The change in sound signals a change in what is falling.')),
      ],
      reveal: '“No running in the hallway!” calls a voice upstairs. A wave tiptoes past.',
    },
    {
      text: 'A whale in a yellow swim cap is wedged between the rafters. HUM is stitched across his forehead. Every time he sneezes, the water rises another inch. He holds out a soaked note. “Could you read it? My glasses are at the bottom of the ocean. Wherever that is now.”',
      tasks: [
        write('spell', 'One shelf, two … above the whale.', 'shelves', 'Change the final f before adding es.', 'Shelves is the plural of shelf.'),
        write('spell', 'Add ing to sneeze.', 'sneezing', 'Drop just the final e.', 'Sneeze loses the silent e before ing.'),
        pick('syntax', 'Which version clearly gives Hum the cap?', 'Wearing a cap, Hum waved at Dot.', 'Wearing a cap, Dot waved at Hum.', 'Dot waved at Hum with a cap.', 'Check the subject after the comma.', 'The opening phrase attaches directly to Hum.'),
        write('marks', 'Add a comma between equal adjectives. A huge gentle whale sneezed.', 'A huge, gentle whale sneezed.', 'Can the qualities trade places?', 'Both adjectives describe the whale equally.'),
        write('verb', 'Make a formal wish. Hum wishes his glasses … closer. Use be.', 'were', 'The glasses are far away.', 'Were expresses the distance Hum wishes he could change.'),
      ],
      reveal: 'The note says “In case of flood, move valuables upstairs.” Hum saved the most valuable thing he knew. The whole Atlantic.',
    },
    {
      text: '“Why did you think there was a flood?” Dot asks. “The alarm bell rang,” says Hum. A lighthouse keeper floats out of his ear on a cork. “I heard it too.” A bell rope disappears through a hole in the floor.',
      tasks: [
        pick('read', 'What did both witnesses hear?', 'A bell', 'A foghorn', 'A train', 'What does the keeper agree with?', 'The keeper confirms hearing the alarm.'),
        pick('read', 'Which claim goes beyond what both witnesses say?', 'The island was flooding.', 'Hum heard a bell.', 'The keeper heard it too.', 'Hearing an alarm is one kind of evidence.', 'The sound alone cannot prove that water was rising.'),
        pick('read', 'What should Dot follow to trace the cause?', 'The rope', 'The lettering on the cap', 'The cork', 'Look for a physical link to the alarm.', 'The rope could reveal what rang the bell.'),
        pick('edit', 'Revise “He asked him about the bell.” The keeper was asking Hum.', 'The keeper asked Hum about the bell.', 'He asked him about it.', 'Hum asked the keeper about the bell.', 'Name both characters and keep their roles.', 'The names make this version of the sentence unambiguous.'),
        pick('read', 'What is the strongest conclusion supported by the second witness?', 'The sound was probably real.', 'A flood had reached the roof.', 'Someone deliberately rang the alarm.', 'Check exactly what the keeper confirms.', 'An independent listener supports the sound, leaving its cause open.'),
      ],
      reveal: 'The rope twitches. Deep below, a single yellow rain boot takes a step.',
    },
    {
      text: 'Dot’s tide chart says “Low tide at noon.” The bell instructions say “Ring only when water reaches the red line.” It is noon. The red line is dry. In the boot, a tiny crab struggles with the rope. Each time she pulls, the bell rings.',
      tasks: [
        pick('read', 'What makes the bell ring now?', 'The crab pulls the rope.', 'Water hits the line.', 'Hum reads a chart.', 'Look inside the boot.', 'Each pull is followed by a ring.'),
        pick('read', 'Which detail shows why Dot needs to help the crab?', 'She is tangled in the rope.', 'She owns a chart.', 'She can swim.', 'What is the crab struggling with?', 'The rope is trapping her and sounding the alarm.'),
        pick('read', 'Which detail most directly shows that the rule for ringing has not been met?', 'The red line is dry.', 'The boot is yellow.', 'The crab is small.', 'Compare the rule with what you see.', 'The rule depends on water reaching the line.'),
        pick('read', 'Which two details make the best case for an accidental alarm?', 'A dry line and a struggling crab', 'A yellow boot and a clock', 'A tiny claw and a chart title', 'Find one clue about the water and one about the rope.', 'No water reaches the trigger, and the trapped crab pulls the rope.'),
        at('RL6', pick('read', 'Hum still thinks he saved the town. What creates dramatic irony?', 'We have seen the cause of the alarm.', 'We know how to read a clock.', 'Hum wears a cap.', 'Which discovery has Hum missed?', 'We know about the crab while Hum still acts on a flood warning.')),
      ],
      reveal: 'You untie the crab. The last ring fades into an eighth tick. Hum looks down the stairs. “I can’t go down backward. I get seasick.”',
    },
    {
      text: 'A little door opens in a bubble. A card inside reads “How to get an ocean downstairs.” A hungry clam has nibbled the instructions into strips.',
      tasks: [
        build(['Push', 'the blue button', 'beside the door.'], 'Start with the command.', 'The last phrase locates the button.'),
        build(['After the foam settles,', 'open', 'the drain.'], 'Put the time clause first.', 'The comma closes the opening clause.'),
        build(['Holding the rail,', 'guide Hum', 'to the stairs.'], 'Begin with the person’s action.', 'The implied subject you holds the rail and guides Hum.'),
        build(['Before you let go,', 'check that', 'your feet are dry.'], 'Speak directly to one reader.', 'You and your keep the same point of view.'),
        build(['If the sea were smaller,', 'we could carry it', 'in a cup.'], 'Begin with the imaginary condition.', 'The condition changes an impossible task into a possibility.'),
      ],
      reveal: 'On the back of the card is a drawing of a room with three front doors. One has a root for a handle.',
    },
  ],
  endings: [
    { label: 'Make a waterslide', text: 'Dot waxes the stairs. Hum rides down on his belly. The Atlantic follows. The last herring hands in its hall pass exactly one tide late.', gift: 'Hum slides in with a tiny yellow rain boot.' },
    { label: 'Lend Hum a moonbeam', text: 'Hum catches the beam in his teeth. The moon reels him out the window like a kite, trailing six hundred miles of glittering sea.', gift: 'Hum brings a drop of moonlight in a cup.' },
    { label: 'Hum the ocean home', text: 'You sing a low note. The sea folds itself into a single blue bead. Hum sneezes it into the harbor. Boston gets a free car wash.', gift: 'Hum brings a blue bead that rolls to the beat.' },
  ],
  tell: 'Write a clearer flood notice for Hum. Give one way to check the water and one reason to check it before moving an ocean.',
};
