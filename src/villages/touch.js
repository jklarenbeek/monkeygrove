// The picture of a village answers a finger. A house, a shop or the lighthouse (`does`) presses its own
// button below, so it can do no more than that button may do. A friend hops and turns round, and the
// little whale blows water (`plays`). Not while a task is on the screen.
import { Raycaster, Vector2 } from 'three';
import { ease, squashPulse } from '../anim.js';

const HOP = 720;
const ray = new Raycaster(), at = new Vector2();
// On the first pages the picture opens things, on the pages of a feast there are only friends to greet.
export const doors = ['town', 'shops', 'moon'];
export const places = [...doors, 'garden', 'today', 'gift', 'party', 'ending', 'won'];

export const does = (thing, action) => { thing.userData.does = action; return thing; };

// What is under this point of the screen: { does }, { pal }, { plays } or null. The shops share one
// drawing, so there `street` tells by the place of the finger.
export function find({ scene, camera, street }, x, y, w, h) {
  ray.setFromCamera(at.set(x / w * 2 - 1, 1 - y / h * 2), camera);
  for (const { object, point } of ray.intersectObjects(scene.children, true)) {
    if (point.z < -9) return null; // the sea and the sky
    for (let o = object; o; o = o.parent) {
      if (o.visible === false) break;
      if (o.userData.alive) return { pal: o };
      if (o.userData.plays) return { plays: o.userData.plays };
      if (o.userData.does) return { does: o.userData.does };
      if (o === street?.root) return street.door(point);
    }
  }
  return null;
}

// A friend may be no wider than a fingertip, so a finger just beside one counts too.
const BESIDE = [[0, -12], [0, 12], [-12, 0], [12, 0]];
export function near(view, x, y, w, h) {
  const found = find(view, x, y, w, h);
  if (found) return found;
  for (const [dx, dy] of BESIDE) {
    const beside = find(view, x + dx, y + dy, w, h);
    if (beside?.pal) return beside;
  }
  return null;
}

// Friends that hop, with all they wear and carry. The scene moves them too, so each picture takes the hop
// back first (`rest`) and adds it again after the scene has had its say (`update`).
export class Hops {
  constructor() { this.all = new Map(); }

  add(pal) {
    if (this.all.has(pal)) return false;
    this.all.set(pal, { k: 0, up: 0, turn: 0, tall: 1, wide: 1 });
    return true;
  }

  _lay({ position, rotation, scale }, { up, turn, tall, wide }, way) {
    position.y += up * way;
    rotation.y += turn * way;
    scale.y *= tall ** way;
    scale.x *= wide ** way;
    scale.z *= wide ** way;
  }

  rest() {
    for (const [pal, hop] of this.all) {
      this._lay(pal, hop, -1);
      if (hop.k === 1) this.all.delete(pal);
    }
  }

  update(dt, calm) {
    for (const [pal, hop] of this.all) {
      const k = Math.min(1, hop.k + dt * 1000 / HOP), { sy, sxz } = squashPulse(k, calm ? .06 : .1);
      Object.assign(hop, { k, tall: sy, wide: sxz, up: calm ? 0 : Math.sin(k * Math.PI) * (pal.userData.headH || 1) * .42, turn: calm ? 0 : ease.inOutQuad(k) * Math.PI * 2 });
      this._lay(pal, hop, 1);
    }
  }
}
