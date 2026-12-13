import { pick, write } from '../items.js';
import { build, local } from '../en/tasks.js';
import { GB } from '../curricula.js';

// Teacher-facing bands (3–4 and 5–6) follow the English programmes of
// study. The exact sequence within each band is a game design choice.
const intent = {
  spell: ['Distinguish homophones', 'Add prefixes and suffixes', 'Choose endings and silent letters', 'Check commonly confused words'],
  verb: ['Use the present perfect', 'Match nouns and verbs', 'Use modal verbs to express possibility', 'Control tense and voice'],
  marks: ['Punctuate direct speech', 'Use apostrophes for plural possession', 'Mark parenthesis', 'Use punctuation to clarify meaning'],
  class: ['Identify prepositions', 'Identify determiners', 'Find relative pronouns', 'Recognise synonyms and antonyms'],
  syntax: ['Join clauses with a conjunction', 'Extend noun phrases', 'Add a relative clause', 'Change informal to formal language'],
  meaning: ['Work out a word from context', 'Explain a comparison', 'Explain figurative language', 'Judge the effect of a word choice'],
  read: ['Recall details and infer', 'Support an inference', 'Summarise using evidence', 'Distinguish evidence from assumption'],
  source: ['Find information in a notice', 'Check the date and author', 'Compare accounts of an event', 'Separate opinion from supported claims'],
  order: ['Express time and cause', 'Use fronted adverbials', 'Build cohesion between clauses', 'Vary sentence structure for emphasis'],
  edit: ['Proofread for a reader', 'Choose pronouns clearly', 'Keep the right tone', 'Revise for purpose and audience'],
};
export const goals = Object.fromEntries(GB.years.map((year, i) =>
  [year, Object.fromEntries(Object.entries(intent).map(([id, list]) => [id, list[i]]))]));

export function align(q, level) {
  const strand = ['source', 'read', 'meaning'].includes(q.skillId) ? 'reading comprehension' :
    q.skillId === 'spell' ? 'spelling' : q.skillId === 'edit' ? 'composition' : 'vocabulary, grammar and punctuation';
  return { ...q, level, standard: 'KS2 · Years ' + (level < 5 ? '3–4' : '5–6') + ' · ' + strand };
}

const spells = [
  [['The boat has a red …', 'sail', 'sale'], ['… boots are wet.', 'Their', 'There'], ['We … the bell.', 'heard', 'herd']],
  [['Add a prefix to make possible mean its opposite.', 'impossible', 'im'], ['Add -ing to begin.', 'beginning', 'nn'], ['Add -ly to happy.', 'happily', 'i']],
  [['Write the word that means the opposite of visible.', 'invisible', 'in'], ['Add -able to notice.', 'noticeable', 'eab'], ['Write the word for a baby sheep. It ends in a silent letter.', 'lamb', 'mb']],
  [['The headteacher gave me some …', 'advice', 'advise'], ['The pupils … their lines every day.', 'practise', 'practice'], ['The smell had an … on me.', 'effect', 'affect']],
];
const british = [['colour', 'color'], ['centre', 'center'], ['neighbour', 'neighbor'], ['theatre', 'theater']];
const verbs = [
  [['I … already eaten.', 'have', 'has', 'am'], ['Pip … just arrived.', 'has', 'have', 'is having'], ['The owls … gone.', 'have', 'has', 'was']],
  [['A box of shells … here.', 'is', 'are', 'were'], ['The leaves on the tree … red.', 'are', 'is', 'was'], ['Each of us … a ticket.', 'has', 'have', 'having']],
  [['Show uncertainty. The tide … rise.', 'might', 'must', 'does'], ['Give firm orders. You … stop.', 'must', 'might', 'could'], ['Offer a possibility. It … be a whale.', 'could', 'must', 'will']],
  [['Use the passive. The boat … by Dot.', 'was built', 'built', 'has built'], ['By the time I arrived, she … already left.', 'had', 'is', 'will'], ['Make it active. The raft was pushed by Pip.', 'Pip pushed the raft.', 'Pip was pushed.', 'The raft was pushed.']],
];
const punctuation = [
  [['Put the spoken words inside inverted commas.', '“Run!” said Pip.', '“Run! said Pip.”', 'Run! said “Pip.”'],
    ['Punctuate the question.', '“Who?” asked Dot.', '“Who,” asked Dot?', 'Who asked Dot.'],
    ['Mark the words Dot says.', 'Dot said, “Hello.”', '“Dot said,” Hello.', 'Dot “said, Hello.”']],
  [['Two foxes share a den.', 'the foxes’ den', 'the fox’s den', 'the foxes den'],
    ['Six children share a boat.', 'the children’s boat', 'the childrens’ boat', 'the childrens boat'],
    ['The hats belong to three boys.', 'the boys’ hats', 'the boy’s hats', 'the boys hats']],
  [['Use brackets for extra detail.', 'Dot (our guide) waved.', 'Dot (our guide waved.)', '(Dot our) guide waved.'],
    ['Set off the extra detail.', 'Pip, my friend, left.', 'Pip my, friend left.', 'Pip, my friend left.'],
    ['Use a pair of dashes.', 'The sea – once calm – roared.', 'The sea – once calm roared.', 'The – sea once – calm roared.']],
  [['Invite the crabs to eat.', 'Let’s eat, crabs!', 'Let’s eat crabs!', 'Lets eat, crabs!'],
    ['Make it clear the person rescues sharks.', 'a shark-saving diver', 'a shark saving diver', 'a shark saving-diver'],
    ['Introduce the list.', 'Bring these items: rope and chalk.', 'Bring: these items rope and chalk.', 'Bring these items, rope: and chalk.']],
];
const forms = [
  [['Find the preposition. A fish hid beneath the pier.', 'beneath', 'fish', 'hid'], ['Which word shows position? We sat beside Pip.', 'beside', 'sat', 'We'], ['Find the preposition. Dot ran through the arch.', 'through', 'ran', 'arch']],
  [['Which word is the determiner in those bright stars?', 'those', 'bright', 'stars'], ['Find the determiner in my old boots.', 'my', 'old', 'boots'], ['Find the determiner in each little boat.', 'each', 'little', 'boat']],
  [['Find the relative pronoun. Pip, who sings, left.', 'who', 'Pip', 'sings'], ['The bell, which rang twice, fell. Find the relative pronoun.', 'which', 'twice', 'bell'], ['The child whose kite broke laughed. Which word links the kite to its owner?', 'whose', 'child', 'kite']],
  [['Find a synonym of fragile.', 'delicate', 'sturdy', 'loud'], ['Find an antonym of scarce.', 'plentiful', 'rare', 'empty'], ['Which verb is closest to hurried?', 'rushed', 'wandered', 'paused']],
];
const syntax = [
  [['We left … it was late.', 'because', 'beside', 'under'], ['I waved … I saw Dot.', 'when', 'across', 'until to'], ['Pip sang … Dot danced.', 'while', 'beside', 'of']],
  [['Expand the noun boat.', 'the blue boat with sails', 'sails quickly', 'on the water'], ['Find the full subject. The crab in boots ran.', 'The crab in boots', 'in boots', 'boots ran'], ['Choose an expanded noun phrase.', 'an old, rusty key', 'unlock slowly', 'very rusty']],
  [['The owl … lives here is friendly.', 'that', 'what', 'whose'], ['Dot, … brother sails, waved.', 'whose', 'who', 'which'], ['The gate, … was locked, creaked.', 'which', 'who', 'whose']],
  [['Pick the most formal request.', 'Could you assist us?', 'Give us a hand!', 'Help out, mate!'], ['A formal notice asks visitors to …', 'depart promptly', 'get a move on', 'hop it'], ['The chair requested that he … present.', 'be', 'being', 'to be']],
];

function task(id, row, i) {
  const [prompt, answer, wrong, other] = row;
  return pick(id, prompt, answer, wrong, other, intent[id][i] + '. Read each version aloud.',
    explanations[id][i] + ' “' + answer + '” fits here.');
}
const explanations = {
  verb: ['Use have or has with the past participle.', 'Match the verb to the head of the subject.', 'Modal verbs show how certain or necessary something is.', 'Check who acts and when the action took place.'],
  marks: ['The punctuation goes inside the spoken words.', 'Put the apostrophe after a plural ending in s. Otherwise add ’s.', 'Enclose only the words that can be removed.', 'Punctuation shows which words belong together.'],
  class: ['A preposition can tell you where something is.', 'A determiner introduces a noun and points out which or how many.', 'A relative pronoun links a clause to a noun.', 'Synonyms have similar meanings. Antonyms are opposites.'],
  syntax: ['A conjunction joins the two ideas.', 'Keep the noun and its describing words together.', 'Check the noun the clause describes and who owns what.', 'Formal writing avoids chatty expressions and can use the subjunctive.'],
};

export const mechanics = spells.map((rows, i) => [
  ...rows.map(([prompt, answer, cue]) => {
    const sound = [0, 3].includes(i);
    const why = sound ? 'In this sentence the meaning calls for “' + answer + '”.' : 'Notice the letters “' + cue + '” in ' + answer + '.';
    return write('spell', prompt + (sound ? ' Choose ' + [cue, answer].sort().join(' or ') + '.' : ''), answer,
      sound ? 'Read the whole sentence and check the meaning.' : 'Check the letters around “' + cue + '”.', why);
  }),
  local('Use British spelling. Choose ' + [...british[i]].sort().join(' or ') + '.', ...british[i],
    'Think of the spelling you see in a British dictionary.', 'British spelling uses ' + british[i][0] + '.'),
  ...verbs[i].map(row => task('verb', row, i)),
  ...punctuation[i].map(row => task('marks', row, i)),
]);

const builds = [
  [['We sheltered', 'because', 'it rained.'], ['Dot waved', 'when', 'we arrived.'], ['Pip sang', 'until', 'dusk.']],
  [['After lunch,', 'we', 'set sail.'], ['Behind the lighthouse,', 'a crab', 'was hiding.'], ['At dawn,', 'the bell', 'rang.']],
  [['Although it rained,', 'the guests', 'stayed.'], ['The waves grew,', 'so', 'we left.'], ['Pip had a plan.', 'However,', 'it was risky.']],
  [['Never before', 'had', 'I seen such a storm.'], ['Only then', 'did', 'we realise.'], ['What we needed', 'was', 'a compass.']],
];
export const sentences = builds.map((parts, i) => [
  ...forms[i].map(row => task('class', row, i)), ...syntax[i].map(row => task('syntax', row, i)),
  ...parts.map(row => build(row, intent.order[i] + '.', 'Read the complete sentence aloud. ' + row.join(' '))),
]);

const clues = [
  ['The timid mole hid behind a leaf.', 'What does timid mean?', 'Shy', 'Noisy', 'Hungry', 'Hiding suggests that the mole feels nervous.'],
  ['The sea was as smooth as glass.', 'What does the simile tell us?', 'The sea was still.', 'It was made of glass.', 'There were shards.', 'Smooth glass helps us picture the flat surface.'],
  ['Night tucked the island into bed.', 'What is given a human action?', 'Night', 'The island', 'The bed', 'Tucking someone in is something a person can do.'],
  ['The key slithered beneath the door.', 'What does slithered suggest?', 'A snake-like movement', 'A loud crash', 'A straight fall', 'The verb gives an ordinary key a hint of danger.'],
];

const reports = [
  ['Pip left two wet boots on the mat and shook out his umbrella.', 'What was the weather probably like?', 'Rainy', 'Dry', 'Snowy and dry', 'Both the wet boots and the umbrella suggest rain.'],
  ['Dot laid a third place at breakfast and watched the empty road.', 'What does Dot expect?', 'A visitor', 'A storm', 'A new table', 'An extra place and a watchful gaze both suggest company.'],
  ['First the pier creaked. Then a board split. The keeper closed the gate.', 'Which is the best summary?', 'Damage closed the pier.', 'The keeper left.', 'The pier was repaired.', 'The split board explains the closure.'],
  ['The light failed at six. Pip heard a bang at seven. “The bang broke it!”', 'What challenges Pip’s claim?', 'The light failed first.', 'Six is an even number.', 'Pip heard a bang.', 'An event at seven cannot explain a failure an hour earlier.'],
];

const edits = [
  ['Correct the notice.', 'Meet at noon.', 'meet at noon', 'Meet at noon,', 'Start with a capital and end the statement with a full stop.'],
  ['Dot visited May. She smiled. Make it clear that May smiled.', 'May smiled.', 'She smiled.', 'They smiled.', 'Repeating May removes the ambiguity.'],
  ['Politely invite a new pupil.', 'Would you like to join us?', 'Get over here!', 'Hurry up!', 'A question leaves the pupil free to choose.'],
  ['A survey reached six children. Four liked the play. Write a careful report.', 'Four of six liked it.', 'Everyone loved it.', 'Nobody liked it.', 'The report must match the sample and count.'],
];

export const texts = clues.map(([line, ...meaning], i) => {
  const [story, ...reading] = reports[i];
  const [request, ...edit] = edits[i];
  const make = (skill, prompt, [a, b, c, why]) => pick(skill, prompt, a, b, c, intent[skill][i] + '.', why);
  const notices = [
    ['Where would you look for the last bus?', 'A timetable', 'A recipe', 'A map without times', 'A timetable lists departures.'],
    ['Two posters disagree. What should you check first?', 'Their dates and authors', 'Their size', 'The prettiest picture', 'A recent official notice may update the old one.'],
    ['Two logs give different times. What helps compare them?', 'Which clock each used', 'Their paper colour', 'The longer name', 'Clocks may disagree even if both writers are honest.'],
    ['The guide calls a route the loveliest. What is that?', 'An opinion', 'A distance', 'An observed speed', 'Loveliest depends on the viewer.'],
  ];
  const [question, ...source] = notices[i];
  return [make('meaning', line + ' ' + meaning.shift(), meaning),
    make('read', story + ' ' + reading.shift(), reading), make('source', question, source), make('edit', request, edit)];
});
