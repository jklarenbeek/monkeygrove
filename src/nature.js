// What sings on the island at this hour of this season: crickets on a summer night, frogs in spring,
// a soft wind with ice bells in winter, many birds at dawn and now and then an owl or a gull.
// Each call is a list of sounds for audio.js, `at` seconds from now. Quiet and rare: company, no tune.
const midi = n => 440 * 2 ** ((n - 69) / 12);
const row = (n, make) => Array.from({ length: n }, (_, i) => make(i));

const crickets = (freq, n, at = 0) => row(n, i => ({ freq, at: at + i * .12, dur: .08, gain: .021 }));
const chirps = (n, dice) => row(n, () => ({
  freq: midi(84 + Math.floor(dice() * 5) * 2), type: 'triangle', at: dice() * 1.4, dur: .18, gain: .03 }));
// A bird that repeats its own little word.
const word = dice => {
  const low = midi(86 + Math.floor(dice() * 4) * 2), at = dice();
  return row(3, i => ({ freq: low, type: 'triangle', at: at + i * .21, dur: .15, gain: .024, ramps: [[low * 1.34, .05], [low * .94, .13]] }));
};
const frogs = dice => [0, .55].flatMap(at => row(4, i => ({
  freq: at ? 233 : 262, type: 'square', at: at + dice() * .02 + i * .062, dur: .05, gain: .012 })));
const owl = () => [[0, .16], [.34, .14], [.52, .62]].map(([at, dur]) => ({
  freq: 392, at, dur, attack: .05, gain: .05, ramps: [[349, dur]] }));
const gull = () => row(3, i => ({
  freq: 1080 - i * 70, type: 'triangle', at: i * .34, dur: .3, attack: .03, gain: .016, ramps: [[1480 - i * 90, .07], [860 - i * 50, .28]] }));
const bells = dice => row(2, i => ({ freq: midi([96, 98, 101, 103][Math.floor(dice() * 4)]), at: .5 + i * (.3 + dice() * .4), dur: 1.5, gain: .013 }));
const wind = () => [{ noise: true, type: 'lowpass', freq: 260, sweepTo: 520, at: 0, dur: 2.6, gain: .04 }];

export function natureCalls({ season, phase }, calm = false, dice = Math.random) {
  const often = chance => dice() < chance * (calm ? .4 : 1), winter = season === 'winter';
  if (phase === 'night') {
    if (winter) return [...wind(), ...(often(.3) ? bells(dice) : [])];
    if (often(.12)) return owl();
    if (season === 'spring') return often(.6) ? frogs(dice) : [];
    if (season === 'autumn') return crickets(2860, 2);
    return [...crickets(3140, 3), ...(often(.35) ? crickets(3520, 3, .8) : [])];
  }
  if (phase === 'dawn') return [...(often(winter ? .3 : .9) ? chirps(season === 'spring' ? 5 : 3, dice) : []), ...(!winter && often(.5) ? word(dice) : [])];
  if (phase === 'dusk') return often(winter ? .15 : .45) ? word(dice) : [];
  if (often(.08)) return gull();
  return often(winter ? .2 : .4) ? chirps(1, dice) : often(season === 'spring' ? .2 : .06) ? word(dice) : [];
}
