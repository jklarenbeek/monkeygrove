import { built } from './chart.js';

// A small picture of one island, for the shelf.
export const chart = land => `<svg aria-hidden="true" viewBox="-30 -26 60 52" fill="none" stroke-linecap="round">${built(land, 27)}</svg>`;
