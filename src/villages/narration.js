// The installed game loads these lines together on the first village visit.
import { mail } from './letters.js';
import { clues } from './riddles.js';
import { story } from './story.js';
import { reading } from './reading.js';
import { notes } from './guide-notes.js';
import { moonLines } from './moon-lines.js';
import { dailyLines } from './daily-lines.js';
import { grocerLines } from './groceries.js';
import { weighLines } from './weigh.js';

export default { ...mail, ...clues, ...story, ...reading, ...notes, ...moonLines, ...dailyLines, ...grocerLines, ...weighLines };
