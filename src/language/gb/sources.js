import { GB } from '../curricula.js';
import { pairedTexts } from '../graded.js';
import { pick } from '../items.js';
import { align } from './years.js';

const papers = [
  [
    ['A · July timetable', 'On Saturdays the number 7 leaves the library at 10 am. It stops at Oak Lane ten minutes later. Our buses have the best views in town!'],
    ['B · Bus company update, Friday 8 July', 'On Saturday 9 July the number 7 will leave the library at the usual time. Roadworks mean it will miss Oak Lane. Use the temporary stop at Mill Green at 10.15 am.'],
  ], [
    ['A · Wildlife club log', 'On Monday two pupils watched the west gate from 8 to 9 pm. They counted twelve bat sightings. They could not tell whether the same bat flew past twice.'],
    ['B · School paper', 'Our garden has exactly twelve bats! A pupil from the club spotted one near the east gate at lunchtime on Tuesday. Our garden is the best home for bats in England.'],
  ],
];

const investigate = (skill, prompt, a, b, c, hint, why) => pick(skill, prompt, a, b, c, hint, why);
const read = (...row) => investigate('read', ...row);
const check = (...row) => investigate('source', ...row);
const edit = (...row) => investigate('edit', ...row);
const cases = [
  [
    read('Which bus is this about?', '7', '9', '10', 'Look for number.', 'Both texts name the number 7.'),
    check('Which text mentions roadworks?', 'B', 'A', 'Both', 'Find the reason for the change.', 'Only the company update mentions roadworks.'),
    edit('Give the temporary stop a label.', 'Mill Green · 10.15 am', 'Oak Lane · 10 am', 'Library · 10.15 am', 'Look for temporary.', 'The company gives this stop and time.'),
    read('How many pupils watched on Monday?', 'Two', 'One', 'Twelve', 'Who was watching?', 'Two pupils recorded sightings.'),
    check('Which text mentions Tuesday?', 'B', 'A', 'Both', 'Look for lunchtime.', 'The paper mentions the second day.'),
    edit('Give A a useful heading.', 'Monday’s bat watch', 'Tuesday’s picnic', 'The bus timetable', 'Use the day and the animal.', 'The club watched bats on Monday.'),
  ], [
    read('When does the bus normally reach Oak Lane?', '10.10 am', '10.15 am', '10 am', 'Use A and add the journey time.', 'Ten minutes after ten is 10.10.'),
    check('Which text should you use for 9 July?', 'B', 'A alone', 'Neither', 'Look for a date.', 'B is an update for that Saturday.'),
    edit('Warn a friend at Oak Lane on 9 July.', 'Go to Mill Green.', 'Stay here.', 'The bus has stopped running.', 'Check the changed stop.', 'The bus still runs but misses Oak Lane.'),
    read('Which gate did the club watch on Monday?', 'West', 'East', 'North', 'Check the log.', 'The two observers watched the west gate.'),
    check('Which detail is in both accounts?', 'Pupils noticed bats.', 'Only owls were seen.', 'It was raining.', 'Find a shared event.', 'Both accounts describe pupils spotting bats.'),
    edit('Make the second sighting precise.', 'East gate on Tuesday', 'West gate at noon on Monday', 'Somewhere last week', 'Use B.', 'The paper names both the place and the day.'),
  ], [
    read('What stays the same on 9 July?', 'The library departure', 'The stop after the library', 'The arrival time at the next stop', 'Read usual time in context.', 'The departure at ten stays in place.'),
    check('Which claim expresses an opinion?', 'The views are the best.', 'There are roadworks.', 'The bus leaves at ten.', 'Which is a judgement?', 'People may disagree about the best views.'),
    edit('Which is a fair summary?', 'One stop changes for a day.', 'All buses are cancelled.', 'Oak Lane is gone for ever.', 'Keep the limit on the date.', 'B describes one temporary change.'),
    read('How long did the club watch?', 'One hour', 'Two hours', 'Twelve minutes', 'Compare start and finish.', 'Eight to nine is one hour.'),
    check('Which part of B needs more evidence?', 'Exactly twelve bats live here.', 'A pupil saw a bat.', 'The pupil belongs to the club.', 'Can a sighting be repeated?', 'One animal may account for several sightings.'),
    edit('Replace the headline with a precise one.', 'Club records twelve sightings', 'Twelve new bats move in', 'Twelve different species found', 'Keep the unit that was counted.', 'The count measures sightings.'),
  ], [
    read('How much later is the temporary stop time than the usual Oak Lane time?', 'Five minutes', 'Fifteen minutes', 'Ten minutes', 'First work out the normal arrival.', 'The change is from 10.10 to 10.15.'),
    check('What can you conclude about 16 July?', 'The update does not cover it.', 'The diversion is permanent.', 'The library will be closed.', 'Look at the scope of B.', 'Only 9 July is specified in B.'),
    edit('Choose the strongest evidence for changing your plan.', 'A dated update from the operator', 'A slogan about the view', 'A guess about traffic', 'Who controls the route?', 'The operator sets the temporary arrangements.'),
    read('Could Monday’s log rule out bats at the east gate?', 'No, the observers watched the west gate.', 'Yes, both gates were watched.', 'Yes, the log covers Tuesday.', 'What area was observed?', 'The log covers one place and one hour.'),
    check('Why can we not add Tuesday’s bat to get thirteen different bats?', 'It might be a repeat sighting.', 'The gates are identical.', 'The club counted birds.', 'Were individuals identified?', 'Neither account distinguishes individual animals.'),
    edit('What would best test the claim about the best garden?', 'Comparable surveys of other gardens', 'A larger headline', 'A third copy of the same log', 'What is being compared?', 'A national comparison requires evidence from other sites.'),
  ],
];
export const harbour = pairedTexts(GB, align, papers, cases);
