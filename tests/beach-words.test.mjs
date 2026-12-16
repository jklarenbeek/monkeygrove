import { readFileSync } from 'node:fs';
import { parse } from 'espree';
import { describe, expect, it } from 'vitest';

const files = ['atlas/strand.js', 'atlas/facades.js', 'atlas/map.js', 'atlas/chart.js', 'houses/play.js', 'houses/rooms.js', 'houses/houses.js', 'houses/games.js',
  'atlas/buskers.js', 'houses/club/club.js', 'houses/club/games.js', 'houses/club/rhythms.js', 'houses/club/room.js', 'houses/club/wishes.js', 'atlas/hours.js', 'clock/clock.js', 'dress/room.js'];
const word = n => (n?.type === 'Literal' && typeof n.value === 'string' ? n.value : n?.type === 'TemplateLiteral' ? n.quasis.map(q => q.value.cooked).join('…') : null);

// Every Dutch and English pair: in a call to `say` (or `s` in the map), or in a table of names and lines.
function pairs(file) {
  const found = [];
  const visit = node => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(visit);
    if (node.type === 'CallExpression' && ['say', 's'].includes(node.callee.name) && word(node.arguments[1])) found.push([word(node.arguments[0]), word(node.arguments[1])]);
    if (node.type === 'ArrayExpression' && node.elements.length === 2 && (file.startsWith('houses/') || file.includes('strand')) && node.elements.every(e => word(e) && /\p{L}{2}/u.test(word(e)) && /^\p{Lu}/u.test(word(e)))) found.push(node.elements.map(word));
    for (const key of Object.keys(node)) if (key !== 'parent') visit(node[key]);
  };
  visit(parse(readFileSync('src/' + file, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' }));
  return found;
}

const texts = files.flatMap(pairs);

describe('every text of Music Beach', () => {
  it('is found by this scan', () => {
    const english = texts.map(([, en]) => en);
    for (const en of ['Crab Club', 'That song sounds different. Listen again.', 'Music Beach', 'My sail is only half finished!', 'Cha-cha-cha', 'What are you playing?', 'Everybody has to join in!', 'Fill exactly {0} of the glass.']) expect(english).toContain(en);
    expect(english.length).toBeGreaterThan(230);
  });
  it.each(['de', 'ru', 'es', 'pt', 'fr'])('has a translation in %s with the same slots', lang => {
    const { activities } = JSON.parse(readFileSync(`src/i18n/${lang}.json`, 'utf8'));
    const slots = text => [...new Set(text.match(/\{\d\}/g))].sort();
    expect(texts.filter(([, en]) => !activities[en]).map(([, en]) => en)).toEqual([]);
    for (const [, en] of texts) expect(slots(activities[en]), en).toEqual(slots(en));
  });
});
