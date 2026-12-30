const line = (en, nl) => ({ en, nl });
export const clues = {
  feet: line('I hear {a} ducks on the roof. How many webbed feet are up there?',
    'Ik hoor {a} eenden op het dak. Hoeveel zwemvoeten staan daar?'),
  pair: line('Both my pockets have the same number of stones. I have {a} stones in all. How many in one pocket?',
    'In mijn twee zakken zitten evenveel steentjes. Samen zijn het er {a}. Hoeveel zitten er in één zak?'),
  trailNum: line('I hop in equal jumps. Which number is missing? {a} · {b} · ? · {c}',
    'Ik maak gelijke sprongen. Welk getal ontbreekt? {a} · {b} · ? · {c}'),
  queue: line('In the ferry queue, {a} animals are ahead of me and {b} behind. How many are in the queue?',
    'In de rij voor de boot staan {a} dieren voor me en {b} achter me. Hoeveel dieren staan er in de rij?'),
  legs: line('There are {a} animals, ducks and rabbits. I count {b} feet. How many rabbits?',
    'Ik zie {a} dieren, eenden en konijnen. Ik tel {b} poten. Hoeveel konijnen zijn er?'),
  current: line('A log floats {a} m forward and drifts {b} m back each minute. How far ahead after {c} whole minutes?',
    'Een tak drijft elke minuut {a} m vooruit en {b} m terug. Hoeveel meter is hij na {c} hele minuten verder?'),
  corners: line('I have three straight sides. How many corners do I have?',
    'Ik heb drie rechte zijden. Hoeveel hoeken heb ik?'),
  middle: line('My neighbours are {a} and {b} on the number line. Who am I?',
    'Mijn buren op de getallenlijn zijn {a} en {b}. Wie ben ik?'),
  twins: line('Two identical baskets and one loose pear make {a} pears. How many in each basket?',
    'Twee even volle mandjes en één losse peer zijn samen {a} peren. Hoeveel peren zitten er in elk mandje?'),
  even: line('I am even. I am greater than {a} and smaller than {b}. Who am I?',
    'Ik ben even. Ik ben groter dan {a} en kleiner dan {b}. Wie ben ik?'),
  fence: line('A straight fence has {a} posts. Each gap is {b} m wide. How long is the fence in metres?',
    'Langs een rechte lijn staan {a} palen. Tussen elke twee palen zit {b} m. Hoeveel meter van de eerste tot de laatste?'),
  reverse: line('Think of my number. Double it, then add {a}. You get {b}. What was my number?',
    'Ik verdubbel mijn getal en tel er {a} bij op. Nu heb ik {b}. Welk getal had ik eerst?'),
  moon: line('The moon hides a number. It is one less than {a}. What is it?',
    'De maan verstopt een getal. Het is één minder dan {a}. Welk getal is het?'),
  eyes: line('I see {a} pairs of glowing eyes. How many eyes is that?',
    'Ik zie {a} paar lichtgevende ogen. Hoeveel ogen zijn dat?'),
  time: line('The big hand points to 6. The small hand is between {a} and {b}. How many minutes until the next hour?',
    'De grote wijzer staat op de 6. De kleine staat tussen {a} en {b}. Hoeveel minuten tot het volgende hele uur?'),
  down: line('The stars blink in equal steps. What comes next? {a} · {b} · {c} · ?',
    'De sterren knipperen in gelijke stappen. Wat komt hierna? {a} · {b} · {c} · ?'),
  digits: line('I have two digits. My tens digit is {a}. My digits add up to {b}. Who am I?',
    'Ik heb twee cijfers. Mijn eerste cijfer is {a}. Samen zijn mijn cijfers {b}. Welk getal ben ik?'),
  lamps: line('One lamp flashes every {a} seconds, another every {b}. They flash together now. After how many seconds will that happen again?',
    'Een lamp flitst elke {a} seconden, de andere elke {b}. Nu flitsen ze tegelijk. Na hoeveel seconden weer voor het eerst?'),
  twice: line('Count in twos.', 'Tel met sprongen van twee.'),
  half: line('Deal one to each side in turn.', 'Geef om de beurt één aan elke kant.'),
  skip: line('Compare the first two numbers.', 'Kijk hoe groot de eerste sprong is.'),
  self: line('Remember the animal speaking.', 'Denk ook aan het dier dat dit vertelt.'),
  extraFeet: line('Start with two feet each. Each rabbit needs two more.', 'Begin met twee poten per dier. Een konijn heeft er twee extra.'),
  minute: line('What is the change in one minute?', 'Hoeveel komt de tak in één minuut verder?'),
  draw: line('Trace a triangle with your finger.', 'Teken een driehoek met je vinger.'),
  neighbour: line('Take one step from the smaller number.', 'Ga één stap vooruit vanaf het kleinste getal.'),
  loose: line('Set the loose pear aside first.', 'Leg die losse peer eerst apart.'),
  pairs: line('An even number makes pairs with none left.', 'Bij een even getal blijft niemand alleen over.'),
  gaps: line('Two posts make just one gap.', 'Tussen twee palen zit maar één ruimte.'),
  undo: line('Undo the addition first.', 'Haal er eerst af wat erbij kwam.'),
  oneBack: line('Take one step back.', 'Ga één stap terug.'),
  halfHour: line('The big hand is halfway round.', 'De grote wijzer is halverwege de cirkel.'),
  tens: line('Subtract the first digit to find the second.', 'Trek het eerste cijfer van de som af.'),
  multiples: line('Count in both rhythms. Where do they meet?', 'Tel met beide sprongen. Wanneer kom je op hetzelfde getal?'),
};

const riddles = {
  mill: [['feet', 'pair'], ['trailNum', 'queue'], ['legs', 'current']],
  bloom: [['middle', 'corners'], ['twins', 'even'], ['fence', 'reverse']],
  cape: [['eyes', 'moon'], ['down', 'time'], ['digits', 'lamps']],
};

export function riddle(town, level, round, rng) {
  const id = riddles[town][level][round % 2];
  const n = (a, b) => rng.int(a, b);
  const a = n(2, 5), b = n(2, 4), c = n(3, 5);
  // The clue numbers are also the saved mark of a riddle just played (trail.js): an unused one stays as it is.
  const make = (answer, hint, x, y, z, wrong) => ({
    id, vars: { a: x, b: y, c: z }, answer, hint, wrong,
  });
  switch (id) {
    case 'feet': case 'eyes': return make(2 * a, 'twice', a);
    case 'pair': return make(a, 'half', 2 * a);
    case 'trailNum': return make(a + 2 * b, 'skip', a, a + b, a + 3 * b);
    case 'queue': return make(a + b + 1, 'self', a, b, undefined, { slip: -1 });
    case 'legs': return make(b, 'extraFeet', a + b, 2 * a + 4 * b, null);
    case 'current': return make(a * c, 'minute', a + b, b, c);
    case 'corners': return make(3, 'draw');
    case 'middle': return make(a + b, 'neighbour', a + b - 1, a + b + 1);
    case 'twins': return make(a + b, 'loose', 2 * (a + b) + 1);
    case 'even': return make(a * 2, 'pairs', a * 2 - 2, a * 2 + 2);
    case 'fence': return make(a * b, 'gaps', a + 1, b, null, { step: b, slip: 1 });
    case 'reverse': return make(a + c, 'undo', b, 2 * (a + c) + b);
    case 'moon': return make(a + b, 'oneBack', a + b + 1, undefined, undefined, { slip: 1 });
    case 'time': return make(30, 'halfHour', a, a + 1, null, { step: 5 });
    case 'down': return make(a, 'skip', a + 3 * b, a + 2 * b, a + b);
    case 'digits': return make(a * 10 + c, 'tens', a, a + c, null);
    case 'lamps': return make(a * (a + 1), 'multiples', a, a + 1, null, [2 * a + 1, 2 * (a + 1) + 1]);
  }
}
