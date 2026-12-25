// Keeps the island smooth on the device it is actually running on.
//
// config.js can only guess at launch: a browser says little about its graphics
// chip. This watches the real time between frames and, on 'auto', takes one
// small step down at a time until play is smooth. It never steps up during
// play, so the picture cannot flicker between two looks.
//
// What it can change right away comes first: fewer pixels, then no glow pass,
// then no sun shadows. If that is not enough the next launch starts one tier
// lower (gfx.js reads the note). The note expires, so a phone that was only hot
// or low on battery gets its beauty back.
const KEY = 'monkeygrove.pace';
const ORDER = ['low', 'medium', 'high'];
const KEEP_DAYS = 21;

export const STEPS = [
  { ratio: 1, glow: true, shadows: true },
  { ratio: .8, glow: true, shadows: true },
  { ratio: .7, glow: false, shadows: true },
  { ratio: .6, glow: false, shadows: false },
];

const SLOW = 25;          // ms between frames, 40 a second
const VERY_SLOW = 40;
const CRAWL = 120;        // nobody can play this: no small steps, straight to the simplest
const WINDOW = 50;        // frames in one reading
const LONG = 4000;        // ms: a crawling device is judged on fewer frames
const IGNORE = 350;       // once or twice: a hidden tab or a loading scene

export class Pace {
  constructor({ apply, remember } = {}) {
    this.apply = apply;
    this.remember = remember;
    this.step = 0;
    this.rest(3000);
  }

  // A new scene uploads and compiles. Do not judge the device by that.
  rest(ms = 2000) {
    this.wait = Math.max(this.wait || 0, ms);
    this.times = [];
    this.spent = 0;
    this.slow = 0;
  }

  frame(ms) {
    if (this.done || !(ms > 0)) return;
    // Three in a row are no pause any more. That is how the slowest devices look.
    this.gaps = ms > IGNORE ? (this.gaps || 0) + 1 : 0;
    if (this.gaps && this.gaps < 3) { this.rest(1000); return; }
    if (this.wait > 0) { this.wait -= ms; return; }
    this.times.push(ms);
    this.spent += ms;
    if (this.times.length < WINDOW && (this.spent < LONG || this.times.length < 5)) return;
    const middle = this.times.sort((a, b) => a - b)[this.times.length >> 1];
    this.times = [];
    this.spent = 0;
    if (middle <= SLOW) { this.slow = 0; return; }
    if (middle >= CRAWL) {
      this.done = true;
      this.remember?.(ORDER.length);
      this.set(STEPS.length - 1);
      return;
    }
    // One slow reading may be another app waking up. Two in a row are the device.
    if (++this.slow < 2) return;
    this.first ??= middle;
    if (this.step >= 2 && middle > this.first * .92) {
      // Fewer pixels did not help, so give them back. Either the browser is held
      // at 30 frames to save power, or the processor needs a simpler island.
      this.done = true;
      this.set(0);
      if (middle >= VERY_SLOW) this.remember?.();
      return;
    }
    if (this.step === STEPS.length - 1) {
      this.done = true;
      this.remember?.();
      return;
    }
    this.set(this.step + 1);
  }

  set(step) {
    this.step = step;
    this.rest(900);
    this.apply?.(STEPS[step]);
  }
}

const today = () => Math.floor(Date.now() / 864e5);

export function rememberTier(tier, down = 1) {
  const lower = ORDER[Math.max(0, ORDER.indexOf(tier) - down)];
  try { localStorage.setItem(KEY, JSON.stringify({ tier: lower, day: today() })); } catch { /* private window */ }
}

export function forgetTier() {
  try { localStorage.removeItem(KEY); } catch { /* private window */ }
}

// The guess, unless this device showed before that it needs less.
export function knownTier(guess) {
  try {
    const { tier, day } = JSON.parse(localStorage.getItem(KEY)) || {};
    const age = today() - day;
    if (ORDER.includes(tier) && age >= 0 && age < KEEP_DAYS) return ORDER[Math.min(ORDER.indexOf(tier), ORDER.indexOf(guess))];
  } catch { /* no storage, or not ours */ }
  return guess;
}
