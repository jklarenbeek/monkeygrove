import { recordings } from '../music/recordings.js';

// What the save keeps about Music Beach: how often each house was played to the end, in the order of
// `houses`, and for the Crab Club how often each of its games, which rhythms were named and the beat
// that was kept. A beat is four numbers of eight bits, see ../music/beach/floor.js.
const most = 9999;
const counts = (value, n) => Array.from({ length: n }, (_, i) => (Number.isSafeInteger(value?.[i]) && value[i] > 0 ? Math.min(value[i], most) : 0));
const whole = (n, below) => Number.isInteger(n) && n >= 0 && n < below;

export const readBeach = value => {
  const { club } = value || {},
    beach = { plays: counts(value?.plays, 7) };
  if (club && typeof club === 'object') {
    beach.club = { games: counts(club.games, 5), rhythms: whole(club.rhythms, 4096) ? club.rhythms : 0 };
    if (Array.isArray(club.beat) && club.beat.length === 4 && Array.from(club.beat).every(n => whole(n, 256)) && club.beat.some(Boolean)) beach.club.beat = [...club.beat];
    if (beach.club.beat && club.recordings) beach.club.recordings = recordings(club.recordings, 2 ** 32);
  }
  return beach;
};
export const readClub = profile => readBeach(profile.beach).club || { games: [0, 0, 0, 0, 0], rhythms: 0 };

export function played(profile, i) {
  profile.beach = readBeach(profile.beach);
  return (profile.beach.plays[i] = Math.min(most, profile.beach.plays[i] + 1));
}
export function keep(profile, change) {
  profile.beach = { ...readBeach(profile.beach), club: { ...readClub(profile), ...change } };
}
