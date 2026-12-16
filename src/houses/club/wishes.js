// What the guests of Party Night ask for, in whole sentences. The ids are those in ./puzzles.js.
import { say } from '../../atlas/paper.js';

export const guests = [
  { id: 'kitten', icon: '🐱' },
  { id: 'turtle', icon: '🐢' },
  { id: 'owl', icon: '🦉' },
  { id: 'dragon', icon: '🐉' },
];
export const wishes = {
  drums: () => say('Ik wil alleen de trommels horen!', 'I only want to hear the drums!'),
  hush: () => say('Mag de gitaar even stil? De rest speelt door.', 'Can the guitar be silent for a while? The others play on.'),
  sing: () => say('Ik wil meezingen. Alleen gitaar en melodie, graag.', 'I want to sing along. Just guitar and tune, please.'),
  baby: () => say('Mijn kleintje slaapt. Alles mag, maar geen trommels.', 'My little one is asleep. Anything goes, but no drums.'),
  boom: () => say('Alleen de bas! Die voel ik in mijn buik.', 'Just the bass! I can feel it in my tummy.'),
  all: () => say('Iedereen moet meedoen!', 'Everybody has to join in!'),
  belly: () => say('Zet de bas hard en al het andere zacht.', 'Turn the bass up loud and everything else down soft.'),
  bird: () => say('Laat de melodie hard fluiten. Trommel en gitaar zacht, en geen bas.', 'Let the tune whistle loudly. Drum and guitar soft, and no bass.'),
  feet: () => say('Stampen! Trommel en bas hard, gitaar en melodie stil.', 'Time to stamp! Drum and bass loud, guitar and tune silent.'),
  night: () => say('Ssst, het is laat. Iedereen speelt mee, maar zacht.', 'Shh, it is late. Everybody plays, but softly.'),
  boss: () => say('De gitaar is de baas: hard! Bas en melodie zacht, geen trommels.', 'The guitar is the boss: loud! Bass and tune soft, no drums.'),
  turtle: () => say('Dat gaat me te snel! Iedereen speelt mee, maar langzamer.', 'That is too fast for me! Everybody plays, but slower.'),
  rabbit: () => say('Sneller! En zonder gitaar, de rest speelt mee.', 'Faster! And without the guitar, all the others play.'),
  moon: () => say('Een langzame dans onder de maan. Alleen de melodie is hard, de rest zacht.', 'A slow dance under the moon. Only the tune is loud, the rest soft.'),
  race: () => say('Wie rent er mee? Sneller, met trommel en bas hard en verder niemand.', 'Who will run with me? Faster, with drum and bass loud and nobody else.'),
  half: () => say('De helft van de band speelt hard en de andere helft is stil. De bas is hard.', 'Half of the band plays loud and the other half is silent. The bass is loud.'),
  mixed: () => say('Een kwart speelt hard en dat is de trommel. De helft speelt zacht. De rest is stil.', 'A quarter plays loud, and that is the drum. Half of them play softly. The rest are silent.'),
  more: () => say('Niemand is stil. Er spelen er meer hard dan zacht, maar de melodie is zacht.', 'Nobody is silent. More of them play loud than soft, but the tune is soft.'),
  quarter: () => say('Maak het een kwart sneller. En ik wil de melodie kunnen horen.', 'Make it a quarter faster. And I want to be able to hear the tune.'),
  slower: () => say('Maak het een kwart langzamer. En ik wil de melodie kunnen horen.', 'Make it a quarter slower. And I want to be able to hear the tune.'),
};
