// @vitest-environment happy-dom
import { beforeEach, expect, test } from 'vitest';
import { keepWhole } from '../src/wholewords.js';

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

test('only the text itself changes, and it never gets smaller than it is for everybody else', () => {
  const p = page('<button style="font-size:22px"><b style="font-size:22px">Gleichgewichtsanzeige</b><small style="font-size:15px">Neu</small></button>');
  expect(p.querySelector('button').style.fontSize).toBe('22px');
  expect(p.querySelector('small').style.fontSize).toBe('15px');
  expect(parseFloat(p.querySelector('b').style.fontSize)).toBeGreaterThan(22 / 1.6 * .92);
});

test('normal letters are left alone', () => {
  document.documentElement.className = '';
  expect(page('<button style="font-size:26px">Schleife</button>').querySelector('button').style.fontSize).toBe('26px');
});
