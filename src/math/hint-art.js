// The picture below a hint, as HTML: in the panel of a lesson and under a question of a voyage.
import { formatEquation } from '../hud.js';
import { cue, drawing } from './field-art.js';
import { sketch } from './sketch.js';

const framed = (art, line) => `<div class="mp-field">${art}</div><div class="mp-caption">${formatEquation(line)}</div>`;

function table({ rows, cols }) {
  let cells = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells += `<div class="mp-cell ${r % 2 ? 'alt' : ''}" style="animation-delay:${(r * cols + c) * 22}ms"></div>`;
    }
    cells += `<div class="mp-rowlabel" style="grid-column:${cols + 1}">${r === rows - 1 ? '?' : (r + 1) * cols}</div>`;
  }
  return `<div class="mp-grid" style="grid-template-columns:repeat(${cols},16px) 30px">${cells}</div>
    <div class="mp-caption">${rows} × ${cols} = ?</div>`;
}

function blocks({ a, b, op }) {
  // place-value row: blocks of a thousand and a hundred, rods of ten and dots of one
  // (the model that teaches carrying). 560 is five blocks and six rods, never 56 rods.
  const numRow = (n, cls) => {
    let s = '', seen = 0, rest = n;
    for (const [worth, shape] of [[1000, 'mp-block big'], [100, 'mp-block'], [10, 'mp-rod'], [1, 'mp-cell']]) {
      let same = '';
      for (; rest >= worth; rest -= worth) {
        same += `<div class="${shape} ${cls}" style="animation-delay:${seen++ * 60}ms">${worth > 1 ? worth : ''}</div>`;
      }
      if (same) s += `<div class="mp-same${worth === 10 ? ' tens' : ''}">${same}</div>`;
    }
    return `<div class="mp-pv">${s}<div class="mp-rowlabel">${n}</div></div>`;
  };
  return numRow(a, '') +
    `<div class="mp-caption" style="margin:0">${op}</div>` +
    numRow(b, op === '+' ? 'alt' : 'b') +
    `<div class="mp-caption">${a} ${op} ${b} = ?</div>`;
}

// → '' when there is nothing to show.
export function hintArt(problem) {
  const drawn = sketch(problem), { kind, params } = problem.model || {};
  if (drawn) return framed(drawn, problem.equation);
  if (kind === 'array') return table(params);
  if (kind === 'strip') return blocks(params);
  if (kind === 'field') return framed(drawing(params), cue(params));
  return '';
}
