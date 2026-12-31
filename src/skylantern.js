// A tap on the crate of the harbour market (atlas/quiet.js) sends a paper lantern up into the sky. It sways, shines after dark
// and grows small far above the island. On every tier, one draw each. Nothing is counted, paid or saved.
import { Color } from 'three';
import { sculptor } from './grove/sculptor.js';
import { makeGlowSprite } from './glow.js';
import { tween, ease } from './anim.js';
import { reducedMotion } from './a11y.js';
import { audio } from './audio.js';
import { GFX } from './gfx.js';

export const MOST = 6; // in the air at once
const HIGH = 7.5, NOTES = [72, 74, 76, 79, 81, 84];
let flown = 0;

export function sendUp(place, spot, papers) {
  const sky = place.skyLanterns ||= new Set();
  if (reducedMotion() || sky.size >= MOST) return false;
  const n = flown++, art = sculptor(), lantern = art.group(place.group, spot.x, spot.y, spot.z), { box, finish } = art.batch(lantern, true), paper = papers[n % papers.length];
  // Narrow below and wide above. The flame lights the paper from below, so it is palest there.
  const tone = new Color(), warm = new Color(0xfff6d0), deep = new Color(0x7a3b52);
  for (const [y, w, h, light] of [[.09, .25, .12, .62], [.2, .31, .12, .34], [.32, .37, .14, .1], [.43, .37, .1, -.08], [.51, .27, .07, -.2]]) {
    box(tone.set(paper).lerp(light > 0 ? warm : deep, Math.abs(light)).getHex(), 0, y, 0, w, h, w);
  }
  box(0x6d4226, 0, .015, 0, .27, .035, .27);
  box(0xffe27a, 0, -.045, 0, .1, .09, .1);
  finish();
  if (GFX.ambientScale > .5 && place.lamp > .2) {
    const glow = makeGlowSprite(paper, .6, .5);
    glow.position.y = .22;
    lantern.add(glow);
  }
  sky.add(lantern);
  audio.note(NOTES[n % NOTES.length]);
  const side = n % 2 ? 1 : -1;
  tween({ ms: 9000, ease: ease.linear, onUpdate(_, k) {
    const t = k * 9, up = k * k * (1.6 - .6 * k); // slow at first, then the warm air takes it
    lantern.position.set(spot.x + Math.sin(t * .9) * .22 * side * Math.min(1, t) + k * .8 * side, spot.y + up * HIGH, spot.z - k * .8 * side);
    lantern.rotation.set(0, t * .25 * side, Math.sin(t * 1.3) * .08);
    lantern.scale.setScalar(Math.min(1, .2 + k * 12, (1 - k) * 4) || .01);
  }, onDone() {
    lantern.removeFromParent();
    sky.delete(lantern);
    art.dispose();
    for (const o of lantern.children) if (o.isSprite) o.material.dispose();
  } });
  return true;
}
