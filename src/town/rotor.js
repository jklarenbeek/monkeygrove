import { reducedMotion } from '../a11y.js';
import { colours } from './plan.js';

// One merged mesh per building. All dimensions below are the editor's block
// coordinates. The rotating parts are mounted on separate local axles.
export function rotor(place, art, group, t, live) {
  const wheel = t.id === 'wheel';
  const hub = art.group(group, 30, wheel ? 34 : 40, wheel ? 34 : 39);
  const b = art.batch(hub), c = colours[t.paint];
  const n = wheel ? 8 : t.style === 2 ? 4 : 3;
  b.box(0x19526a, 0, 0, 1, 8, 8, 5);
  for (let i = 0; i < n; i++) {
    const a = i * 2 * Math.PI / n;
    const x = Math.sin(a), y = Math.cos(a);
    for (let r = 2; r <= 22; r += 2) b.box(0xfff7ce, x * r, y * r, 0, wheel ? 2 : 5, wheel ? 2 : 5, 2);
    b.box(i % 2 || !wheel ? c : 0xff6147, x * 22, y * 22, 1, wheel ? 10 : 6, wheel ? 10 : 6, 6);
    if (wheel) {
      for (let j = 0; j < 5; j++) {
        const angle = a + j * Math.PI / 20;
        b.box(0xffea7a, Math.sin(angle) * 22, Math.cos(angle) * 22, -1, 4, 4, 3);
      }
    }
  }
  b.finish();
  hub.rotation.z = .3;
  if (live && !reducedMotion()) place.addEntity({ update(dt) {
    if (!place.routine?.shelter) hub.rotation.z -= dt * (wheel ? .00055 : place.routine?.breeze ? .003 : .0012);
  } });
  return hub;
}
