// What grows in a bed that is right: every row its own colour. Four rows of six are then
// four times six for the eye as well, and the count beside a row belongs to one colour.
import { makeProp } from '../entities.js';

// Neighbours differ in brightness too, for a child who sees no difference between red and green.
export const ROWS = ['#e8508c', '#ffdc4a', '#8a5fe0', '#ffffff', '#e8483f', '#a9dcff'];

export const flower = (row) => ({
  palette: { V: '#3f8f46', P: ROWS[row % ROWS.length], C: row % ROWS.length === 1 ? '#e8924f' : '#ffd23f' },
  layers: [
    ['...', '.V.'],
    ['...', '.V.'],
    ['.P.', 'PCP', '.P.'],
  ],
});

// Up to eighty of them at once, so none throws a shadow.
export const plant = (row) => makeProp(flower(row), .46, 'prop:row' + row % ROWS.length, { castShadow: false });
