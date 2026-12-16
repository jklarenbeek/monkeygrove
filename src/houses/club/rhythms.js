// The twelve rhythms the beach band can play. The order is the order of the bits in the save.
// `listen` names something you can really hear in src/music/beach/grooves.js.
const cuba = ['Cuba', 'Cuba'],
  jamaica = ['Jamaica', 'Jamaica'],
  trinidad = ['Trinidad en Tobago', 'Trinidad and Tobago'],
  antilles = ['Guadeloupe en Martinique', 'Guadeloupe and Martinique'];
export const rhythms = [
  { id: 'bossa', song: 'crab', icon: '🏖️', name: ['Bossa nova', 'Bossa nova'], from: ['Brazilië', 'Brazil'], listen: ['Zachte tikken op de rand van de trommel dansen tussen de tellen door.', 'Soft taps on the rim of the drum dance in between the beats.'] },
  { id: 'calypso', song: 'mango', icon: '🥭', name: ['Calypso', 'Calypso'], from: trinidad, listen: ['De bas huppelt en de gitaar ratelt vrolijk mee. Hierop worden verhalen gezongen.', 'The bass skips and the guitar chatters along. People sing stories to it.'] },
  { id: 'soca', song: 'goat', icon: '🎉', name: ['Soca', 'Soca'], from: trinidad, listen: ['Heel snel! Hierop spring je met carnaval de lucht in.', 'Very fast! This is what makes you jump at carnival.'] },
  { id: 'reggae', song: 'hammock', icon: '🌴', name: ['Reggae', 'Reggae'], from: jamaica, listen: ['De grote trom zwijgt op tel 1 en valt pas in op tel 3.', 'The big drum is silent on beat 1 and only comes in on beat 3.'] },
  { id: 'bolero', song: 'pier', icon: '🌹', name: ['Bolero', 'Bolero'], from: cuba, listen: ['Langzaam en zacht. De gitaar plukt de noten een voor een.', 'Slow and soft. The guitar picks the notes one by one.'] },
  { id: 'beguine', song: 'boats', icon: '⛵', name: ['Beguine', 'Beguine'], from: antilles, listen: ['Het wiegt als een bootje. De gitaar tikt vlak na de tel.', 'It rocks like a little boat. The guitar taps just after the beat.'] },
  { id: 'cha', song: 'coconut', icon: '👠', name: ['Chachacha', 'Cha-cha-cha'], from: cuba, listen: ['Je voeten doen: stap, stap, cha-cha-cha. De koebel telt mee.', 'Your feet go: step, step, cha-cha-cha. The cowbell counts along.'] },
  { id: 'ska', song: 'pelican', icon: '🎩', name: ['Ska', 'Ska'], from: jamaica, listen: ['De gitaar springt steeds precies tussen de tellen in.', 'The guitar always jumps in exactly between the beats.'] },
  { id: 'mambo', song: 'parrot', icon: '🦜', name: ['Mambo', 'Mambo'], from: cuba, listen: ['Het orgel danst zonder ophouden en de bas slaat tel 1 vaak over.', 'The organ never stops dancing and the bass often skips beat 1.'] },
  { id: 'zouk', song: 'firefly', icon: '✨', name: ['Zouk', 'Zouk'], from: antilles, listen: ['Het zwiert langzaam: lang, lang, kort.', 'It sways slowly: long, long, short.'] },
  { id: 'merengue', song: 'octopus', icon: '🐙', name: ['Merengue', 'Merengue'], from: ['Dominicaanse Republiek', 'Dominican Republic'], listen: ['De rasp ratelt door en de bas stapt op elke tel: links, rechts.', 'The scraper rattles on and the bass steps on every beat: left, right.'] },
  { id: 'swing', song: 'turtle', icon: '🐢', name: ['Swing', 'Swing'], from: ['Verenigde Staten', 'United States'], listen: ['De noten gaan lang-kort, lang-kort en de bas wandelt op elke tel.', 'The notes go long-short, long-short and the bass walks on every beat.'] },
];
// Rhythms that are easy to mix up stand in the same row.
export const families = [['bossa', 'bolero', 'beguine', 'zouk'], ['calypso', 'soca', 'mambo', 'merengue'], ['reggae', 'ska', 'cha', 'swing']];
