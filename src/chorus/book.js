import { voices, links, trails, rooms } from '../grove/vendor/chorus.js';
import { readLibrary } from '../language/state.js';
import { passages } from '../voyage/book.js';
import { readAlbum } from './album.js';

export function story(profile) {
  const album = readAlbum(profile.chorus);
  const trail = profile.trail || {};
  const letter = ['mill', 'bloom', 'cape'].some(t => trail[t + 'letter']?.done);
  const moon = ['tide', 'beam', 'pilot'].every(id => trail[id]?.done);
  const ferry = !!trail.sharing?.done;
  const lights = !!(profile.workshop || trail.lanterns?.done);
  const memories = [letter, ferry, moon, lights];
  const { gifts } = readLibrary(profile.language);
  const index = [...memories, ...gifts, album.tune].reduce((n, v, i) => v ? n | (1 << i) : n, 0);
  const row = trails[index];
  const sea = passages(profile.voyage, index);
  const room = rooms[gifts[0] | (gifts[1] << 2) | (gifts[2] << 4)];
  const clues = memories.map((_, i) => !!(row & (1 << i)));
  const paths = gifts.map((_, i) => ((row >> (4 + 4 * i)) & 15) | ((sea.routes >> (2 * i)) & 3));
  const bits = [...album.plays.slice(0, 6), ...clues.map((v, i) => v || (sea.concerts & (1 << i)))].reduce((n, v, i) => v ? n | (1 << i) : n, 0);
  const open = voices.map((_, i) => !!(links[bits] & (1 << i)));
  return { album, sea, open, clues, memories, paths, gifts, room, coda: row >> 16, found: album.plays.filter(Boolean).length };
}

// Failure to write rolls the entire edit back. A stale round cannot replace
// a more recent song or reward a different explorer.
export function keep(profile, source, index, notes, persist, helped = false) {
  if (source !== profile.chorus || !story(profile).open[index]) return false;
  const album = readAlbum(source);
  album.plays[index] = Math.min(999, album.plays[index] + 1);
  if (!helped && index < 6) album.solo[index] = Math.min(999, album.solo[index] + 1);
  if (index === 1) album.bar = [...notes];
  if (index === 6) album.tune = [...notes];
  const clean = readAlbum(album);
  if ((index === 1 && !clean.bar) || (index === 6 && !clean.tune)) return false;
  profile.chorus = clean;
  if (persist()) return true;
  if (source === undefined) delete profile.chorus;
  else profile.chorus = source;
  return false;
}
