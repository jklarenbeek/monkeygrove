// Original pilot material. Each authoring entry pairs its text with the
// operations it actually describes. No free text or generated prose.
const line = (en, nl) => ({ en, nl });
export const mail = {
  boats: line('There are {a} boats at the mill. Another {b} sail in. How many boats are there now?',
    'Bij de molen liggen {a} bootjes. Er komen {b} bootjes bij. Hoeveel liggen er nu?'),
  ducks: line('Dot sees {a} ducks on a log. Then {b} dive in. How many stay on the log?',
    'Dot ziet {a} eenden op een tak. Er duiken {b} eenden in het water. Hoeveel blijven er zitten?'),
  gap: line('The jetty needs {a} planks. Tuk has laid {b}. How many more does he need?',
    'Voor de steiger zijn {a} planken nodig. Tuk heeft er al {b} gelegd. Hoeveel heeft hij er nog nodig?'),
  passengers: line('{a} boats each carry {b} friends. How many friends are sailing?',
    'Er varen {a} bootjes. In elk bootje zitten {b} vrienden. Hoeveel vrienden varen er mee?'),
  tickets: line('Tuk buys {a} tickets at €{b} each. He pays with €{c}. How many euros does he get back?',
    'Tuk koopt {a} kaartjes van €{b} per stuk. Hij betaalt met €{c}. Hoeveel euro krijgt hij terug?'),
  trail: line('The mill is {a} m away. Dot walks {b} m, then {c} m more. How many metres are left?',
    'Het is {a} m naar de molen. Dot loopt eerst {b} m en dan nog {c} m. Hoeveel meter moet ze nog?'),
  seeds: line('Pip plants {a} seeds. She plants {b} more. How many seeds did she plant?',
    'Pip plant {a} zaadjes. Ze plant er nog {b} bij. Hoeveel zaadjes heeft ze geplant?'),
  pears: line('Pip has {a} pears. She gives {b} to Dot. How many does Pip keep?',
    'Pip heeft {a} peren. Ze geeft er {b} aan Dot. Hoeveel houdt Pip er zelf?'),
  flowers: line('Pip picks {a} flowers. Dot picks {b}. How many more flowers did Pip pick than Dot?',
    'Pip plukt {a} bloemen. Dot plukt er {b}. Hoeveel bloemen heeft Pip meer geplukt dan Dot?'),
  moreFlowers: line('Pip picks {a} flowers. Dot picks {b} more than Pip. How many flowers does Dot pick?',
    'Pip plukt {a} bloemen. Dot plukt er {b} meer dan Pip. Hoeveel bloemen plukt Dot?'),
  berries: line('Pip shares {a} berries equally among {b} bowls. How many go in each bowl?',
    'Pip verdeelt {a} bessen eerlijk over {b} bakjes. Hoeveel bessen gaan in elk bakje?'),
  boxes: line('Pip fills {a} boxes with {b} apples each. She sells {c} apples. How many are left?',
    'Pip vult {a} kisten met elk {b} appels. Ze verkoopt {c} appels. Hoeveel appels zijn er nog?'),
  buns: line('There are {a} rolls. Pip saves {b} for tomorrow. She shares the rest equally among {c} friends. How many each?',
    'Er zijn {a} broodjes. Pip bewaart er {b} voor morgen. Ze verdeelt de rest eerlijk over {c} vrienden. Hoeveel krijgt ieder?'),
  stars: line('Olli sees {a} stars. A cloud hides {b}. How many can Olli still see?',
    'Olli ziet {a} sterren. Een wolk bedekt er {b}. Hoeveel sterren ziet Olli nog?'),
  shells: line('Olli finds {a} white shells and {b} pink ones. How many shells did Olli find?',
    'Olli vindt {a} witte en {b} roze schelpen. Hoeveel schelpen vindt Olli in totaal?'),
  stamps: line('Olli had some stamps. After using {b}, there are {a} left. How many did Olli have at first?',
    'Olli plakt {b} postzegels op brieven en heeft er nog {a} over. Hoeveel had Olli er eerst?'),
  candles: line('A path has {a} candles. The next one has {b} more than that. How many are on the second path?',
    'Op een pad staan {a} kaarsen. Op het tweede pad staan er {b} meer. Hoeveel staan er op het tweede pad?'),
  minutes: line('The sky show starts at 19:45. It lasts {a} minutes. How many minutes past eight does it end?',
    'De sterrenshow begint om 19.45 uur. Hij duurt {a} minuten. Hoeveel minuten na acht uur is de show afgelopen?'),
  ribbon: line('Olli has {a} cm of ribbon. Each kite needs {b} cm. After {c} kites, how many centimetres are left?',
    'Olli heeft {a} cm lint. Voor elke vlieger is {b} cm nodig. Hoeveel centimeter is er over na {c} vliegers?'),
  join: line('Put the two groups together.', 'Voeg de twee groepjes samen.'),
  left: line('Start with everything. Take away what went.', 'Begin met alles. Haal eraf wat weggaat.'),
  missing: line('What is missing between these two numbers?', 'Hoeveel zit er tussen die twee aantallen?'),
  groups: line('Each group has the same amount.', 'In elk groepje zit evenveel.'),
  split: line('Split the total into equal groups.', 'Verdeel het totaal in gelijke groepjes.'),
  before: line('Put the used stamps back in your mind.', 'Leg de gebruikte zegels in gedachten terug.'),
  more: line('Start with the first path and add the extra candles.', 'Begin met het eerste pad. Tel de extra kaarsen erbij.'),
  clock: line('From 19:45 to 20:00 takes 15 minutes.', 'Van 19.45 tot 20.00 uur is een kwartier.'),
  cost: line('First find what all the tickets cost.', 'Wat kosten de kaartjes samen?'),
  walked: line('First find how far Dot walked.', 'Hoe ver liep Dot in totaal?'),
  packed: line('First find how many apples Pip packed.', 'Hoeveel appels zitten er eerst in alle kisten?'),
  today: line('First find how many rolls are for today.', 'Hoeveel broodjes zijn er voor vandaag?'),
  used: line('First find how much ribbon the kites used.', 'Hoeveel lint is er in totaal gebruikt?'),
  add: line('Count on from the bigger number.', 'Tel verder vanaf het grootste getal.'),
  subtract: line('Count up from the smaller number to the bigger one.', 'Tel van het kleinste getal door tot het grootste.'),
  multiply: line('Make equal groups and count in jumps.', 'Maak gelijke groepjes. Tel met sprongen.'),
  divide: line('Give each group one at a time.', 'Geef elk groepje steeds één.'),
};

const stories = {
  mill: [['boats', 'ducks'], ['gap', 'passengers'], ['tickets', 'trail']],
  bloom: [['seeds', 'pears'], ['flowers', 'moreFlowers', 'berries'], ['boxes', 'buns']],
  cape: [['stars', 'shells'], ['stamps', 'candles'], ['minutes', 'ribbon']],
};

export const operators = {
  '+': { run: (a, b) => a + b, tip: 'add' },
  '−': { run: (a, b) => a - b, tip: 'subtract' },
  '×': { run: (a, b) => a * b, tip: 'multiply' },
  '÷': { run: (a, b) => a / b, tip: 'divide' },
};

export function step(a, op, b, hint) {
  return { a, op, b, hint, expression: `${a} ${op} ${b}`, answer: operators[op].run(a, b) };
}

export function letter(town, level, round, rng) {
  const variants = stories[town][level];
  const id = variants[round % variants.length];
  const n = (a, b) => rng.int(a, b);
  let a = n(4, 6), b = n(2, 4), c = 0;
  let steps;
  switch (id) {
    case 'boats': case 'seeds': case 'shells':
      steps = [step(a, '+', b, 'join')]; break;
    case 'ducks': case 'pears': case 'stars':
      a = n(7, 10);
      steps = [step(a, '−', b, 'left')]; break;
    case 'gap':
      a = n(14, 22); b = n(6, 12);
      steps = [step(a, '−', b, 'missing')]; break;
    case 'flowers': case 'moreFlowers':
      // Leave space for a row of individual flowers even on the smallest
      // phone. Avoid making the difference equal the given smaller bunch.
      a = round < 2 ? 14 : n(10, 15);
      b = round < 2 ? 6 : n(3, 7);
      if (a === 2 * b) b--;
      steps = id === 'moreFlowers' ? [step(a, '+', b, 'moreFlowersRead')] : [step(a, '−', b, 'missing')]; break;
    case 'passengers':
      steps = [step(a, '×', b, 'groups')]; break;
    case 'berries':
      a = n(3, 6) * b;
      steps = [step(a, '÷', b, 'split')]; break;
    case 'stamps': case 'candles':
      a = n(8, 17); b = n(3, 8);
      steps = [step(a, '+', b, id === 'stamps' ? 'before' : 'more')]; break;
    case 'tickets':
      c = a * b < 20 ? 20 : 50;
      steps = [step(a, '×', b, 'cost'), step(c, '−', a * b, 'left')]; break;
    case 'trail':
      a = n(5, 9) * 100; b = n(5, 12) * 10; c = n(12, 21) * 10;
      steps = [step(b, '+', c, 'walked'), step(a, '−', b + c, 'left')]; break;
    case 'boxes':
      b = n(5, 9); c = n(8, 16);
      steps = [step(a, '×', b, 'packed'), step(a * b, '−', c, 'left')]; break;
    case 'buns':
      c = n(3, 6); a = n(4, 8) * c + b;
      steps = [step(a, '−', b, 'today'), step(a - b, '÷', c, 'split')]; break;
    case 'minutes':
      a = n(5, 10) * 5;
      steps = [step(a, '−', 15, 'clock')]; break;
    case 'ribbon':
      a = 100; b = n(6, 13); c = n(3, 6);
      steps = [step(c, '×', b, 'used'), step(a, '−', b * c, 'left')]; break;
  }
  return { id, vars: { a, b, c }, steps };
}
