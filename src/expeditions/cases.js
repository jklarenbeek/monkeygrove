import { second } from './second.js';
import { kit } from './kit.js';
import { architect, bridge } from './build.js';
import { trade, restaurant } from './trade.js';
import { weather, hotel } from './harbour.js';
import { detective } from './detective.js';

const missions = { architect, trade, hotel, restaurant, weather, detective, bridge };
export function mission({ role, grade, hard, round }, lang) {
  const create = round % 2 ? second[role] : missions[role];
  return { ...create(kit(role, grade, hard, Math.floor(round / 2), lang)), round };
}
