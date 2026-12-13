import { pick, write } from '../items.js';
import { build, sound } from './tasks.js';

export const tower = {
  title: 'The Thirteenth Chime',
  hook: 'Your shadow left for tomorrow without you.',
  gates: ['Three Moon Bay signals or the wood', 'The lantern workshop, Hum or your island tune'],
  pages: [
    {
      text: 'The sun comes up. You yawn. The sun comes up. You yawn. By the third sunrise your shadow is on the roof of the leaning clock tower. She holds up a sign. “ON STRIKE. You do the yawning. I have to cut that enormous hole in my head.”',
      tasks: [
        pick('read', 'Who is holding the sign?', 'Your shadow', 'The sun', 'A clock maker', 'Look back from the word She.', 'She refers to the shadow on the roof.'),
        pick('meaning', 'What does ON STRIKE mean here?', 'Refusing to work', 'Hitting the bell', 'Scoring a goal', 'Why is the shadow complaining?', 'The shadow refuses to keep copying your yawns.'),
        pick('read', 'How does the writer make you feel the time loop?', 'By repeating two short sentences', 'By explaining the clockwork', 'By listing the hours', 'Read the opening aloud.', 'The repeated rhythm makes you experience the same morning twice.'),
        pick('read', 'Which detail turns a complaint about work into a visual joke?', 'The hole in the shadow’s head', 'The height of the roof', 'The direction of sunrise', 'Imagine what an open mouth looks like in a silhouette.', 'The shadow describes a familiar yawn as a hole she must make herself.'),
      ],
      reveal: 'Your shadow slips inside. The sign floats down. On the back someone has drawn a small crab with a suitcase.',
    },
    {
      text: 'A night watchman in very long pyjamas is chasing his own yesterday up the stairs. He is an owl with a toothpaste moustache. “Take the lift,” he pants. “It only goes up if you get the words right. Last Tuesday I got out in March.”',
      tasks: [
        sound('The owl stayed up all … . Use night or knight.', 'night', 'knight', 'You need a time, not a person in armour.', 'Night is the dark part of a day. Knight names a person.'),
        write('spell', 'One watchman, two …', 'watchmen', 'Change the last part in the same way as man.', 'In this compound, man becomes men.'),
        write('verb', 'By the time I reached the lift, Owl had … upstairs. Use go.', 'gone', 'Which form of go comes after had?', 'Gone is the participle. Went is the simple past.'),
        write('marks', 'Set off the extra information with commas. Owl who works nights is yawning.', 'Owl, who works nights, is yawning.', 'The main statement is Owl is yawning.', 'The paired commas mark the relative clause as additional information.'),
      ],
      reveal: 'The lift opens on the floor marked YESTERDAY. A shadow is slipping between the wheels of the clock.',
    },
    {
      text: 'It is one minute to midnight. The shadow pulls a thin cord. The clock strikes thirteen. The sun comes up again. A drawing of the little crab flutters on the wall. A black thread leads from the clock to your own feet.',
      tasks: [
        write('verb', 'Last night the clock … thirteen. Use strike.', 'struck', 'Use the simple past. Think of luck.', 'The vowel changes in the past form struck.'),
        pick('syntax', 'Which is the cause in “Because she pulled the cord, the clock chimed”?', 'She pulled the cord.', 'The clock chimed.', 'The sun rose.', 'Look after because.', 'The opening clause tells us why the clock chimed.'),
        pick('read', 'Which detail links you to the shadow inside the clock?', 'The thread at your feet', 'The time before midnight', 'The picture on the wall', 'Look for a physical connection.', 'The thread joins the clock to the place your shadow belongs.'),
        pick('source', 'Which conclusion still needs evidence?', 'The shadow wants to stop someone leaving.', 'A shadow pulls the cord.', 'The clock strikes thirteen.', 'Separate the action from the motive.', 'We see what the shadow does but have yet to hear why.'),
      ],
      reveal: 'Your shadow is holding the loose end. “I only wanted her to stay one more day,” she says.',
    },
    {
      text: 'Two notes, both snipped with a tiny claw. “I sail at sunrise. See you NEVER!” The ink on the other is still wet. “I wrote never. I meant soon. My pen gets the hiccups when I’m sad.” Your shadow reads them both. The cord goes slack.',
      tasks: [
        pick('meaning', 'What does slack mean here?', 'Loose', 'Louder', 'Bright', 'Imagine fingers relaxing on a rope.', 'The cord is no longer pulled tight.'),
        pick('source', 'Which detail suggests the correction came later?', 'Its ink is still wet.', 'Both notes are cut.', 'Both fit in the lift.', 'Look for a clue about time.', 'Fresh ink suggests a recent message.'),
        pick('read', 'Why does the shadow let go?', 'She now expects to see her friend again.', 'She dislikes the sea.', 'She has forgotten how to read.', 'What changes between never and soon?', 'The correction gives the shadow hope of another meeting.'),
        pick('edit', 'Which line captures the change without promising a date?', 'A goodbye may be temporary after all.', 'The crab will return tomorrow at noon.', 'The crab has cancelled the trip.', 'Keep the hope. Leave out details you cannot prove.', 'Soon offers hope but gives no exact date.'),
      ],
      reveal: 'You can say goodbye without holding time still. But there is one spare chime rattling about inside the clock.',
    },
    {
      text: 'A drawer slides out of the number eight. Among the lost minutes you find a tiny key. Its teeth are words in the wrong order. Below the window the crab waits with her suitcase.',
      tasks: [
        build(['The crab', 'turns', 'the key.'], 'Who holds the key?', 'The subject comes before turns.'),
        build(['At sunrise,', 'the little boat', 'will sail.'], 'Give the time before the subject.', 'Will sail looks ahead to the departure.'),
        build(['The chime', 'that escaped at midnight', 'is hiding', 'inside the key.'], 'Identify the chime before saying where it is.', 'The relative clause keeps the escape next to the chime.'),
        build(['Never again', 'will', 'my shadow', 'steal a sunrise.'], 'Start with the negative phrase. Put the helping verb next.', 'Moving Never again to the front changes the word order and adds emphasis.'),
      ],
      reveal: 'The key tugs towards the ground as if a room under the tower has been waiting for it all this time.',
    },
  ],
  endings: [
    { label: 'Give the chime a day off', text: 'The chime yawns and slips into Owl’s pyjama pocket. The sun climbs at last. Your shadow waves the crab off. For once you copy her.', gift: 'Owl brings a sleeping chime.' },
    { label: 'Plant the spare second', text: 'You bury the chime. A tree grows that flowers for one second longer each morning. Under its lowest branch are two tickets for tomorrow.', gift: 'Owl carries a blossom that slows time.' },
    { label: 'Light the stars', text: 'The thirteenth chime bursts into a thousand lights. The crab follows them to sea. A speck of light winks back. Your shadow is still waving long after you fall asleep.', gift: 'Owl blinks a star out of his moustache.' },
  ],
  tell: 'Retell the last sunrise through your shadow’s eyes. Include something you could never see yourself. Try one funny sentence and one sad one.',
};
