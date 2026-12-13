import { pick, write } from '../items.js';
import { local, sound } from '../en/tasks.js';
import { at } from './standards.js';

const spell = (...args) => write('spell', ...args);
const verb = (...args) => write('verb', ...args);
const mark = (...args) => write('marks', ...args);
const choose = (...args) => pick('marks', ...args);

export const mechanics = [
  [
    local('Red is my favorite … . Use the US spelling of the word for a shade.', 'color', 'colour', 'It ends in or.', 'In US English, red and blue are colors.'),
    at('L1', sound('The crabs found … hats. Use there or their.', 'their', 'there', 'Who owns the hats?', 'Their shows that the hats belong to the crabs.')),
    spell('One berry, two …', 'berries', 'Look at the letter before y.', 'After a consonant, change y to i and add es.'),
    spell('Add ing to hop. The boat is …', 'hopping', 'Keep the vowel short.', 'Double p before ing. Hop becomes hopping.'),
    verb('At this very moment I … a kite. Use fly with am.', 'am flying', 'Keep the y before ing.', 'Am flying shows an action in progress.'),
    verb('At noon yesterday they … . Use were and dance.', 'were dancing', 'Drop the silent e.', 'Were dancing puts the ongoing action in the past.'),
    pick('verb', 'The sky is gray. Which word shows only a possibility? It … rain.', 'might', 'must', 'did', 'We are unsure.', 'Might leaves room for sunshine.'),
    verb('At this time tomorrow Dot … . Use will be and sail.', 'will be sailing', 'Include all three words.', 'Will be sailing puts us in the middle of a future trip.'),
    choose('Which line quotes Pip correctly?', 'Pip said, “Duck!”', 'Pip said “Duck”!', '“Pip said, Duck!”', 'Only one word was spoken. Look for its punctuation.', 'The comma introduces the words. The exclamation point belongs inside.'),
    mark('Add a comma. I jumped but the boat stayed.', 'I jumped, but the boat stayed.', 'Find where two complete thoughts meet.', 'But joins two independent clauses.'),
    mark('Fix the capitals. we sailed to boston.', 'We sailed to Boston.', 'Find the first word and the city.', 'A sentence and a city name start with capital letters.'),
    choose('Which line ends the quoted statement correctly?', '“The hat is alive,” I said.', '“The hat is alive”, I said.', '“The hat is alive.” I said.', 'The speaker tag finishes the sentence.', 'The comma goes inside the closing quotation mark.'),
  ], [
    local('Write the US spelling for a safe place where ships dock. It starts with har.', 'harbor', 'harbour', 'End with bor.', 'Harbor has six letters in US English.'),
    spell('Add able to rely.', 'reliable', 'The y follows a consonant.', 'Change y to i before able.'),
    spell('Form a noun ending in tion from create.', 'creation', 'The t is already there.', 'Drop the final e and add ion.'),
    spell('Change happy to a noun ending in ness.', 'happiness', 'Look at the y before adding the ending.', 'Happiness keeps the double p and changes y to i.'),
    verb('When I arrived, the last boat … . Use the past perfect of leave.', 'had left', 'Use had and a form of leave.', 'Had left places the departure before my arrival.'),
    verb('We … here since April. Use the present perfect of live.', 'have lived', 'Begin with have.', 'Have lived connects April to the present.'),
    verb('By noon tomorrow she … three flags. Use the future perfect of sew with sewn.', 'will have sewn', 'Start with will have.', 'The sewing will be complete by a future time.'),
    pick('verb', 'No one saw the thief. Report the theft without naming one.', 'The map was stolen.', 'Pip stole the map.', 'Pip will steal the map.', 'Make the map the subject.', 'Passive voice lets us report what happened without guessing who did it.'),
    mark('Greet the captain by name. Add one comma. Hello Dot!', 'Hello, Dot!', 'Separate the name of the listener.', 'The comma shows direct address.'),
    mark('Add the opening comma. After the last bell we rowed home.', 'After the last bell, we rowed home.', 'Where does the time phrase end?', 'The opening phrase ends at bell.'),
    choose('Which line lists three separate snacks?', 'Bring rolls, nuts, and pears.', 'Bring rolls nuts and pears.', 'Bring, rolls nuts, and pears.', 'Separate the first two foods.', 'The commas show where each snack ends.'),
    mark('Add the comma before the tag question. You saw it didn’t you?', 'You saw it, didn’t you?', 'The short question checks the statement.', 'A comma separates the tag from the main clause.'),
  ], [
    local('Write the usual US spelling for the middle of a circle. Start with cen.', 'center', 'centre', 'Put e before the final r.', 'The US spelling ends in ter.'),
    spell('Write the noun formed by adding ment to achieve.', 'achievement', 'Ment starts with a consonant.', 'Keep the e in achieve before ment.'),
    pick('spell', 'Which pair gives two accepted US spellings of the same pastry?', 'donut and doughnut', 'dounut and donutt', 'doughnot and dohnut', 'One spelling keeps the whole word dough.', 'Donut and doughnut are both accepted. Use one style consistently.'),
    spell('Write the opposite of regular using the prefix ir.', 'irregular', 'Keep the first letter of regular.', 'The prefix and the base each supply an r.'),
    verb('While the crew was waiting, the bell … once. Use the simple past of ring.', 'rang', 'A single event interrupts a longer one.', 'Rang marks a completed event in the time clause’s setting.'),
    verb('The boxes that hold the flute … wet. Use the present of be.', 'are', 'Find the head of the subject.', 'The plural boxes control are.'),
    verb('Neither of the sailors … the key. Use the simple present of have in formal writing.', 'has', 'Treat neither as singular here.', 'The verb agrees with neither.'),
    verb('The crab, along with two friends, … daily. Use the present of practice.', 'practices', 'One crab is the subject.', 'The inserted phrase leaves the singular subject unchanged.'),
    mark('Use two commas for the extra fact. Pip our only mole waved.', 'Pip, our only mole, waved.', 'The sentence still works without the description.', 'The commas frame another name for Pip.'),
    mark('Put blue in parentheses. My hat blue just sneezed.', 'My hat (blue) just sneezed.', 'Enclose only the color.', 'Parentheses mark a detail you can skip.'),
    choose('Which sentence sets off a side note with two dashes?', 'Our raft—if it floats—will win.', 'Our raft—if it floats will—win.', 'Our raft if—it floats—will win.', 'Remove the words between the dashes.', 'Our raft will win still makes sense.'),
    choose('Which line treats the name as extra information?', 'My only aunt, Dot, sings.', 'My only aunt Dot, sings.', 'My only aunt, Dot sings.', 'Find both edges of the name.', 'The pair of commas makes Dot a removable detail.'),
  ], [
    local('Use the usual US spelling for the person who lives next door. Begin with neigh.', 'neighbor', 'neighbour', 'Keep eigh and end with bor.', 'Neighbor keeps the silent gh.'),
    spell('Add a prefix meaning not to legal. Use il.', 'illegal', 'Do not drop either l.', 'Il and legal meet at the two l’s.'),
    spell('Write the noun ending in ence from different.', 'difference', 'Replace the last t with ce.', 'Different and difference share differen.'),
    spell('Form an adjective with ous from mystery.', 'mysterious', 'Change the final y.', 'The base becomes mysteri before ous.'),
    verb('When the dam broke, we … the town already. Use the past perfect of warn.', 'had warned', 'The warning came first.', 'Had warned makes the earlier event clear.'),
    verb('By the time you read this, I … . Use the future perfect of go.', 'will have gone', 'The journey will be complete.', 'Will have gone anticipates a completed departure.'),
    verb('The tide … while we were asleep last night. Use the simple past of rise.', 'rose', 'One change happened during a longer event.', 'Rose fits the past setting. Risen needs a helper here.'),
    verb('We … since the search began. Use the present perfect progressive of wait.', 'have been waiting', 'Have plus been plus the ing form.', 'The waiting started earlier and continues.'),
    mark('Separate the equal descriptions. A cold windy night fell.', 'A cold, windy night fell.', 'Try cold and windy.', 'Either adjective can come first.'),
    mark('Add one comma. A brave patient fox kept watch.', 'A brave, patient fox kept watch.', 'Both qualities describe the fox equally.', 'Patient and brave can trade places.'),
    choose('Which line correctly keeps a material next to the noun?', 'a heavy steel door', 'a heavy, steel door', 'a heavy steel, door', 'Would you say steel and heavy door?', 'Steel tells the kind of door. Heavy describes that unit.'),
    choose('Which comma separates two equal qualities?', 'a narrow, slippery trail', 'a narrow wooden, trail', 'a narrow, wooden trail', 'Test with and between the words.', 'Narrow and slippery both describe the trail independently.'),
  ], [
    local('Use standard US spelling for the noun meaning protection against attack. Begin with defen.', 'defense', 'defence', 'The ending sounds like a soft s.', 'US defense ends in se.'),
    spell('Write the noun meaning a chance to act. Unscramble the parts ty / oppor / tuni.', 'opportunity', 'Start with the double p part.', 'Join oppor, tuni, and ty.'),
    spell('Add un to necessary.', 'unnecessary', 'Count letters on either side of the join.', 'Two n’s meet. Necessary has one c and two s’s.'),
    spell('Change conclude into a noun ending in sion.', 'conclusion', 'Keep conclu.', 'The last consonant changes in conclusion.'),
    verb('If I … the keeper, I would confess. Use the formal subjunctive of be.', 'were', 'Imagine a situation contrary to fact.', 'Were marks a hypothetical role.'),
    verb('The board insists that he … present. Use the subjunctive of be.', 'be', 'Use the base form.', 'A demand can take the subjunctive be.'),
    verb('Make this passive. Fog hid the ship. The ship … by fog.', 'was hidden', 'Keep the past tense. Use a past participle.', 'Was hidden makes the ship the subject.'),
    pick('verb', 'Which instruction uses the imperative mood?', 'Fasten the rope.', 'You fastened the rope.', 'Did you fasten it?', 'A command can leave out you.', 'Fasten addresses the reader directly.'),
    choose('Which mark shows a sudden interruption in dialogue?', '“But I was—”', '“But I was?”', '“But I was.”', 'The speaker was cut off.', 'The dash signals an abrupt break.'),
    choose('Shorten “We saw three small red lights” by omitting three small.', '“We saw … red lights”', '“We … three red lights”', '“We saw three … lights”', 'Keep every word outside the gap.', 'The ellipsis marks exactly the two missing words.'),
    choose('Which version suggests a voice trailing away?', '“Perhaps tomorrow…”', '“Perhaps tomorrow!”', '“Perhaps tomorrow?”', 'The sound slowly fades.', 'The ellipsis stretches the pause.'),
    mark('Use a comma for the opening pause. Well I never!', 'Well, I never!', 'Separate the opening interjection.', 'The pause lets the surprise register.'),
  ],
];
