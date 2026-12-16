// Recipes for everything that is struck or plucked. Each one fills a short recording once.
const { PI, sin, cos, exp, max, min, round } = Math;

export function sounds(rnd, rate) {
  // Add fading overtones: [times the note, level, seconds to fade]. `bend` is how sharp it starts, in cents.
  // The wave turns by a fixed angle and fades by a fixed factor, which is far quicker than sin() for every sample.
  function ring(d, f, parts, attack, bend = 0) {
    for (const [k, v, fade] of parts) {
      const end = min(d.length, round((fade + .02) * rate)), bent = bend ? min(end, round(.09 * rate)) : 0;
      const angle = 2 * PI * f * k / rate, less = exp(-6.9 / fade / rate), rise = 1 / (attack * rate);
      let turn = 0, level = v, i = 0;
      for (let step = 0; i < bent; i++) {
        if (i % 32 === 0) step = angle * 2 ** (bend * exp(-45 * i / rate) / 1200);
        turn += step;
        d[i] += sin(turn) * level * min(1, i * rise);
        level *= less;
      }
      const c = cos(angle), s = sin(angle);
      let x = sin(turn), y = cos(turn);
      for (; i < end; i++) {
        const next = x * c + y * s;
        y = y * c - x * s;
        x = next;
        d[i] += x * level * min(1, i * rise);
        level *= less;
      }
    }
  }
  // Noise through a narrow or wide opening around one pitch.
  function hiss(d, v, f, q, fade, attack = .002, from = 0) {
    const w = 2 * PI * f / rate, a = sin(w) / (2 * q), turn = 2 * cos(w), g = a / (1 + a);
    const start = round(from * rate), end = min(d.length, start + (fade + .01) * rate), less = exp(-6.9 / fade / rate);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0, level = v;
    for (let i = start; i < end; i++) {
      const x = rnd() * 2 - 1, y = g * (x - x2) + (turn * y1 - (1 - a) * y2) / (1 + a);
      x2 = x1; x1 = x; y2 = y1; y1 = y;
      d[i] += y * level * min(1, (i - start) / rate / attack);
      level *= less;
    }
  }
  // Nylon string: a burst of noise that keeps travelling around a short loop.
  function string(d, f) {
    const period = rate / f, size = Math.floor(period - .5), loop = new Float32Array(size), rest = period - .5 - size;
    const c = (1 - rest) / (1 + rest);
    let soft = 0, middle = 0, before = 0, p = 0, x1 = 0, y1 = 0, top = 0;
    for (let i = 0; i < size; i++) {
      soft += (rnd() * 2 - 1 - soft) * .42;
      loop[i] = soft;
      middle += soft / size;
    }
    for (let i = 0; i < size; i++) loop[i] -= middle;
    for (let i = 0; i < d.length; i++) {
      const now = loop[p], mean = (now + before) * .5 * .9965, y = c * (mean - y1) + x1;
      before = now; x1 = mean; y1 = y;
      d[i] = now * min(1, (d.length - i) / 2000);
      loop[p] = y;
      if (++p === size) p = 0;
      top = max(top, now, -now);
    }
    for (let i = 0; i < d.length; i++) d[i] /= top;
  }

  // Per instrument: seconds, recipe.
  const struck = {
    pan: [1.35, (d, f) => {
      ring(d, f, [[1, 1, 1.3], [2.003, .5, .72], [3.01, .26, .4], [4.03, .12, .24]], .003, 18);
      hiss(d, .5, 3400, 1.4, .03);
    }],
    marimba: [.9, (d, f) => {
      ring(d, f, [[1, 1, .85], [3.93, .26, .16], [9.4, .07, .05]], .002);
      hiss(d, .25, 1400, 1, .02);
    }],
    guitar: [1.5, string],
    bell: [1.6, (d, f) => ring(d, f, [[1, 1, 1.5], [2, .16, .8]], .02)],
    bass: [1.3, (d, f) => ring(d, f, [[1, 1, 1.25], [2, .28, .9], [3, .13, .5], [4, .04, .25]], .01, 30)],
  };
  // Per drum: seconds, recipe, seat in the band, level.
  const drums = {
    rim: [.08, d => { ring(d, 1750, [[1, .8, .035], [.47, .7, .05]], .001); hiss(d, 1, 2600, 1.2, .02); }, 'drum', .19],
    kick: [.26, d => {
      let turn = 0;
      for (let i = 0; i < d.length; i++) {
        const t = i / rate;
        turn += 2 * PI * (54 + 46 * exp(-t * 42)) / rate;
        d[i] = sin(turn) * min(1, t / .004) * exp(-t * 20);
      }
      hiss(d, .16, 1900, .8, .012);
    }, 'drum', .34],
    low: [.26, d => { ring(d, 196, [[1, 1, .24], [1.6, .2, .08]], .002, 280); hiss(d, .8, 1500, 1, .025); }, 'drum', .24],
    high: [.2, d => { ring(d, 275, [[1, 1, .17], [1.7, .25, .06]], .002, 260); hiss(d, 1, 1900, 1, .022); }, 'drum', .22],
    snare: [.2, d => { ring(d, 330, [[1, .7, .1], [1.52, .4, .08]], .001, 100); hiss(d, 1.5, 3200, .6, .13); }, 'drum', .21],
    bell: [.3, d => ring(d, 562, [[1, .6, .26], [1.503, .6, .2], [2.67, .2, .07], [3.9, .12, .04]], .001), 'drum', .13],
    shaker: [.09, d => hiss(d, 1, 6800, .8, .075, .016), 'shaker', .8],
    scrape: [.2, d => { for (let i = 0; i < 13; i++) hiss(d, .5 + i * .05, 3100, 1.6, .012, .001, i * .0125); }, 'shaker', .5],
  };
  return { struck, drums, hiss };
}
