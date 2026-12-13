import { say as s } from '../atlas/paper.js';
import { kit } from './plan.js';

const names = [
  ['Zonnekade', 'Sun Pier'], ['Schelpenstrand', 'Shell Beach'], ['Palmpark', 'Palm Park'], ['Duikbaai', 'Dive Bay'],
  ['Koraaldorp', 'Coral Cove'], ['Mangoheuvel', 'Mango Hill'], ['Maanhaven', 'Moon Port'], ['Windduin', 'Breezy Dunes'],
];
export const name = i => s(...names[i % names.length]) + (i >= names.length ? ' ' + (1 + Math.floor(i / names.length)) : '');
export const label = id => s(...kit(id).name);

export function effect(id, r) {
  switch (id) {
    case 'factory': return s('2 stroom → 4 ijsjes', '2 power → 4 ice creams');
    case 'wind': return s('Levert 4 stroom.', 'Supplies 4 power.');
    case 'shop': return s('Verkoopt 2 ijsjes uit de fabriek.', 'Sells 2 ice creams from the factory.');
    case 'flat': return s('Plek voor 6 buren.', 'Room for 6 neighbours.');
    case 'home': case 'tree': return s('Plek voor 3 buren.', 'Room for 3 neighbours.');
    case 'shower': case 'spa': case 'wheel': case 'pool': return s('Kost 1 stroom.', 'Uses 1 power.');
    case 'garden': case 'park': case 'wood': return s('Groen', 'Green') + ' ' + r.green + '/25';
    case 'porch': return s('Gezellig naast een huis!', 'Cosy beside a house!');
    case 'fountain': return s('Gratis waterpret!', 'Free splashes!');
    default: return s('Van vlag naar vlag.', 'From flag to flag.');
  }
}
