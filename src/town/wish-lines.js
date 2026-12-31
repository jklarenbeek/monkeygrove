import { say as s } from '../atlas/paper.js';
import { wishChecks } from './plan.js';

// The three wishes for a street party, in words. `near` says which plots lie next to each other.
export function wishes({ tiles, index, info, near }) {
  const labels = [
    s('Verbind de twee vlaggen met een weg.', 'Join both flags with a road.'),
    s('Plek voor 6 buren langs de weg. Per huis 3.', 'Room for 6 by the road. Each house holds 3.'),
    s('Maak minstens een vijfde van 25 vakjes groen.', 'Make at least a fifth of 25 plots green.'),
    s('Zorg voor 4 stroom en genoeg voor alles.', 'Supply 4 power and cover all needs.'),
    s('Bouw een veranda naast een huis.', 'Put a porch next to a house.'),
    s('Verkoop 4 ijsjes. Elke salon verkoopt er 2.', 'Sell 4 ice creams. Each shop sells 2.'),
    s('Plek voor 12. Een flat telt als twee huizen.', 'Room for 12. Flats count as two houses.'),
    s('Maak minstens 40% van de 25 vakjes groen.', 'Make at least 40% of the 25 plots green.'),
    s('Ruimte voor 9 buren en 6 groene vakjes.', 'Room for 9 neighbours and 6 green plots.'),
  ];
  return wishChecks(tiles, index, info, near).map(([met, i]) => [met, labels[i]]);
}
