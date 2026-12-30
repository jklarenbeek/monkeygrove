// Whole words with large letters. A long word in a title or on a button may be wider than its
// place. The browser then cuts it anywhere ("Rechenwerksta-tt"), which a child cannot read.
// Such a text gets a little smaller, step by step, until its words are whole again; when even the
// normal size does not help, it keeps the size the child chose. This runs before the page is
// drawn, and only after `applyComfortSettings` saw letters above 110 %.
const HOLDERS = 'h1,h2,h3,nav strong,button,[role=button],legend,label,.tagline,.t-name,.s-name,.build-row b,.duel-who b,.chip,.curriculum-pill';
const WORD = /[^\s\u00AD/–-]{4,}/g;      // a word may still break at a hyphen
const LONG = /[^\s\u00AD/–-]{4}/;           // numbers and counters are never measured
const STEP = .93, SMALLEST = 12;

let watching = false;
const fitted = new Set();

/** Is one of the words in this text cut in two, or does it stick out of its button? */
function cut(text, holder, range) {
  const edge = holder.getBoundingClientRect();
  for (const { 0: word, index } of text.data.matchAll(WORD)) {
    range.setStart(text, index);
    range.setEnd(text, index + word.length);
    const parts = [...range.getClientRects()].filter(r => r.width > 1);   // not the empty end of a line
    if (text.data[index - 1] === '\u00AD' && parts[0]?.width < parts[0]?.height / 2) parts.shift();  // the hyphen
    const [first, ...more] = parts;
    if (!first) return false;
    if (more.some(r => Math.abs(r.top - first.top) > first.height / 2)) return true;
    if (first.right > edge.right + 1 || first.left < edge.left - 1) return true;
  }
  return false;
}

/** How large the letters are here: as the child chose, or smaller on a page that is full (screens/roomy.js). */
const lettersOf = el => parseFloat(el.closest('[style*="--text-scale:"]')?.style.getPropertyValue('--text-scale')) || 1;

function fit(holder, range) {
  if (!LONG.test(holder.textContent) || !holder.offsetParent) return;
  const walk = document.createTreeWalker(holder, NodeFilter.SHOW_TEXT);
  for (let text = walk.nextNode(); text; text = walk.nextNode()) {
    if (!LONG.test(text.data) || !cut(text, holder, range)) continue;
    const box = text.parentElement, before = box.style.fontSize, scale = lettersOf(box);
    let size = parseFloat(getComputedStyle(box).fontSize), whole = false;
    const least = Math.max(SMALLEST, size / scale);     // the size that everybody else sees
    while (!whole && size > least) {
      box.style.fontSize = `${size = Math.max(least, size * STEP)}px`;
      whole = !cut(text, holder, range);
    }
    if (whole) fitted.add(box);
    else box.style.fontSize = before;
  }
}

/** Looks at the titles and buttons in one new piece of a page. */
export function keepWhole(root) {
  if (!document.documentElement.classList.contains('larger-text')) return;
  const range = document.createRange(), holders = new Set(root.querySelectorAll(HOLDERS));
  const around = root.closest(HOLDERS);
  if (around) holders.add(around);
  for (const holder of holders) fit(holder, range);
}

/** After a turn of the screen, a new font or another letter size: every text starts from its own size again. */
function again() {
  for (const box of fitted) box.style.fontSize = '';
  fitted.clear();
  for (const page of document.querySelectorAll('#screens')) keepWhole(page);
}

export function watchWords() {
  const pages = document.getElementById('screens');
  if (!pages) return;
  if (watching) return again();
  watching = true;
  new MutationObserver(changes => {
    const fresh = new Set();
    for (const { target, addedNodes } of changes) if (addedNodes.length && target.isConnected) fresh.add(target);
    for (const piece of fresh) if (![...fresh].some(other => other !== piece && other.contains(piece))) keepWhole(piece);
  }).observe(pages, { childList: true, subtree: true });
  // A closed part of a page has no size to measure. It gets its turn when it opens.
  pages.addEventListener('toggle', ({ target }) => { if (target.open) keepWhole(target); }, true);
  addEventListener('resize', again);
  document.fonts?.addEventListener?.('loadingdone', again);
  again();
}
