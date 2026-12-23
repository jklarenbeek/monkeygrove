import { test } from 'vitest';
import assert from 'node:assert/strict';
import { composition } from '../src/cutscene/framing.js';
import { CUTSCENES } from '../src/cutscene/scenes.js';
import { languages } from '../src/locales.js';
import { message } from '../src/i18n/text.js';
import { herbs } from '../src/atlas/kite-cases.js';

test('dialogue shots keep the actors between Skip and the text after walks and rotation', () => {
  for (const scene of Object.values(CUTSCENES)) {
    if (scene.staged) continue;
    const at = Object.fromEntries(scene.actors.map(a => [a.id, a.at]));
    for (const beat of scene.beats) {
      if (beat.walk) at[beat.walk] = beat.to;
      if (!beat.say) continue;
      const cast = (beat.frame || Object.keys(at)).map(id => ({ x: at[id][0], z: at[id][1] }));
      if (beat.who === 'mimi') assert((beat.frame || Object.keys(at)).includes('mimi'));
      for (const [w, h] of [[320,568], [640,320], [390,844], [1280,800]]) {
        const bottom = .53 * h, top = 70;
        const frame = composition(w, h, bottom, top, cast);
        const scale = h / (frame.span * Math.max(1, 1.15 * h / w));
        for (const point of cast) {
          const x = point.x - frame.x, z = point.z - frame.z;
          const horizontal = w / 2 + (x - z) * Math.SQRT1_2 * scale;
          assert(horizontal > scale * .55 && horizontal < w - scale * .55);
          for (const y of [0, 1.2]) {
            const screenY = h / 2 + (.446 * (x + z) - .776 * (y - frame.y)) * scale;
            assert(screenY > top && screenY < bottom, beat.say + ' at ' + w);
          }
        }
      }
    }
  }
});

test('all herb choices, captions and hints are available in every language setting', () => {
  for (const lang of Object.keys(languages)) {
    const keys = ['title', 'sprig', 'end', 'family', ...herbs.cases.flatMap(([k,a,b]) => [k, k + 'Hint', a, b])];
    for (const key of keys) {
      const result = message(lang, 'herb.' + key);
      assert(result && !result.includes('herb.'), lang + ' ' + key);
    }
  }
});
