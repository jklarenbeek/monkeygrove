// Whole words with large letters. A long word in a title or on a button may be wider than its
// place. The browser then cuts it anywhere ("Rechenwerksta-tt"), which a child cannot read.
// Such a text gets a little smaller, step by step, until its words are whole again. This runs
// before the page is drawn, and only after `applyComfortSettings` saw letters above 110 %.
const HOLDERS = 'h1,h2,h3,button,[role=button],legend,label,.t-name,.s-name,.build-row b';
const WORD = /[^\s\u00AD/–-]{4,}/g;      // a word may still break at a hyphen
const STEP = .93;

let watching = false;
const fitted = new Set();

/** Is one of the words in this text cut in two, or does it stick out of its button? */
function cut(text, holder, range) {
  const edge = holder.getBoundingClientRect();
  for (const { 0: word, index } of text.data.matchAll(WORD)) {
    range.setStart(text, index);
    range.setEnd(text, index + word.length);
    const [first, ...more] = range.getClientRects();
    if (!first) return false;
    if (more.some(r => r.width > 1 && Math.abs(r.top - first.top) > first.height / 2)) return true;
    if (first.right > edge.right + 1 || first.left < edge.left - 1) return true;
  }
  return false;
}

function fit(holder, range, scale) {
  if (!holder.offsetParent) return;
  const walk = document.createTreeWalker(holder, NodeFilter.SHOW_TEXT);
  for (let text = walk.nextNode(); text; text = walk.nextNode()) {
    if (!text.data.trim() || !cut(text, holder, range)) continue;
    const box = text.parentElement;
    let size = parseFloat(getComputedStyle(box).fontSize);
    const least = size / scale * STEP;     // about the size that everybody else sees
    fitted.add(box);
    while (size * STEP >= least) {
      box.style.fontSize = `${size *= STEP}px`;
      if (!cut(text, holder, range)) break;
    }
  }
}

/** Looks at the titles and buttons in one new piece of a page. */
export function keepWhole(root) {
  if (!document.documentElement.classList.contains('larger-text')) return;
  const scale = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--text-scale')) || 1;
  const range = document.createRange(), holders = new Set(root.querySelectorAll(HOLDERS));
  const around = root.closest(HOLDERS);
  if (around) holders.add(around);
  for (const holder of holders) fit(holder, range, scale);
}

/** After a turn of the screen or a new font: every text starts from its own size again. */
function again() {
  for (const box of fitted) box.style.fontSize = '';
  fitted.clear();
  for (const page of document.querySelectorAll('#screens')) keepWhole(page);
}

export function watchWords() {
  const pages = document.getElementById('screens');
  if (watching || !pages) return;
  watching = true;
  new MutationObserver(changes => {
    const fresh = new Set();
    for (const { target, addedNodes } of changes) if (addedNodes.length && target.isConnected) fresh.add(target);
    for (const piece of fresh) if (![...fresh].some(other => other !== piece && other.contains(piece))) keepWhole(piece);
  }).observe(pages, { childList: true, subtree: true });
  addEventListener('resize', again);
  document.fonts?.addEventListener?.('loadingdone', again);
  again();
}
