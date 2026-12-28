// The island follows local wall time, even while the game is closed.
// Northern story calendar. No location, server, play timer or saved timestamp.
export const seasons = ['spring', 'summer', 'autumn', 'winter'];
export const phases = ['dawn', 'day', 'dusk', 'night'];

// Switch scenery at 05:00. Leave streaks and learning records on their own clocks.
function islandDate(date) {
  const d = new Date(date);
  if (d.getHours() < 5) d.setDate(d.getDate() - 1);
  return d;
}

export function islandDay(date) {
  const d = islandDate(date);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
}

function landscape(date) {
  const d = islandDate(date);
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  return md < 225 || md >= 1126 ? 'winter' : md < 601 ? 'spring' : md < 901 ? 'summer' : 'autumn';
}

const twilight = 130; // real minutes, with the strongest colours halfway through

// The first light, the start of the evening and the minute it is now.
function daylight(date) {
  // Count civil dates in UTC to avoid a lost or repeated hour at DST. Only
  // the local date components enter this curve. The clock below stays local.
  const y = date.getFullYear(), first = Date.UTC(y, 0, 1);
  const day = Date.UTC(y, date.getMonth(), date.getDate()) - first;
  const shift = Math.round(60 * Math.cos(2 * Math.PI * day / (Date.UTC(y + 1, 0, 1) - first)));
  return { dawn: 5 * 60 + shift, dusk: 19 * 60 - shift - twilight, now: date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60 };
}

export function islandTime(date, settings = {}) {
  const season = seasons.includes(settings.season) ? settings.season : landscape(date);
  if (phases.includes(settings.phase)) return { season, phase: settings.phase, blend: .5 };
  const { dawn, dusk, now } = daylight(date);
  if (now < dawn || now >= dusk + twilight) return { season, phase: 'night', blend: .5 };
  if (now < dawn + twilight) return { season, phase: 'dawn', blend: (now - dawn) / twilight };
  if (now < dusk) return { season, phase: 'day', blend: .5 };
  return { season, phase: 'dusk', blend: (now - dusk) / twilight };
}

// How far the sun is on its way, from 0 at the first light to 1 at the last. Null: the moon.
// A chosen hour, a story and the title have one fixed place each.
const places = { dawn: .1, day: .8, dusk: .95, night: null };
export function sunCourse(date, { phase } = {}) {
  if (phase in places) return places[phase];
  const { dawn, dusk, now } = daylight(date), last = dusk + twilight;
  return now < dawn || now >= last ? null : (now - dawn) / (last - dawn);
}

// Where the light comes from: one way over the sky, from the left to the right, low at both ends
// and highest at noon. In summer it climbs higher than in winter. It always stands on the side
// of the camera, so that faces and numbers are lit.
const heights = { spring: [11, 15.5], summer: [12, 17], autumn: [11, 15.5], winter: [10, 13] };
export function sunWay(course, season) {
  if (course === null) return [-3, 14, 5];
  const [low, high] = heights[season] || heights.summer;
  return [-12 + 25 * course, low + (high - low) * Math.sin(Math.PI * course), 5];
}

export const weatherTypes = ['clear', 'rain', 'snow', 'wind', 'fog', 'storm'];

// Cumulative weights in the order above. Each window is three hours on
// the local clock, counted from 05:00. A short night or a repeated hour
// never shifts the next forecast. No location or gameplay RNG needed.
const weights = {
  spring: [44, 72, 72, 86, 96],
  summer: [63, 76, 76, 86, 90],
  autumn: [27, 54, 54, 79, 96],
  winter: [26, 38, 72, 86, 99],
};

// The nights around New Year, when there are fireworks above the island (charm.js).
export function festiveNight(date = new Date()) {
  // The island day turns at 05:00, so just after midnight it is still the old year.
  const year = date.getFullYear(), day = islandDay(date);
  return [[year - 1, 11, 31], [year, 0, 1], [year, 11, 31]].some(([y, m, d]) => day === islandDay(new Date(y, m, d, 12)));
}

export function forecast(date, season, preview) {
  if (weatherTypes.includes(preview)) return preview;
  const slot = Math.floor(((date.getHours() + 19) % 24) / 3);
  // From 17:00 the sky is clear for the fireworks.
  if (slot > 3 && festiveNight(date)) return 'clear';
  let seed = islandDay(date) * 8 + slot;
  seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  seed = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b);
  const roll = ((seed ^ (seed >>> 16)) >>> 0) % 100;
  const i = weights[season].findIndex((end) => roll < end);
  return weatherTypes[i < 0 ? 5 : i];
}

// The sun is back and the last window had rain: time for a rainbow. A chosen weather has no past.
export function afterRain(date, season, preview) {
  if (weatherTypes.includes(preview)) return false;
  const before = new Date(date.getTime() - 3 * 3600000);
  return ['clear', 'wind'].includes(forecast(date, season)) && ['rain', 'storm'].includes(forecast(before, season));
}

// Changes only at a weather or phase boundary or a new island day.
export function routine(date, { season, phase, weather = 'clear' }) {
  const day = islandDay(date);
  const warm = season === 'spring' || season === 'summer';
  const morning = phase === 'dawn';
  const light = phase === 'day' || morning;
  const pace = { spring: 1.18, summer: .82, autumn: 1.32, winter: .64 }[season];
  const clear = weather === 'clear';
  const shelter = weather === 'storm';
  const breeze = weather === 'wind';
  return {
    season, phase, day, weather, shelter, breeze,
    pace: pace * (morning ? .8 : phase === 'dusk' ? .66 : 1) * (weather === 'fog' ? .45 : weather === 'snow' ? .7 : breeze ? 1.35 : 1),
    bees: clear && warm && light,
    butterflies: clear && light && season !== 'winter' && (!morning || season === 'spring'),
    fireflies: clear && warm && !light,
    birds: !clear ? 0 : morning ? 2 : phase === 'day' ? 1 : season === 'autumn' && phase === 'dusk' ? 1.6 : 0,
  };
}

export function resting(id, now) {
  if (!now) return false;
  if (id === 'owl' || id === 'pizzeria') return now.phase === 'day';
  return now.phase === 'night' || (now.season === 'winter' && now.phase === 'dusk' && id === 'turtle');
}

// A count and one civil day per explorer. No attendance log or expiry.
export function readStars(value) {
  const { last, stars } = value || {};
  if (Number.isInteger(last) && last >= 0 && last <= 100000000
    && Number.isInteger(stars) && stars > 0 && stars <= 99999) return { last, stars };
}
