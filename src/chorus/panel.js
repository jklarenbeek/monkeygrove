import { settings } from '../state.js';
import { say as s } from '../atlas/paper.js';
import { length } from './games.js';
import { icons, names, instruments, lock } from './story.js';

export function button(key, text, cls = '', extra = '') {
  return `<button type="button" class="${cls}" data-song-act="${key}" ${extra}>${text}</button>`;
}
const solfege = {
  ru: ['до', 'ре', 'ми', 'соль', 'ля'],
  pt: ['dó', 'ré', 'mi', 'sol', 'lá'],
  fr: ['do', 'ré', 'mi', 'sol', 'la'],
};
const note = v => (solfege[settings().lang] || ['do', 're', 'mi', 'sol', 'la'])[v];
const slot = (i, label, cls = '') => `<span class="${cls}" data-tick="${i}">${label}</span>`;
const num = n => ['0', '½', '1', '1½', '2', '2½', '3', '3½', '4'][n];
const choice = (q, v, label) => button('key-' + v, label, '', `aria-pressed="${q.input.includes(v)}"`);

export function menu(book) {
  const keys = [0, 1, 2, 3, 4, 5, 6];
  if (book.found >= 6) keys.unshift(keys.pop());
  return keys.map(i => {
    const done = book.album.plays[i], open = book.open[i];
    const clue = book.clues[i - 2] && !done;
    const hint = !open ? '🔒 ' + s(...lock[i]) : done ? '✓ ' + s(...instruments[i]) :
      clue ? '✉ ' + s('Geheim pad', 'Secret path') : s('Ontdek', 'Explore');
    return button('open-' + i, `<canvas width="320" height="126" data-scene="${i}" aria-hidden="true"></canvas><b>${icons[i]} ${s(...names[i])}</b><small>${hint}</small>`,
      'mc-door' + (done ? ' mc-owned' : open ? ' mc-new' : ''), open ? '' : 'disabled');
  }).join('');
}

// Every door shows its own little stage.
const scenes = [{ singer: 1 }, { input: [4, 2, 1, 1] }, { a: 3, b: 4 }];
export const drawDoors = (root, paint) => root.querySelectorAll('[data-scene]').forEach(canvas =>
  paint(canvas)({ id: +canvas.dataset.scene, ...scenes[canvas.dataset.scene] }));

function notes(seq, offset = 0) {
  return `<div class="mc-line">${seq.map((n, i) => slot(i + offset, n == null ? '?' : n + 1,
    n == null ? 'mc-missing' : 'mc-n' + n)).join('')}</div>`;
}
const keys = n => `<div class="mc-keys">${Array.from({ length: n }, (_, i) =>
  button('key-' + i, i + 1, 'mc-n' + i)).join('')}</div>`;

function bridge(q) {
  const text = { 4: '½', 2: '¼', 1: '⅛', '-2': s('stil', 'rest') };
  const labels = q.input.map((n, i) =>
    `<span class="mc-length-${n}" style="width:${Math.abs(n)*12.5}%" data-tick="${i}">${text[n]}</span>`).join('');
  const left = 8 - length(q.input);
  const remaining = left <= 2 ? s(`Nog ${num(left)} tel`, 'Still need {0} beat', num(left)) :
    s(`Nog ${num(left)} tellen`, 'Still need {0} beats', num(left));
  const lengths = q.level === 1 ? [4, 2, 1] : [4, 2, 1, -2];
  return `<div class="mc-bridge">${labels}</div>
    <div class="mc-line">${[1, 2, 3, 4].map(v => `<small>${v}</small>`).join('')}</div>
    <div class="mc-left">${left ? remaining : s('Vier tellen!', 'Four beats!')}</div>
    <div class="mc-keys">${lengths.map(n => button('key-' + n, `<b>${n < 0 ? s('Rust', 'Rest') : text[n]}</b>
      <small>${n === 4 ? s('2 tellen', '2 beats') : s(`${num(Math.abs(n))} tel`, '{0} beat', num(Math.abs(n)))}</small>`,
    'mc-length-' + n)).join('')}</div>`;
}

function mill(q) {
  return `<div class="mc-grid">${Array.from({ length: q.size }, (_, i) => {
    const n = i + 1;
    const dots = !q.level || q.helped ? (n % q.a ? '·' : '●') + (n % q.b ? '·' : '●') : '';
    return button('key-' + n, n + `<small>${dots}</small>`, '',
      `data-tick="${i}" aria-pressed="${n === q.input[0]}"`);
  }).join('')}</div>`;
}

function pizza(q) {
  return `<div class="mc-grid mc-pizza">${Array.from({ length: q.size }, (_, i) =>
    button('key-' + i, `<span aria-hidden="true">${q.input.includes(i) ? '🍕' : q.helped && i >= q.answer ? '×' : '·'}</span>`, '',
      `data-tick="${i}" aria-label="${s('Stuk ', 'Slice ')}${i + 1}" aria-pressed="${q.input.includes(i)}"`)).join('')}</div>
    <div>${q.input.length} / ${q.size} ${s('stukken', 'slices')}</div>`;
}

export function controls(q) {
  const a = q.input;
  switch (q.id) {
    case 0:
      return notes(q.pattern.map((v, i) => i < q.given ? v : a[i - q.given])) + keys(3);
    case 1: return bridge(q);
    case 2: return mill(q);
    case 3: return pizza(q);
    case 4:
      return notes(q.left) + notes(q.left.map((_, i) => a[i]), q.left.length) + keys(5);
    case 5:
      return `<div class="mc-keys">${q.options.map(n => choice(q, n, n)).join('')}</div>`;
    case 6:
      return `<div class="mc-grid mc-song">${a.map((v, i) => button('key-' + i,
        `<small>${i + 1}</small><b>${v < 0 ? s('Rust', 'Rest') : note(v)}</b>`, 'mc-n' + v, `data-tick="${i}"
        aria-label="${s('Plek', 'Slot')} ${i + 1}, ${v < 0 ? s('rust', 'rest') : note(v)}"`)).join('')}</div>`;
  }
}
