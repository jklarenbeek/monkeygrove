// The drawing of a problem shows the numbers of the story and never the answer.
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { puzzle } from '../src/atlas/academy.js';
import { problemArt } from '../src/atlas/academy-art.js';

const words = svg => [...svg.matchAll(/<text[^>]*>([^<]*)</g)].map(m => m[1]);

test('every problem has a sound drawing without its answer', () => {
  for (let turn = 0; turn < 108; turn++) {
    const { art, answer } = puzzle(turn, 'en'), svg = problemArt(art), seen = words(svg);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/, `problem ${turn}`);
    assert.ok(seen.length, `problem ${turn}`);
    // Some answers happen to be a number of the story, as 5 weeks or 5 euros. A drawing
    // may only repeat what the story already says.
    const { story, line } = puzzle(turn, 'en');
    for (const text of seen) for (const n of text.match(/\d+/g) || []) {
      const told = `${story} ${line} 0 1 2`.match(/\d+/g);
      assert.ok(told.includes(n), `${n} in problem ${turn} (${answer}) comes from the story`);
    }
  }
});
