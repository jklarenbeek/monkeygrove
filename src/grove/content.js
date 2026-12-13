// Indices are in existing saves. Keep the spare-coconut voyage at 4.
// A child can try a different picnic without repeating a known answer.
export const tasks = [
  { scene: 'ferry', total: 4, groups: 2 },
  { scene: 'ferry', total: 6, groups: 2 },
  { scene: 'ferry', total: 8, groups: 2 },
  { scene: 'picnic', total: 12, groups: 3 },
  { scene: 'ferry', total: 9, groups: 2 },
  { scene: 'picnic', total: 9, groups: 3 },
  { scene: 'ferry', total: 10, groups: 2 },
  { scene: 'ferry', total: 7, groups: 2 },
  { scene: 'ferry', total: 12, groups: 2 },
  { scene: 'ferry', total: 11, groups: 2 },
  { scene: 'picnic', total: 6, groups: 3 },
];
export const nextTrip = [1, 2, 3, 4, 1, 4];
export const otherPicnic = { 3: 5, 5: 3 };
// Keep the first crossing and picnic together. After that, a spare or a
// third plate is a new challenge. Change the quantity for supported tries.
export function voyageAfter(index, row) {
  const preferred = nextTrip[index];
  if (index < 4 && !row.recent.includes(preferred)) return preferred;
  const pool = row.run < 0 || !row.level ? [10, 0, 1, 2, 5, 6, 3, 7, 4]
    : [6, 5, 7, 8, 9, 3, 4, 2, 10, 1];
  return pool.find((i) => !row.recent.includes(i));
}

export function alternativeTrip(index, next, row) {
  // A requested picnic replay keeps the familiar nine/twelve comparison.
  const choices = tasks[index].scene === 'picnic' ? [5, 3, 10] : [2, 1, 6, 0, 8, 4, 7, 9];
  const options = choices.filter((i) => i !== next && i !== index);
  if (options.includes(otherPicnic[index])) return otherPicnic[index];
  return options.find((i) => !row.recent.includes(i)) ?? options.at(-1);
}

export const allowedHints = ['compare', 'pair', 'small'];
const line = (en, nl) => ({ en, nl });
export function earlyYears(c) {
  return c.stageSource === 'parent' ? ['grade_1', 'grade_2'].includes(c.confirmedStage)
    : [1, 2].includes(c.groep) || (!c.groep && c.ageAtStart != null && c.ageAtStart <= 5);
}

export const cues = {
  ferry: line('Share the coconuts fairly. Tap a basket.', 'Verdeel de kokosnoten eerlijk. Tik op een mandje.'),
  picnic: line('Tap a plate. Give everyone the same number of rolls.', 'Tik op een bord. Geef ieder evenveel broodjes.'),
  guide: line('One each. Tap the plate with the arrow.', 'Ieder één. Tik op het bord bij de pijl.'),
  guideLess: line('Who has the fewest? Tap their plate.', 'Wie heeft het minst? Tik daar.'),
  guideMove: line('Tap the arrow to move one roll.', 'Tik op de pijl om één broodje te verplaatsen.'),
  carryOn: line('Equal so far! Can you share the rest?', 'Nu is het gelijk! Verdeel jij de rest?'),
  repair: line('Tap a plate with fewer rolls to move one.', 'Tik op het bord met de minste broodjes.'),
  show: line('Show me', 'Doe voor'),
  alone: line('My turn', 'Zelf doen'),
  suggested: line('Try plate {i}', 'Probeer bord {i}'),
  another: line('Try {n}', 'Met {n}'),
  move: line('Tap a smaller pile to move one.', 'Tik op een kleiner stapeltje om er één te verplaatsen.'),
  compare: line('Which friend has more?', 'Wie heeft er meer?'),
  equal: line('Can each friend have one more?', 'Kan iedereen er nog één bij krijgen?'),
  deal: line('Give one to each friend first.', 'Geef eerst iedereen één.'),
  pair: line('One each. Which dots have no partner?', 'Ieder één. Welke stip mist een maatje?'),
  small: line('Try four. One each, then one each again.', 'Probeer vier. Ieder één en dan nog eens.'),
  spare: line('Share as many as you can. What stays ashore?', 'Geef zoveel mogelijk. Wat blijft aan de kant?'),
  leave: line('Leave one ashore', 'Laat één aan de kant'),
  hintSpare: line('Is there enough for one more each?', 'Is er nog genoeg voor ieder één?'),
  win: line('The harbour is lit! {n} each.', 'Het havenlicht brandt! Ieder {n}.'),
  picnicWin: line('Picnic time! {n} rolls each.', 'Smullen maar! Ieder {n} broodjes.'),
  spareWin: line('{n} each. One stays ashore!', 'Ieder {n}. Eén blijft aan de kant!'),
  ashore: line('1 stays ashore', '1 aan de kant'),
  left: line('{n} left', 'Nog {n}'),
  basket: line('Basket {i}, {n} coconuts', 'Mandje {i}, {n} kokosnoten'),
  plate: line('Plate {i}, {n} rolls', 'Bordje {i}, {n} broodjes'),
  undoSpare: line('One too many? Tap Undo.', 'Eén te veel? Tik op Terug.'),
  undo: line('Undo', 'Terug'),
  help: line('Help', 'Help'),
  harder: line('Harder', 'Moeilijker'),
  easier: line('Easier', 'Makkelijker'),
  rest: line('Rest', 'Rust'),
  home: line('Island', 'Eiland'),
  again: line('Again', 'Nog eens'),
  play: line('Go sailing', 'Ga varen'),
  more: line('Next trip', 'Verder'),
  feast: line('Picnic', 'Picknick'),
  toast: line('Only saved for now', 'Alleen nu bewaard'),
};
