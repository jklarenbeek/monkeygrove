// Each clue works as a first discovery. The two trails can be followed
// in either order. The concert is the only scene that resolves the theft.
export const icons = ['🐸', '🐱', '🌾', '🍕', '🌠', '🚂', '🎶'];
export const names = [
  ['Het kikkerkoor', 'Frog choir'], ['Kiki’s muziekbrug', 'Kiki’s music bridge'],
  ['Zingende molens', 'Singing mills'], ['Pizzapolka', 'Pizza polka'],
  ['Het sterrenorgel', 'Star organ'], ['De ritmetrein', 'Rhythm train'], ['Mijn eilandorkest', 'My island band'],
];
export const instruments = [
  ['Rietfluit', 'Reed flute'], ['Houtblok', 'Woodblock'], ['Trom', 'Drum'], ['Mandoline', 'Mandolin'],
  ['Klokkenspel', 'Bells'], ['Bas', 'Bass'], ['Jouw lied', 'Your song'],
];
export const start = [
  ['Eén kikker zingt met twee stemmen. Wie zingt er onder de steiger mee?', 'One frog sings in two voices. Who sings under the pier?'],
  ['Op de laatste plank staan natte pootjes. Ze lopen tot de rand… en dan?', 'Wet paw prints reach the very last plank. Where did they go?'],
  ['Zelfs zonder wind draaien de wieken. Ze wijzen naar een luik in de grond.', 'The sails turn without wind. They point to a trapdoor.'],
  ['Uit de oven komt een liedje. Op de doos staat een kroontje van zout.', 'A tune escapes the oven. There is a little crown of salt on the box.'],
  ['Vannacht mist er één ster. In het water zie je hem wél.', 'A star is missing tonight. Its reflection is still in the water.'],
  ['Er ligt een kaartje voor de trein van gisteren. De inkt is nog nat.', 'A ticket for yesterday’s train. The ink is still wet.'],
  ['Zes stemmen. Zeven stoelen. De Krabbenkoning schuift de laatste stoel naar jou.', 'Six voices. Seven chairs. The Crab King pulls the last chair out for you.'],
];
const bridges = [
  ['Op de achterkant van je dorpsbrief staat een molen. De wieken tikken op het papier!', 'On the back of your village letter, tiny sails tap against the paper.'],
  ['Dot vond deze doos onder jullie veerboot. Waarom zingt de pizza?', 'Dot found this box under your ferry. Why is the pizza singing?'],
  ['Je drie seinen uit Maanbaai lichten op. Nori wijst naar een ster onder water.', 'Your three Moon Bay signals glow. Nori points to a star underwater.'],
  ['Je lampionnen gaan één voor één aan. Ze wijzen de trein de weg naar zee.', 'Your lanterns light one by one, guiding the train to the sea.'],
];
export const lock = [
  null, null, ['Kikkerkoor of een dorpsbrief', 'Frog choir or a village letter'],
  ['Muziekbrug of eerlijk delen', 'Music bridge or sharing aboard'],
  ['Koor + brug of drie seinen in Maanbaai', 'Choir + bridge or three Moon Bay signals'],
  ['Molens + pizza of de lampionnen', 'Mills + pizza or lanterns'],
  ['Vind de zes instrumenten', 'Find all six instruments'],
];
const ending = [
  ['Een rietfluit! Er zit een snorhaar van Kiki in. “Dus dáárom moest ik steeds niezen!”', 'A reed flute holds Kiki’s whisker. “So THAT’S why I kept sneezing!”'],
  ['Tik, tik. De plank is een houtblok! Een schaduw tikt van onder de brug terug.', 'Tap, tap. A woodblock! A shadow knocks back from under the bridge.'],
  ['Onder het luik ligt een trom. Binnenin slaapt een piepkleine golf.', 'A drum lies under the hatch. A tiny wave sleeps inside.'],
  ['Een mandoline! Op de snaren zit zout. Heeft hier iemand gehuild?', 'A mandolin! There is salt on the strings. Has someone been crying?'],
  ['De ster is een belletje. Olli leest de inscriptie. “Voor wie geen stem meer heeft.”', 'The star is a bell. Olli reads the inscription. “For the one who lost their voice.”'],
  ['Het spoor eindigt bij een lege schelp. De trein bromt nog zachtjes door als bas.', 'The track ends at an empty shell. The train keeps humming a soft bass line.'],
];
const visitors = [
  ['Een inktmot vouwt zich tot een wiek. De molen antwoordt in jouw handschrift.', 'An ink moth folds into a sail. The mill replies in your handwriting.'],
  ['Uit de oven klinkt een nies. De walvis heeft een pizza zo groot als een eiland besteld!', 'A sneeze from the oven. The whale ordered an island-sized pizza!'],
  ['De klok van de scheve toren wijst naar beneden. Daar twinkelt een verdwaalde ster.', 'The crooked tower clock points down. A lost star twinkles there.'],
];

export function line(s, id, clues, won, memories = clues) {
  if (!won && clues[id - 2] && !memories[id - 2]) return s(...visitors[id - 2]);
  if (!won) return s(...(clues[id - 2] ? bridges[id - 2] : start[id]));
  if (id !== 6) return s(...ending[id]);
  if (clues[0] && clues[2] && !(memories[0] && memories[2])) return s(
    'De kleine krab wordt wakker. Ze schrijft jouw lied op de maan. Heel even hoor je een achtste tik.',
    'The little crab wakes. She writes your song on the moon. For an instant you hear an eighth tap.');
  if (!(clues[0] && clues[2]) && clues[1] && clues[3] && !memories[1]) return s(
    'De kleine krab danst. Onder de lampionnen draagt een walvis het hele orkest op zijn rug.',
    'The little crab dances. Under the lanterns a whale carries the whole band on his back.');
  if (clues[0] && clues[2]) return s('Een kleine krab wordt wakker! Nori zingt je lied. Je brief spelt ineens “volg de maan”.',
    'A little crab wakes up! Nori sings your song. Your letter now reads “follow the moon”.');
  if (clues[1] && clues[3]) return s('Een kleine krab danst in het licht van je lampionnen. Onder Dots boot zingt een eiland terug.',
    'A little crab dances in your lantern light. An island sings back from under Dot’s boat.');
  return s('Een piepkleine krab neuriet jouw lied. Haar voetsporen lopen de lucht in…',
    'A tiny crab hums your song. Her footprints lead up into the sky…');
}

export function prologue(s, book) {
  if (book.album.tune) return s('De schelp kent je lied. Welke melodie zal morgen uit het water komen?',
    'The shell knows your song. What tune will rise from the water tomorrow?');
  if (!book.found) return s('De Krabbenkoning stal zes instrumenten. Waarom bewaakt hij een lege schelp?',
    'The Crab King stole six instruments. Why is he guarding an empty shell?');
  if (book.found === 6) return s('Er klinkt een snik uit de schelp. Wie durft de zevende stem te zijn?',
    'A sob comes from the shell. Who dares to be the seventh voice?');
  if (book.album.plays[0] && book.album.plays[1]) return s('De echo van de brug en het koor vormen één lied. Eén stem ontbreekt nog.',
    'The bridge echo and the choir form one song. A voice is missing.');
  return s('Elk gevonden instrument maakt de schelp warmer. Er beweegt iets in…',
    'Each instrument warms the shell. Something moves inside…');
}
