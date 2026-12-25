// Which story scenes there are, in the order of the story, and which of them this
// explorer may watch again. Pure data and rules: no DOM, no three.js.
//
// `title` and `chapter` are shown on the title card and in the gallery. `face` stands
// for the scene in the gallery. `due` reads an older save, from before the game kept a
// list: a part of the story that has happened can always be watched.
const line = i => p => p.story?.lines?.[i] === true;
const beat = id => p => !!p.story?.beats?.includes(id);
const festival = p => p.flags?.festivalDone === true;

export const FILMS = [
  { id: 'intro', chapter: 1, title: 'film.intro.title', face: 'crabKing', due: () => true },
  { id: 'dot', chapter: 2, title: 'film.dot.title', face: 'duckling', due: line(0) },
  { id: 'reveal', chapter: 3, title: 'film.reveal.title', face: 'lantern', due: line(1) },
  { id: 'kiki', chapter: 4, title: 'film.kiki.title', face: 'kitten', due: line(2) },
  { id: 'sighting', chapter: 5, title: 'film.sighting.title', face: 'crab', due: beat('crab_sighting') },
  { id: 'mo', chapter: 6, title: 'film.mo.title', face: 'piglet', due: line(3) },
  { id: 'olli', chapter: 7, title: 'film.olli.title', face: 'owl', due: line(4) },
  { id: 'gray', chapter: 8, title: 'film.gray.title', face: 'crystal', due: beat('echo_intro') },
  { id: 'finale', chapter: 9, title: 'film.finale.title', face: 'crabKing', due: festival },
  { id: 'festival', chapter: 10, title: 'film.festival.title', face: 'mimi', due: festival },
  { id: 'homecoming', title: 'film.homecoming.title', face: 'sprout' },
  { id: 'bakery', title: 'film.bakery.title', face: 'bunny' },
  { id: 'pizzeria', title: 'film.pizzeria.title', face: 'oven' },
  { id: 'echo', title: 'tale.echoTitle', face: 'dragon' },
  { id: 'beacon', title: 'tale.fogTitle', face: 'lighthouse' },
  { id: 'splash', title: 'tale.photoTitle', face: 'shell' },
  { id: 'refund', title: 'tale.coinsTitle', face: 'turtle' },
  { id: 'sprig', title: 'film.sprig.title', face: 'bush' },
];
const known = new Map(FILMS.map(film => [film.id, film]));
export const filmOf = id => known.get(id) || null;

// The scene of the friend who comes home with a line of the island.
export const FRIEND_FILMS = { tide: 'dot', garden: 'kiki', stump: 'mo', vines: 'olli' };

// Explorers from before the game kept a list find the scenes of what already happened on
// the shelf. Anyone who began later has to see a scene first. An older child has friends
// at home from the start, so their scenes wait and play one by one (story/flow.js).
const LIST_SINCE = Date.UTC(2026, 11, 25, 16);
const friends = Object.values(FRIEND_FILMS);
const waits = (p, film, seen) => p?.created >= LIST_SINCE && friends.includes(film.id) && !seen.includes(film.id) && film.due(p);
export const waitingFilm = p => FILMS.find(film => waits(p, film, readFilms(p?.films))) || null;

// A save can come from anywhere. Keep what we know, once.
export const readFilms = list => Array.isArray(list) ? FILMS.map(f => f.id).filter(id => list.includes(id)) : [];

// A scene counts from the moment it opens, so a child who skips can still go back.
export function rememberFilm(p, id) {
  if (!p || !known.has(id)) return false;
  const seen = readFilms(p.films);
  if (seen.includes(id)) return false;
  p.films = [...seen, id];
  return true;
}

export function filmShelf(p) {
  const seen = readFilms(p?.films);
  return FILMS.map(film => {
    const played = seen.includes(film.id);
    const open = played || (!!film.due?.(p) && !waits(p, film, seen));
    return { ...film, open, fresh: open && !played };
  });
}
