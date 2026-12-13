// Both choices are things in the story. Only one answers its question.
// Each row has a goal, a tempting different quantity, a reading prompt and
// a sentence that puts the answer back in the story with the right units.
const targets = {
  boats: [
    ['All boats now', 'Alle boten nu'], ['New boats', 'Nieuwe boten'],
    ['The first boats are still there.', 'De eerste boten liggen er ook nog.'],
    ['Now {n} boats are at the mill.', 'Nu liggen er {n} boten bij de molen.'],
  ],
  ducks: [
    ['On the log', 'Op de tak'], ['In the water', 'In het water'],
    ['Look for the ducks that stayed.', 'Welke eenden bleven zitten?'],
    ['{n} on the log and {b} in the water make {a}.', '{n} op de tak en {b} in het water. Samen {a}.'],
  ],
  gap: [
    ['Still needed', 'Nog nodig'], ['Already laid', 'Al gelegd'],
    ['Which planks are still missing?', 'Welke planken ontbreken nog?'],
    ['With {n} more planks Tuk has all {a}.', 'Met nog {n} planken heeft Tuk er precies {a}.'],
  ],
  passengers: [
    ['All friends', 'Alle vrienden'], ['In one boat', 'In één boot'],
    ['Think of everyone sailing.', 'Wie varen er allemaal mee?'],
    ['{n} friends fit in {a} boats with {b} in each.', '{n} vrienden in {a} boten. In elke boot zitten er {b}.'],
  ],
  tickets: [
    ['Change', 'Wisselgeld'], ['Total cost', 'De prijs'],
    ['Who gets money back?', 'Welk bedrag krijgt Tuk terug?'],
    ['Tuk pays €{mid} and gets €{n} back. That makes €{c}.', 'De kaartjes kosten €{mid}. Met €{n} terug is dat €{c}.'],
  ],
  trail: [
    ['Still to go', 'Nog te gaan'], ['Walked so far', 'Al gelopen'],
    ['Imagine you stop where Dot is now.', 'Ga staan waar Dot nu is. Waar is de molen?'],
    ['{mid} m walked and {n} m to go. The whole walk is {a} m.', 'Al {mid} m gelopen en nog {n} m te gaan. Samen {a} m.'],
  ],
  seeds: [
    ['All seeds', 'Alle zaadjes'], ['First seeds', 'Eerste zaadjes'],
    ['Think of both times Pip planted.', 'Denk aan beide keren dat Pip zaaide.'],
    ['Pip planted {n} seeds in all.', 'Pip heeft in totaal {n} zaadjes geplant.'],
  ],
  pears: [
    ['Pip’s pears', 'Van Pip'], ['Dot’s pears', 'Van Dot'],
    ['Who keeps the pears?', 'Wie houdt de peren zelf?'],
    ['Pip has {n} pears and Dot has {b}. Together they have {a}.', 'Pip heeft er {n} en Dot heeft er {b}. Samen {a} peren.'],
  ],
  flowers: [
    ['The difference', 'Het verschil'], ['Both bunches', 'Alles samen'],
    ['Match one of Pip’s flowers with each of Dot’s.', 'Leg bij elke bloem van Dot een bloem van Pip.'],
    ['Pip has {n} more. Adding {n} to Dot’s {b} gives {a}.', 'Pip heeft er {n} meer. Met {n} erbij gaat Dot van {b} naar {a}.'],
  ],
  moreFlowers: [
    ['Dot’s flowers', 'Van Dot'], ['The difference', 'Het verschil'],
    ['Dot has as many as Pip and some extra.', 'Dot heeft er evenveel als Pip en nog wat extra.'],
    ['Dot has {n}. That is {b} more than Pip’s {a}.', 'Dot heeft er {n}. Dat is {b} meer dan de {a} van Pip.'],
  ],
  berries: [
    ['In one bowl', 'In één bakje'], ['All berries', 'Alle bessen'],
    ['What would you find in just one bowl?', 'Kijk in één bakje. Hoeveel zitten daarin?'],
    ['{n} in each of {b} bowls makes {a} berries.', '{b} bakjes met elk {n} bessen. Samen {a} bessen.'],
  ],
  boxes: [
    ['Apples left', 'Nog over'], ['Apples sold', 'Verkocht'],
    ['Which apples are still with Pip?', 'Welke appels heeft Pip nog?'],
    ['{n} left and {c} sold. There were {mid} apples.', '{n} over en {c} verkocht. Eerst waren er {mid} appels.'],
  ],
  buns: [
    ['For one friend', 'Per vriend'], ['For tomorrow', 'Voor morgen'],
    ['What will one friend get today?', 'Wat krijgt één vriend vandaag?'],
    ['{n} rolls each use {mid} rolls. {b} are saved for tomorrow.', 'Elk {n} broodjes. Dat zijn er {mid} voor vandaag en {b} voor morgen.'],
  ],
  stars: [
    ['Still visible', 'Nog te zien'], ['Hidden', 'Verstopt'],
    ['Where can Olli still see stars?', 'Welke sterren ziet Olli nog?'],
    ['{n} visible and {b} hidden. That makes {a} stars.', '{n} te zien en {b} verstopt. Samen {a} sterren.'],
  ],
  shells: [
    ['Both colours', 'Beide kleuren'], ['White only', 'Alleen witte'],
    ['All the shells go in one bucket.', 'Alle schelpen gaan in één emmer.'],
    ['The white and pink shells together make {n}.', 'Met de witte en de roze samen zijn het {n} schelpen.'],
  ],
  stamps: [
    ['At first', 'Eerst'], ['Left over', 'Nu over'],
    ['Imagine the moment before the first letter.', 'Denk aan het moment vóór de eerste brief.'],
    ['Olli started with {n} stamps. Using {b} leaves {a}.', 'Eerst {n} zegels. Na het plakken van {b} blijven er {a} over.'],
  ],
  candles: [
    ['Second path', 'Tweede pad'], ['Both paths', 'Beide paden'],
    ['Which path does the question mention?', 'Over welk pad gaat de vraag?'],
    ['{n} on the second path. That is {b} more than {a}.', 'Op het tweede pad staan er {n}. Dat is {b} meer dan {a}.'],
  ],
  minutes: [
    ['Past eight', 'Na acht uur'], ['Whole show', 'Hele show'],
    ['Imagine the clock just struck eight.', 'Stel je voor dat de klok net acht slaat.'],
    ['15 minutes before eight and {n} after. The show lasts {a} minutes.', '15 minuten voor acht en {n} erna. De show duurt {a} minuten.'],
  ],
  ribbon: [
    ['Ribbon left', 'Lint over'], ['Ribbon used', 'Lint gebruikt'],
    ['Look at the roll after the last kite.', 'Kijk naar de rol na de laatste vlieger.'],
    ['{mid} cm on the kites plus {n} cm left makes {a} cm.', '{mid} cm aan de vliegers en {n} cm over. Samen {a} cm.'],
  ],
};

const parts = ['Goal', 'Other', 'Read', 'Check'];
export const reading = Object.fromEntries(Object.entries(targets).flatMap(([id, lines]) =>
  lines.map(([en, nl], i) => [id + parts[i], { en, nl }])));

export function sentences(text) {
  // A full stop inside a Dutch time like 19.45 is not a sentence boundary.
  return text.split(/(?<=[.!?])\s+/);
}

export function meaning(id, rng) {
  const answer = id + 'Goal';
  return { meaning: true, hint: id + 'Read', answer, options: rng.shuffle([answer, id + 'Other']) };
}

export function reflection(q, say) {
  return say(q.id + 'Check', { ...q.vars, n: q.steps.at(-1).answer, mid: q.steps[0].answer });
}
