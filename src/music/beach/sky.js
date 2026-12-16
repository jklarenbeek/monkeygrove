// The same songs by day and by night. The band plays slower and softer in the dark or in fog,
// hurries in a storm, and every season adds a small voice of its own.
const pace = { night: 1.1, dusk: 1.04, dawn: 1.03 };
const season = { spring: ['flute', 24, 0.05], autumn: ['marimba', 12, 0.12], winter: ['bell', 24, 0.05] };
const loud = new Set(['kick', 'snare', 'rim', 'low', 'high', 'scrape', 'shaker', 'bell']);

export function weathered(bar, sky) {
  const night = sky.phase === 'night',
    fog = sky.weather === 'fog',
    storm = sky.weather === 'storm';
  const slower = (pace[sky.phase] || 1) * (fog ? 1.08 : storm ? 0.95 : 1);
  const drums = night || fog ? 0.4 : storm ? 1.25 : 1,
    tune = night ? 0.8 : 1;
  const notes = bar.notes.map(e => ({ ...e, v: e.v * (loud.has(e.who) && !e.n ? drums : tune) }));
  const extra = season[sky.season],
    chord = bar.chords?.at(-1);
  if (extra && chord && bar.wave) {
    const [who, up, v] = extra;
    notes.push({ who, at: 6, n: 48 + up + (chord.third % 12), d: 2, v });
  }
  return { ...bar, notes, from: bar.from * slower, to: bar.to * slower };
}

// Kiki's bridge and the player's own refrain take turns at the end of a phrase
// on the home island. Returns that bar, or nothing if the band plays on.
export function ownBar(song, { i, part }, { tune, bar }) {
  if (song.id !== 'crab' || part !== 'tune' || (i !== 7 && i !== 15) || (!tune && !bar)) return null;
  if (tune && (!bar || i === 7)) return tune.map(n => (n < 0 ? -1 : 72 + [0, 2, 4, 7, 9][n]));
  const line = Array(8).fill(0);
  let at = 0;
  bar.forEach((n, k) => {
    line[at] = n > 0 ? 72 + [0, 4, 7, 4, 12, 7, 2, 0][k] : -1;
    at += Math.abs(n);
  });
  return line;
}
