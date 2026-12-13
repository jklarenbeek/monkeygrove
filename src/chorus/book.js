import { voices, links } from '../grove/vendor/chorus.js';
import { readAlbum } from './album.js';

export function story(profile) {
  const album = readAlbum(profile.chorus);
  const trail = profile.trail || {};
  const letter = ['mill', 'bloom', 'cape'].some(t => trail[t + 'letter']?.done);
  const moon = ['tide', 'beam', 'pilot'].every(id => trail[id]?.done);
  const ferry = !!trail.sharing?.done;
  const lights = !!(profile.workshop || trail.lanterns?.done);
  const clues = [letter, ferry, moon, lights];
  const bits = [...album.plays.slice(0, 6), ...clues].reduce((n, v, i) => v ? n | (1 << i) : n, 0);
  const open = voices.map((_, i) => !!(links[bits] & (1 << i)));
  return { album, open, clues, found: album.plays.filter(Boolean).length };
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
