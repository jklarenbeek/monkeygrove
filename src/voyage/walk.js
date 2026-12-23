import { button, bar, card, ask, receipt } from './ui.js';
import { buildChoices } from '../math/choices.js';

export const trips = ['sum', 'difference', 'product', 'quotient', 'share'];
const marks = ['🌴', '🛶', '🌋', '🐢', '🏮', '🐳', '🦋', '🗼', '🌙', '⭐'];

// Numeric intermediate answers include carries, partial products, the
// quotient digits (including zero), and the remainder before bringing down.
export function steps(type, rng) {
  const result = [];
  const step = (line, answer, hint = '') => result.push({ line, answer, hint });
  const a = rng.int(2, 8), b = rng.int(2, 8);
  let layout;
  if (type === 'quotient') {
    const quotient = rng.int(100, 399);
    const dividend = quotient * a;
    layout = dividend + ' ÷ ' + a;
    let rest = 0, prefix = '';
    for (const digit of String(dividend)) {
      const n = rest * 10 + Number(digit);
      if (prefix) step(`${prefix}…   ${rest} ↓ ${digit} → ?`, n, 'bring');
      const q = Math.floor(n / a);
      rest = n - q * a;
      if (!prefix && !q) continue;
      prefix += q;
      step(`${n} ÷ ${a} → ?`, q, 'fit');
      step(`${n} − ${q} × ${a} = ?`, rest);
    }
    step(layout + ' = ?', quotient);
  } else if (type === 'share') {
    const d = rng.int(2, 6), k = rng.int(2, 4), n = rng.int(1, d - 1), m = rng.int(1, d * k - n * k);
    layout = `${n}/${d} + ${m}/${d * k}`;
    step(`${d} × ? = ${d * k}`, k, 'same');
    step(`${n}/${d} = ?/${d * k}`, n * k, 'same');
    step(`${n * k}/${d * k} + ${m}/${d * k} = ?/${d * k}`, n * k + m);
  } else if (type === 'product') {
    const x = rng.int(12, 72), y = a * 10 + b;
    layout = x + '\n× ' + y;
    step(`${x} × ${b} = ?`, x * b);
    step(`${x} × ${a}0 = ?`, x * a * 10);
    step(`${x * b} + ${x * a * 10} = ?`, x * y);
  } else {
    const plus = type === 'sum', sign = plus ? '+' : '−';
    const x = rng.int(4, 8) * 100 + a * 10 + (plus ? 9 : 1);
    const y = rng.int(1, 3) * 100 + b * 10 + rng.int(2, 9);
    layout = x + '\n' + sign + ' ' + y;
    let carry = 0;
    for (const place of [1, 10, 100]) {
      const u = Math.floor(x / place) % 10, v = Math.floor(y / place) % 10;
      let n = u + carry + (plus ? v : -v);
      const borrow = n < 0;
      if (borrow) n += 10;
      step(`${u}${carry ? (carry > 0 ? ' + 1' : ' − 1') : ''}${borrow ? ' + 10' : ''} ${sign} ${v} = ?`, n,
        borrow ? 'borrow' : n >= 10 ? 'carry' : '');
      carry = borrow ? -1 : Math.floor(n / 10);
    }
    step(`${x} ${sign} ${y} = ?`, plus ? x + y : x - y);
  }
  return { layout, result };
}

export function walk(ctx, type, back) {
  const { w, rng } = ctx, { layout, result } = steps(type, rng);
  const title = w[type];
  const visit = (i, recall, wins, prize) => {
    if (i === result.length) {
      const action = recall ? w.again : w.recall;
      return receipt(ctx, title, card(`<h3>${w.done} · ${wins}/${i}</h3>` + result.map((s, j) =>
        `<p>${marks[j]} ${s.line.replace('?', s.answer)}</p>`).join('')) + button('vz-walk', action, 'at-gold'),
      { 'vz-walk': () => recall ? walk(ctx, type, back) : visit(0, true, 0) }, back, { ...prize, bananas: 0 });
    }
    const { line, answer, hint } = result[i];
    const path = marks.slice(0, result.length).map((mark, j) => j === i ? '<b>' + mark + '</b>' : mark).join(' ');
    const last = i ? result[i - 1] : null;
    const cue = hint ? w[hint] : line.replace('?', answer);
    const previous = !recall && last ? '<small>' + last.line.replace('?', last.answer) + '</small>' : '';
    ask({ ...ctx, summary: true, complete: i === result.length - 1 }, { title, body: card(bar(i + 1, result.length) + `<div class="vz-path">${path}</div>
      <pre>${layout}</pre>${previous}<h3>${line}</h3>${!recall && hint ? w[hint] : ''}`),
    answer, hint: cue, why: line.replace('?', answer), narrow: true,
    options: buildChoices(rng, answer, [], { min: 0 }).map(c => c.value) },
    (solo, paid) => visit(i + 1, recall, wins + solo, paid), back);
  };
  visit(0, false, 0);
}
