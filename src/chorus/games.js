import { spread } from '../math/spread.js';
import { Rng } from '../rng.js';

// All activities are untimed. Sequence lengths, never reaction speed,
// choose the grade band. A replay varies the puzzle, keeping its rule.
const gcd = (a, b) => b ? gcd(b, a % b) : a;
export const together = (a, b) => a * b / gcd(a, b);
export const length = notes => notes.reduce((sum, n) => sum + Math.abs(n), 0);
const repeat = (pattern, n) => Array.from({ length: n }, (_, i) => pattern[i % pattern.length]);
export const notes = [60, 62, 64, 67, 69];
export const melody = [0, 2, 3, 4, 3, 2, 1, 0];

export function puzzle(id, grade, album) {
  const { plays, tune } = album, n = plays[id];
  const level = Math.min(2, (grade < 4 ? 0 : grade < 7 ? 1 : 2) + Math.floor((album.solo[id] || 0) / 2));
  const q = { id, level, input: [], helped: false };
  switch (id) {
    case 0: {
      const phrase = [[0, 1], [0, 1, 2], [0, 2, 1, 2]][level].map(v => (v + n) % 3);
      q.pattern = repeat(phrase, phrase.length * 2 + level + 1);
      q.given = q.pattern.length - (level + 1);
      break;
    }
    case 1:
      q.input = level === 0 && n % 2 === 0 ? [4] : [];
      q.count = level === 1 ? 3 + n % 2 : 4 - n % 2;
      break;
    case 2: {
      const sets = [[[2, 3], [2, 4]], [[3, 4], [4, 6], [3, 5]], [[4, 5], [6, 8], [5, 3]]][level];
      [q.a, q.b] = sets[n % sets.length];
      q.answer = together(q.a, q.b);
      q.size = [8, 16, 24][level];
      break;
    }
    case 3:
      q.size = level ? 8 : 4;
      q.taken = [1, 2, 2][level] + (n % 2);
      q.extra = level === 2 ? 2 : 0;
      q.answer = q.size - q.taken - q.extra;
      break;
    case 4:
      q.left = [0, 2, 1, 4, 3].slice(0, level + 2).map(v => (v + n) % 5);
      q.mirror = level === 2;
      q.right = q.mirror ? q.left.map(v => 4 - v) : [...q.left].reverse();
      break;
    case 5: {
      const tempos = [[60, 4], [60, 6], [120, 10], [120, 15], [90, 20], [150, 10], [120, 12]];
      [q.bpm, q.seconds] = tempos[level * 2 + n % (level === 2 ? 3 : 2)];
      q.answer = q.bpm * q.seconds / 60;
      q.options = spread(new Rng('beats/' + level + '/' + n), q.answer);
      break;
    }
    case 6:
      q.input = [...(tune || melody)];
      break;
    default: throw new Error('Unknown voice');
  }
  return q;
}

export function accepts(q) {
  const a = q.input;
  switch (q.id) {
    case 0: return a.length === q.pattern.length - q.given && a.every((v, i) => v === q.pattern[i + q.given]);
    case 1: {
      if (length(a) !== 8 || !a.some(n => n > 0)) return false;
      const rests = a.filter(n => n === -2).length;
      return q.level === 0 || (q.level === 1 ? a.length === q.count && !rests : a.length === q.count + 1 && rests === 1);
    }
    case 2: case 5: return a[0] === q.answer;
    case 3: return a.length === q.answer;
    case 4: return a.length === q.right.length && a.every((v, i) => v === q.right[i]);
    case 6: return a.length === 8 && a.some(v => v >= 0);
    default: return false;
  }
}
