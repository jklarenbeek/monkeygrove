// A child who thinks touches nothing. The island then needs half as many pictures, which spares
// the battery and keeps a cheap device cool, and a hot device is a slow one. The first touch, key
// or step of the camera brings all of them back.
const AFTER = 8000; // ms without a finger, a key or a moving camera
const APART = 30;   // ms between two pictures: every second one of a screen with 60 a second

export class Idle {
  constructor(view = window) {
    this.held = new Set();
    this.last = this.drawn = -Infinity;
    const wake = () => { this.last = performance.now(); };
    const listen = (types, act) => types.forEach(type => view.addEventListener(type, act, { capture: true, passive: true }));
    listen(['pointermove', 'keydown', 'keyup', 'wheel', 'resize'], wake);
    // A finger that lies still on the joystick is playing.
    listen(['pointerdown'], e => { this.held.add(e.pointerId); wake(); });
    listen(['pointerup', 'pointercancel'], e => { this.held.delete(e.pointerId); wake(); });
    listen(['blur'], () => this.held.clear());
  }

  // `still`: nothing moves the camera, and this is a scene somebody may think in.
  quiet(now, still) {
    if (!still || this.held.size) this.last = now;
    return now - this.last > AFTER;
  }

  // May this picture be skipped?
  skips(now, still) {
    if (this.quiet(now, still) && now - this.drawn < APART) return true;
    this.drawn = now;
    return false;
  }
}
