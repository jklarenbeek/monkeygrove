// The spoken questions contain the same quantities and prices as the drawing.
export function shoppingSlip(key, hint) {
  const juice = key === 'drink' || key === 'change' || !key;
  const correct = key === 'match';
  const [a, b, x, y] = juice ? ['🧃','🍌',4,1] : ['🍎','🥖',2,3];
  const mark = hint && !correct ? ' style="border:2px dashed #94411c;border-radius:6px"' : '';
  return `<div aria-hidden="true" class="at-slip">
    <div>📝<br><span>${a} ${correct ? a : ''} ${b}</span><br><small>${a} ${x} · ${b} ${y}</small></div>
    <div>🧾<br><span>${a} ${b} <span${mark}>${a}</span></span><br><small>${x} + ${y} + ${x} = ${x * 2 + y}</small></div>
  </div>`;
}
