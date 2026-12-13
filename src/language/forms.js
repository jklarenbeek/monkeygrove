import { write } from './items.js';

// Inflected forms are reviewed as a set. No guessing a Dutch stem by
// dropping the last two letters of the infinitive (varen, leven, reizen).
const verbs = [
  [
    ['spelen', 'speel', 'speelt', 'op de fluit'],
    ['rusten', 'rust', 'rust', 'in de hangmat'],
    ['varen', 'vaar', 'vaart', 'naar Maanbaai'],
    ['lopen', 'loop', 'loopt', 'door het bos'],
  ], [
    ['wachten', 'wachtte', 'gewacht', 'op de pont', 't'],
    ['leven', 'leefde', 'geleefd', 'op zee', 'v'],
    ['fietsen', 'fietste', 'gefietst', 'in de duinen', 's'],
    ['bouwen', 'bouwde', 'gebouwd', 'aan het vlot', 'w'],
  ], [
    ['leiden', 'leid', 'leidt', 'de tocht', 'geleid'],
    ['redden', 'red', 'redt', 'het krabje', 'gered'],
    ['beantwoorden', 'beantwoord', 'beantwoordt', 'de brief', 'beantwoord'],
    ['melden', 'meld', 'meldt', 'de vertraging', 'gemeld'],
  ],
];

function conjugate([inf, one, two, tail, extra], i) {
  const ask = (text, answer, hint, why, time = 'tegenwoordige') =>
    write('verb', `${text} Vul ${inf} in de ${time} tijd in.`, answer, hint, why);
  const singular = one === two ? 'De stam eindigt al op een t. Een tweede t is overbodig.' :
    `Bij zij schrijf je hier de stam ${one} plus een t.`;
  if (i === 0) return [
    ask(`Ik … ${tail}.`, one, 'Zoek de ik-vorm.', `Bij ik schrijf je de stam ${one}.`),
    ask(`Mimi … ${tail}.`, two, 'Vervang Mimi door zij.', singular),
    ask(`Wij … ${tail}.`, inf, 'Hoeveel mensen zijn het?', `Bij wij gebruik je het hele werkwoord ${inf}.`),
  ];
  if (i === 1) {
    const hint = `Kijk naar de ${extra} voor -en in ${inf}. Hoort die bij ’t kofschip?`;
    const why = `De ${extra} zit ${one.endsWith('de') ? 'niet ' : ''}in ’t kofschip. De uitgang is -${one.slice(-2)}.`;
    return [
      ask(`Gisteren … ik ${tail}.`, one, hint, why, 'verleden'),
      ask(`Wij … vroeger ${tail}.`, one + 'n', hint, why + ' In het meervoud komt er nog een n bij.', 'verleden'),
      write('verb', `Ik heb ${tail} … Vul het voltooid deelwoord van ${inf} in.`, two,
        `Denk aan de verleden tijd van ${inf}.`, `Bij ${one} hoort ${two}. De laatste letter is een ${two.at(-1)}.`),
    ];
  }
  return [
    ask(`Mimi … ${tail}.`, two, 'Wat komt er bij de stam in de derde persoon?', singular),
    ask(`Waarom … jij ${tail}?`, one, 'Waar staat jij ten opzichte van de persoonsvorm?', `Als jij als onderwerp achter de persoonsvorm staat, vervalt de extra t. De d van ${one} blijft.`),
    write('verb', `Mimi heeft ${tail} … Vul het voltooid deelwoord van ${inf} in.`, extra,
      'Heeft is de persoonsvorm. Wat gebeurde er gisteren?', `De verleden tijd is ${one}de. Het deelwoord ${extra} eindigt op d.`),
  ];
}

const words = [
  [['hond', 'honden'], ['boot', 'boten'], ['paard', 'paarden'], ['muis', 'muizen'], ['brief', 'brieven'], ['ring', 'ringen']],
  [['…irkel', 'cirkel'], ['poli…', 'politie'], ['vakan…', 'vakantie'], ['…itroen', 'citroen'], ['sta…', 'station'], ['…ircus', 'circus']],
  [['cad…', 'cadeau'], ['r…te', 'route'], ['hist…sch', 'historisch'], ['bur…', 'bureau'], ['chauff…', 'chauffeur'], ['…theek', 'apotheek']],
];

function spelling([word, form], i) {
  if (i === 0) return write('spell', `Eén ${word}, twee …`, form,
    'Zeg het meervoud hardop. Welke klanken veranderen?', `Het meervoud van ${word} is ${form}. Vergelijk het einde van beide woorden.`);
  const context = ({
    cirkel: 'een ronde vorm', politie: 'hulpdienst in uniform', vakantie: 'vrije tijd van school',
    citroen: 'gele, zure vrucht', station: 'plek waar de trein stopt', circus: 'tent met acrobaten',
    cadeau: 'geschenk', route: 'weg die je volgt', historisch: 'uit de geschiedenis', bureau: 'schrijftafel',
    chauffeur: 'bestuurder van een auto', apotheek: 'winkel voor medicijnen',
  })[form];
  return write('spell', `Schrijf het hele woord. ${word} (${context})`, form,
    i === 1 ? 'Denk aan woorden met c of ti.' : 'Soms schrijf je een klank anders dan je hem hoort.',
    `In ${form} schrijf je op de open plek ${form.slice(word.indexOf('…'), form.length - word.split('…')[1].length)}.`);
}

export const forms = verbs.map((rows, i) => [
  ...rows.flatMap(row => conjugate(row, i)), ...words[i].map(row => spelling(row, i)),
]);
