// How often each house on Music Beach was played to the end, in the order of `houses`.
const most = 9999;
export const readBeach = value => ({
  plays: Array.from({ length: 7 }, (_, i) => {
    const n = value?.plays?.[i];
    return Number.isSafeInteger(n) && n > 0 ? Math.min(n, most) : 0;
  }),
});
export function played(profile, i) {
  profile.beach = readBeach(profile.beach);
  return (profile.beach.plays[i] = Math.min(most, profile.beach.plays[i] + 1));
}
