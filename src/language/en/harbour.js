import { pick, write } from '../items.js';

// Keep the original and the correction in sight. The second case changes
// the kind of evidence so remembering the first answer won't solve it.
const marker = [
  ['A · Survey book, 8 am', 'At low tide, the yellow marker stood three metres east of the jetty. A blue ribbon joined it to the old post. Dot drew both objects from the beach.'],
  ['B · Keeper’s log, noon', 'The marker is now west of the jetty. The ribbon is torn. Small, paired tracks lead from the old post to a burrow. The gull says a giant rolled the whole island over. I saw no giant.'],
];
const minute = [
  ['A · Music programme', 'The choir starts at 7 pm by the town clock. The first song lasts exactly four minutes. The lanterns will light as the song ends.'],
  ['B · Owl’s notebook', 'The first note sounded at 7 pm by the town clock. At that moment my watch read 7.01 pm. Four minutes later the lanterns lit up. Both clocks ran at the same speed.'],
];

export const harbour = [
  pick('source', 'Which change is supported by both records together?', 'The marker changed sides.', 'The jetty sank.', 'The old post disappeared.',
    'Compare the two directions using the same landmark.', 'The morning record says east of the jetty. The noon log says west.'),
  pick('read', 'Which observation most strongly suggests an animal visited the post?', 'Paired tracks lead to a burrow.', 'The marker is yellow.', 'Dot made a drawing.',
    'Look for a physical trace.', 'Tracks leading to a burrow suggest an animal passed by. They do not prove it moved the marker.'),
  pick('source', 'Which statement is reported speech without independent support?', 'A giant rolled the island over.', 'The ribbon is torn.', 'The survey took place at low tide.',
    'Who is the only source of this claim?', 'The log repeats the gull’s claim. The keeper did not see a giant.'),
  write('verb', 'By noon the ribbon had … . Use tear, meaning rip.', 'torn',
    'Use the past participle after had.', 'Torn is the participle of tear. Had torn places the change before noon.'),
  pick('source', 'Which extra evidence would best identify what moved the marker?', 'A recording of the post from 8 am to noon', 'A new drawing of the ribbon at noon', 'A list of famous giants',
    'Find a source that covers the missing interval.', 'A continuous recording could show the movement itself.'),
  pick('edit', 'Choose the most careful headline.', 'Marker moves west, cause unknown', 'Giant turns island upside down', 'Burrowing thieves caught in the act',
    'Keep what can be verified and avoid guessing who did it.', 'The direction changed. The records do not establish the cause.'),
  { ...pick('edit', 'Which follow-up question would give the keeper new evidence?', 'What did you see between 8 am and noon?', 'Don’t you agree a giant did it?', 'Was the yellow marker yellow?',
    'Avoid suggesting the answer.', 'An open question invites a witness to supply missing observations.'),
  tell: 'Write two sentences for the island paper. Separate the facts from one possible explanation. Ask a reader to tell them apart.' },
  pick('source', 'What time did Owl’s watch show when the lanterns lit?', '7.05 pm', '7.04 pm', '7.01 pm',
    'Use the time on the watch when the song began.', 'The watch showed 7.01 pm. Four minutes later it showed 7.05 pm.'),
  { ...pick('source', 'The gull says the lanterns were late. What do the two texts support?', 'They lit on time by the town clock.', 'The song lasted five minutes.', 'The town clock stopped.',
    'Which clock did the programme use? Compare elapsed time.', 'The programme and performance agree. The watch was a minute ahead from the start.'),
  tell: 'Explain the missing minute to the gull. Use a time from each text and say which clock you mean.' },
].map((q, step) => ({ ...q, id: 800 + step, level: 8, difficulty: 810, step, sources: step < 7 ? marker : minute }));
