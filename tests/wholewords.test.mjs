// @vitest-environment happy-dom
import { beforeEach, expect, test, vi } from 'vitest';
import { keepWhole, watchWords } from '../src/wholewords.js';

// happy-dom draws nothing. Here a letter is .6 of its size wide, a button is 100 wide, and a word
// that is wider than its button goes on in a second line, as in a browser.
const WIDE = 100;
const size = node => parseFloat(getComputedStyle(node.parentElement).fontSize);
beforeEach(() => {
  document.documentElement.className = 'larger-text large-text';
  document.documentElement.style.setProperty('--text-scale', '1.6');
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', { configurable: true, get() { return this.hidden ? null : document.body; } });
  HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, right: WIDE, top: 0, width: WIDE, height: 40 });
  Range.prototype.getClientRects = function () {
    const px = size(this.startContainer), long = (this.endOffset - this.startOffset) * px * .6;
    const line = (width, top) => ({ left: 0, right: width, top, width, height: px });
    return long > WIDE ? [line(WIDE, 0), line(long - WIDE, px * 1.2)] : [line(long, 0)];
  };
});
const page = html => { document.body.innerHTML = `<div id="screens">${html}</div>`; keepWhole(document.getElementById('screens')); return document.body; };

test('a word that would be cut gets smaller until it is whole', () => {
  const b = page('<button style="font-size:26px">Schleife</button>').querySelector('button');
  expect(parseFloat(b.style.fontSize)).toBeLessThan(21);
  expect(parseFloat(b.style.fontSize)).toBeGreaterThan(18);
});

test('short words, several short words and running text keep their size', () => {
  const p = page('<button style="font-size:26px">Hut</button><h2 style="font-size:26px">Hut auf Kopf</h2><p style="font-size:26px">Rechenwerkstatt</p>');
  expect([...p.querySelectorAll('button,h2,p')].map(e => e.style.fontSize)).toEqual(['26px', '26px', '26px']);
});

test('a hyphen or a soft hyphen is a good place to break', () => {
  const p = page('<button style="font-size:20px">Допол\u00ADнения</button><button style="font-size:20px">Musik-Brücke</button>');
  expect([...p.querySelectorAll('button')].map(e => e.style.fontSize)).toEqual(['20px', '20px']);
});

test('a word that does not even fit at the normal size keeps the size of the child', () => {
  const p = page('<button style="font-size:22px"><b style="font-size:22px">Gleichgewichtsanzeige</b><small style="font-size:15px">Neu</small></button>');
  expect(p.querySelector('button').style.fontSize).toBe('22px');
  expect(p.querySelector('small').style.fontSize).toBe('15px');
  expect(parseFloat(p.querySelector('b').style.fontSize)).toBe(22);
});

test('a page with smaller letters of its own counts from those', () => {
  const p = page('<div style="--text-scale:1.3"><button style="font-size:21px">Schleifen</button></div>');
  expect(parseFloat(p.querySelector('button').style.fontSize)).toBeGreaterThan(16);
  expect(parseFloat(p.querySelector('button').style.fontSize)).toBeLessThan(19);
});

test('a style that only uses the letter size does not count as one that sets it', () => {
  const p = page('<button style="font-size:26px;margin:calc(1px * var(--text-scale))">Schleife</button>');
  expect(parseFloat(p.querySelector('button').style.fontSize)).toBeLessThan(21);
});

test('normal letters are left alone', () => {
  document.documentElement.className = '';
  expect(page('<button style="font-size:26px">Schleife</button>').querySelector('button').style.fontSize).toBe('26px');
});

test('only the text that is cut gets smaller, never below its size for everybody else', () => {
  const b = page('<button style="font-size:22px"><b style="font-size:22px">Laternenfe</b><small style="font-size:15px">Neu</small></button>').querySelector('button');
  expect(b.style.fontSize).toBe('22px');
  expect(b.querySelector('small').style.fontSize).toBe('15px');
  expect(parseFloat(b.querySelector('b').style.fontSize)).toBeLessThan(17);
  expect(parseFloat(b.querySelector('b').style.fontSize)).toBeGreaterThanOrEqual(22 / 1.6);
});

test('a counter costs nothing: it is not even measured', () => {
  let asked = 0;
  Range.prototype.getClientRects = HTMLElement.prototype.getBoundingClientRect = () => { asked++; return []; };
  page('<button style="font-size:26px">🍌 105</button><h2>3 × 4</h2>');
  expect(asked).toBe(0);
});

test('a new letter size starts from the beginning, and normal letters take the change back', () => {
  document.body.innerHTML = '<style>button { font-size:26px }</style><div id="screens"><button>Schleife</button></div>';
  const b = document.querySelector('button');
  watchWords();
  expect(parseFloat(b.style.fontSize)).toBeLessThan(21);
  document.documentElement.className = '';
  watchWords();
  expect(b.style.fontSize).toBe('');
});

test('a part of the page that opens later is measured when it opens', async () => {
  document.body.innerHTML = '<div id="screens"><details><summary>Mehr</summary><h3 style="font-size:26px">Schleife</h3><div class="chip" style="font-size:26px">Schleife</div></details></div>';
  const [title, chip] = document.querySelectorAll('h3,.chip'), part = document.querySelector('details');
  Object.defineProperty(HTMLElement.prototype, 'offsetParent', { configurable: true, get() { return this.closest('details:not([open])') ? null : document.body; } });
  vi.resetModules();
  (await import('../src/wholewords.js')).watchWords();
  expect([title, chip].map(e => e.style.fontSize)).toEqual(['26px', '26px']);
  part.open = true;
  part.dispatchEvent(new Event('toggle'));
  for (const e of [title, chip]) expect(parseFloat(e.style.fontSize)).toBeLessThan(21);
});
