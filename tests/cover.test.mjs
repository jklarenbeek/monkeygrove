import { describe, expect, it } from 'vitest';
import { Cover, dense } from '../src/cover.js';

const SHUT = { backgroundImage: 'linear-gradient(rgba(191, 232, 247, 0.9), rgba(126, 200, 227, 0.9))' };
const MAP = { backgroundImage: 'radial-gradient(at 75% 4%, rgba(255, 225, 145, 0.667), rgba(0, 0, 0, 0) 35%), linear-gradient(160deg, rgba(116, 208, 231, 0.91), rgba(34, 143, 164, 0.937) 61%, rgba(16, 90, 134, 0.97))' };
const OPEN = { backgroundImage: 'linear-gradient(rgba(191, 232, 247, 0.18), rgba(126, 200, 227, 0.12))' };

function setup(style = SHUT) {
  const page = { className: 'screen', clientWidth: 390, clientHeight: 844, classList: { contains: c => page.className.split(' ').includes(c) } };
  const host = { lastElementChild: null };
  let resize;
  const view = { innerWidth: 390, innerHeight: 844, getComputedStyle: () => style, addEventListener: (_, f) => { resize = f; } };
  return { page, host, cover: new Cover(host, view), resize: () => resize() };
}
const pictures = (cover, from, to) => {
  let n = 0;
  for (let t = from; t < to; t += 16) if (!cover.hides(t)) n++;
  return n;
};

describe('the island rests below a full page', () => {
  it('knows a page that hides the island from one that shows it', () => {
    expect(dense(SHUT)).toBe(true);
    expect(dense(MAP)).toBe(true);
    expect(dense({ backgroundColor: 'rgb(1, 2, 3)' })).toBe(true);
    expect(dense(OPEN)).toBe(false);
    expect(dense({ backgroundColor: 'rgba(0, 0, 0, 0)', backgroundImage: 'none' })).toBe(false);
    expect(dense({ backgroundImage: 'radial-gradient(rgb(1, 2, 3), rgb(4, 5, 6))' })).toBe(false);
  });

  it('draws about one picture a second once the page has faded in, and all of them after it closes', () => {
    const { page, host, cover } = setup();
    expect(pictures(cover, 0, 500)).toBe(32);
    host.lastElementChild = page;
    expect(cover.hides(1000)).toBe(false);
    pictures(cover, 1000, 1700);
    expect(pictures(cover, 1700, 6700)).toBeLessThanOrEqual(5);
    expect(cover.resting).toBe(true);
    host.lastElementChild = null;
    expect(pictures(cover, 6700, 7200)).toBe(32);
    expect(cover.resting).toBe(false);
  });

  it('keeps drawing below a page that shows the island, or that is smaller than the window', () => {
    for (const [style, height] of [[OPEN, 844], [SHUT, 500]]) {
      const { page, host, cover } = setup(style);
      page.clientHeight = height;
      host.lastElementChild = page;
      expect(pictures(cover, 0, 3200)).toBe(200);
    }
  });

  it('looks again when the page changes or the window turns', () => {
    const { page, host, cover, resize } = setup();
    host.lastElementChild = page;
    pictures(cover, 0, 3000);
    page.className = 'screen business-screen';
    expect(cover.hides(3010)).toBe(false);
    pictures(cover, 3010, 5000);
    resize();
    expect(cover.hides(5010)).toBe(false);
  });
});
