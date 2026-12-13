import { pick } from '../items.js';
import { at } from './standards.js';

const word = (...args) => pick('meaning', ...args);
const image = (...args) => at('L5', word(...args));
const read = (...args) => pick('read', ...args);
const evidence = (...args) => pick('source', ...args);

export const texts = [
  [
    word('My boots sank into the soft bank beside the river. What is a bank here?', 'Land at the water’s edge', 'A place to save money', 'A tall cloud', 'Which word locates the boots?', 'River tells us which bank the writer means.'),
    word('The owl reread the map. What did he do?', 'Read it again', 'Tore it up', 'Wrote it', 'Look at re.', 'Re means again in reread.'),
    word('The seal was fearless. How did she feel?', 'Unafraid', 'Terrified', 'Sleepy', 'Less can mean without.', 'Fearless means without fear.'),
    image('The sand felt like hot toast. What sense links the two?', 'Touch', 'Hearing', 'Sight alone', 'Look at felt and hot.', 'The comparison helps us feel the heat.'),
    read('Pip took an umbrella and wrapped the mail in plastic. What does he expect?', 'Rain', 'An eclipse', 'A parade of mice', 'Why cover paper?', 'Both actions protect against water.'),
    read('The door was tiny. Even the mouse had to crawl. What tells you how small it was?', 'The mouse had to crawl.', 'The mouse could sing.', 'The door was green.', 'Look for a size comparison.', 'Even a small animal had trouble fitting.'),
    read('Dot carried a cake. Everyone crouched behind a chair. What might be about to happen?', 'A surprise party', 'A spelling test', 'A boat repair', 'Link the cake and the hiding.', 'A cake and hidden guests suggest a celebration.'),
    read('A wet trail led from the empty fishbowl to a boot. A bubble rose from the toe. Where should Pip look?', 'Inside the boot', 'On a shelf', 'Outside the window', 'Follow the wet trail.', 'The trail and the bubble point to the same spot.'),
    at('RI6', evidence('Who gives a firsthand report of the race?', 'I watched the race from the pier.', 'Dot told me who won.', 'A flyer says who won.', 'Who was actually there?', 'The watcher saw it happen.')),
    at('RI9', evidence('A sign says “Meet at noon.” A map marks the meeting spot at the barn. Where and when?', 'At the barn at noon', 'At the barn at dawn', 'On the pier at noon', 'Take a detail from each source.', 'The sign gives the time and the map gives the place.')),
    evidence('A note says the ramp is unsafe. Which fact supports it?', 'A board is missing.', 'It is blue.', 'It faces east.', 'Look for a hazard.', 'A gap can catch a wheel.'),
    at('RI6', evidence('A witness writes “I heard a crash.” A reporter writes “Mia heard a crash.” What matches?', 'The sound', 'The cause', 'The time', 'Which detail appears twice?', 'Both mention the crash. Neither explains it.')),
  ], [
    word('The moth is nocturnal. It rests by day and flies at night. What does nocturnal mean?', 'Active at night', 'Unable to fly', 'Always cold', 'Use the second sentence.', 'The moth flies when it is dark.'),
    word('A telescope lets us see distant stars. What does tele mean?', 'Far', 'Bright', 'Small', 'Think of a telephone call.', 'Tele points to distance.'),
    image('“The moon is a silver coin.” Which qualities are shared?', 'Round and shiny', 'Wet and heavy', 'Square and soft', 'Picture both objects.', 'The metaphor connects shape and light.'),
    image('Pip spilled the beans about the surprise. What did he do?', 'Revealed the secret', 'Ordered dinner', 'Saved the day', 'This is an idiom about a secret.', 'Spilling the beans means telling what was hidden.'),
    at('RL6', read('“My first flight was a triumph. I missed only two trees!” How does the bird see the flight?', 'As a success', 'As a disaster', 'As a secret', 'Which word gives a judgment?', 'Triumph shows pride in a very bumpy start.')),
    at('RL6', read('“From under the rug I saw six pairs of shoes.” What can the narrator report directly?', 'The shoes', 'Everyone’s expressions', 'Plans inside their heads', 'Consider the viewing angle.', 'The rug limits the view.')),
    read('The baker shut the shop early and left warm loaves outside the shelter. What does that suggest?', 'The baker wanted to help.', 'The baker had no bread.', 'The baker feared flour.', 'Think about the destination.', 'The gift suggests concern for other people.'),
    at('RL6', read('“I counted the seconds until my turn. Each one took a year.” What shapes this description?', 'Impatience', 'A broken calendar', 'A love of waiting', 'Seconds only feel this long.', 'The narrator exaggerates how slowly time passes.')),
    evidence('A ranger says nests need quiet. Which detail supports the claim?', 'Birds fled when horns sounded.', 'Nests contain twigs.', 'The ranger owns a hat.', 'Look for a response to noise.', 'The birds leave when the horns sound.'),
    at('RI6', evidence('A runner calls the hill endless. A spectator calls it short. On what do they differ?', 'How long the hill seemed', 'Which sport they saw', 'Who won', 'Compare the two describing words.', 'Effort may affect how distance feels.')),
    at('RI1', evidence('The log reads “Four seals surfaced at noon.” Which paraphrase is accurate?', 'At midday, four seals came up.', 'Four seals left at dusk.', 'A dozen seals slept.', 'Keep the number, time, and action.', 'Noon and midday name the same time.')),
    evidence('A guide says the bridge is popular. Which record is most useful?', 'Daily crossing counts', 'A list of paint colors', 'The length of one board', 'Popularity involves people using it.', 'Crossing counts show how often people use it.'),
  ], [
    word('The captain gave a brief reply of just two words. What does brief mean?', 'Short', 'Angry', 'Musical', 'Use the word count.', 'Two words make a short reply.'),
    word('A portable clock fits in a pocket. What does port suggest in portable?', 'Carry', 'Water', 'Time', 'Think of transport.', 'The root relates to carrying.'),
    image('A compass guides a sailor as a map guides a …', 'hiker', 'mountain', 'path', 'Match a tool to its user.', 'A hiker uses a map to navigate.'),
    image('The door groaned a warning. What does the personification suggest?', 'Danger ahead', 'A joyful welcome', 'Complete silence', 'Imagine a person making that sound.', 'The strained sound builds unease.'),
    read('The guest knew the password but knocked on the broom closet. What does this suggest?', 'The guest may be new here.', 'The guest built the house.', 'The closet was locked.', 'Separate knowledge of words from knowledge of rooms.', 'Choosing the wrong door suggests unfamiliarity.'),
    read('May hid a yellow feather. Later she said she had never seen a canary. What weakens her story?', 'She hid the feather.', 'Her name is May.', 'The bird is small.', 'Which action seems secretive?', 'Hiding a possible clue raises a question without proving guilt.'),
    at('RL6', read('“I knew the plan was brilliant. The crew kept asking for a second opinion.” Whose judgment is directly stated?', 'The narrator’s', 'A doctor’s', 'Every sailor’s', 'Who says brilliant?', 'The narrator praises the plan while the crew shows doubt.')),
    read('Three clean plates lay beside one untouched bowl. Four chairs were still warm. What is likely?', 'One diner skipped the soup.', 'Nobody sat down.', 'All four bowls were empty.', 'Match seats to dishes.', 'Warm chairs suggest four diners. One meal remains.'),
    evidence('A shop promises its lamp lasts longest. Only its own lamp was tested. What is missing?', 'Results for other lamps', 'The shop’s address', 'The tester’s favorite color', 'Longest requires a comparison.', 'One result cannot establish a winner.'),
    at('RI6', evidence('“Buy a ticket today for the best view in town!” What is the writer’s main purpose?', 'Persuade visitors to buy', 'Explain how lenses work', 'List a timetable', 'Look at the command.', 'Buy urges action. Best adds praise.')),
    evidence('A log records ice on the path at dawn. Which claim has support?', 'Ice was present at dawn.', 'The path stayed icy all day.', 'It never gets warm here.', 'Limit the claim to the observation.', 'One time point tells us little about the rest of the day.'),
    at('RI9', evidence('A diary describes fear on a stormy crossing. A chart lists wind speeds. How do they differ?', 'Experience versus measurement', 'Two identical views', 'Two weather forecasts', 'What kind of information can each give?', 'Feelings and recorded speeds answer different questions.')),
  ], [
    word('An inscription was carved on the gate. Which idea is in the root script?', 'Writing', 'Metal', 'Opening', 'Think of a manuscript.', 'Script points to something written.'),
    image('Which description makes a small house sound welcoming?', 'cozy', 'cramped', 'stuffy', 'Consider the feeling each word creates.', 'Cozy suggests comfort in a small space.'),
    word('An impartial judge gave both teams equal time. What does impartial mean?', 'Fair to both sides', 'Unable to decide', 'In a hurry', 'Notice equal time.', 'The judge shows no preference.'),
    image('What does “the last leaf clung like a climber” stress?', 'Determination', 'Speed', 'Carelessness', 'Picture fingers gripping a ledge.', 'Both hold on against a force.'),
    read('Pip brought two cups to an empty pier. At each horn he stood up. What is likely?', 'He expects someone.', 'He hates boats.', 'He plans to swim.', 'Use both the cups and his reaction.', 'A spare cup and attention to arrivals suggest a meeting.'),
    read('The dog ignored every guest but wagged at the masked baker. Flour dusted the dog’s nose. What connects them?', 'The familiar bakery smell', 'The color of the mask', 'The size of the room', 'Link the job with the nose.', 'Flour and a greeting suggest recognition by smell.'),
    read('The clock stopped at six. Every candle went out. A draft lifted the note. Which detail best explains the darkness?', 'The moving air', 'The time alone', 'The words on the note', 'What can extinguish flames?', 'The lifted note reveals a draft that could blow out candles.'),
    read('“Go ahead,” she said. Her hand stayed on the latch. Her elbow blocked the door. What do the actions suggest?', 'Reluctance', 'Hunger', 'Amusement', 'Compare words with posture.', 'Her movements resist the invitation she offers.'),
    evidence('A survey of the chess club concludes every student loves chess. What is the flaw?', 'The group is biased.', 'Chess needs a board.', 'The question has words.', 'Who was left out?', 'Club members may differ from the whole school.'),
    evidence('A writer argues for longer library hours. Which evidence is relevant?', 'Students arrive after closing.', 'Shelves are brown.', 'Books use paper.', 'Link the fact to access.', 'Late arrivals could benefit from longer hours.'),
    at('RI9', evidence('A town report lists jobs from a new dock. A wildlife group counts lost nests. How do they frame it?', 'Economic benefits and habitat loss', 'Two lists of jobs', 'Two opinions on prices', 'Identify what each group counts.', 'The same project receives two different emphases.')),
    evidence('After I bought new socks, we won a game. Why doubt the socks caused the win?', 'Timing alone cannot prove cause.', 'Socks come in pairs.', 'The game had a winner.', 'What else changed?', 'Practice and other factors could explain the result.'),
  ], [
    image('“Perfect weather,” said Pip as hail punched through the picnic pie. What is the effect?', 'Verbal irony', 'Literal praise', 'A weather forecast', 'Compare the praise and the damage.', 'The situation reverses the apparent praise.'),
    image('Which word suggests watchfulness without implying fear?', 'vigilant', 'panicked', 'terrified', 'Choose attentive rather than alarmed.', 'Vigilant stresses alert attention.'),
    word('The reporter retracted a claim, publicly taking it back. What does retract mean?', 'Withdraw', 'Repeat', 'Emphasize', 'Use the phrase after the comma.', 'Taking the claim back explains retracting it.'),
    word('What does the root shared by audible and audience suggest?', 'Hearing', 'Sight', 'Touch', 'Imagine a listening crowd.', 'An audible voice can be heard.'),
    at('RL6', read('We see the key in Pip’s hat. Pip hires a detective to search the ocean. Why is it funny?', 'Readers know what Pip does not.', 'Detectives never sail.', 'The key can swim.', 'Compare who knows where the key is.', 'The knowledge gap makes the huge search comic.')),
    read('A sailor claims to be fearless. Which detail most directly challenges that claim?', 'His hands shake when thunder rolls.', 'His coat has two buttons.', 'He stands near the wheel.', 'Look for a physical reaction.', 'Trembling at thunder is evidence of possible fear.'),
    read('Mia returns a lost coin unseen. Which detail most strongly supports honesty without a reward?', 'She slips away before anyone sees her.', 'The coin is silver.', 'Her sleeve is blue.', 'Could she expect public praise?', 'Leaving unseen removes the prospect of recognition.'),
    at('RL6', read('The audience sees a loose wheel. The driver promises a smooth ride. What creates suspense?', 'We anticipate trouble he cannot see.', 'We know the trip is over.', 'He has already fixed it.', 'What information is hidden from him?', 'The dramatic irony makes us anticipate a breakdown.')),
    at('RI9', evidence('A paper reports 20 Monday visitors. A log shows 20 for the week, including six on Tuesday. What needs checking?', 'The time span counted', 'The unit of money', 'The reporter’s age', 'The totals match. Check the labels.', 'The same number may describe different intervals.')),
    evidence('A claim about clean water cites one sample from one beach. Which conclusion fits?', 'Only that sample was checked.', 'All beaches are clean.', 'The bay is always safe.', 'Identify the scope of the evidence.', 'One location and time cannot establish a universal claim.'),
    evidence('A reviewer argues a novel is inaccurate because its cover is ugly. What is the problem?', 'The evidence is irrelevant.', 'The review lacks a price.', 'The cover has no pages.', 'Does appearance test accuracy?', 'Aesthetic judgment cannot verify the facts.'),
    at('RI9', evidence('Two guides agree that a trail is two miles long. One calls it easy and the other difficult. Where do they disagree?', 'In their judgments of difficulty', 'In the measured distance', 'In the units used', 'Separate fact from evaluation.', 'The guides interpret the same distance differently.')),
  ],
];
