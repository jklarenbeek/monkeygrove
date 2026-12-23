import { makeProp } from '../entities.js';
import { tween, ease } from '../anim.js';
import { reducedMotion } from '../a11y.js';

const heart = {
  palette: { R: '#e32a5e', P: '#ff6b85', W: '#fff2de' },
  layers: ['...R...', '..RPR..', '.RPPPR.', 'RPPPPPR', 'RPWPPPR', 'RWPPRPR', '.RR.RR.'].map(row => [row]),
};

// A brief reaction shot before the wide, child-paced payoff. The heart stays
// with the set and a still pose replaces the whole flourish in calm mode.
export function reaction(director, id) {
  const { world } = director.game;
  const actor = director.actors[id];
  const mesh = actor.mesh;
  const token = makeProp(heart, .34, 'story-heart');
  token.name = 'story-heart';
  director.place.group.add(token);
  token.position.copy(mesh.position);
  token.position.y += 1.02;
  token.position.x -= .11;
  token.position.z += .11;
  token.quaternion.copy(world.camera.quaternion);
  actor.face(1,1);
  mesh.rotation.y = actor.facing;
  if (reducedMotion()) return Promise.resolve();

  // Frame a single face, without a sliver of a second face at the edge.
  const others = Object.values(director.actors).filter(a => a !== actor);
  function showOthers(visible) {
    for (const other of others) {
      other.mesh.visible = visible;
      if (other.shadow) other.shadow.visible = visible;
    }
  }
  showOthers(false);
  const target = mesh.position.clone();
  target.y += .68;
  world.followObj = world.followMode = null;
  world.boardCenter.copy(target);
  world.target.copy(target);
  world.goal.copy(target);
  // The low tier uses the same close-up with a straight cut instead of a push.
  world._shotTween?.cancel?.();
  const span = (id === 'turtle' ? 3.25 : 2.2) * world.zoom / Math.max(1, 1.15 * innerHeight / innerWidth);
  world.setSpan(span);
  world.cameraShot({ span, fromSpanMul: 1.23, duration: 920 });
  const scale = token.scale.x;
  token.scale.setScalar(0);
  return new Promise(resolve => director._tweens.push(tween({
    ms: 1200, onDone: () => { showOthers(true); resolve(); },
    onUpdate: (_, k) => {
      const appear = Math.min(1, Math.max(0, (k - .16) * 2.8));
      const nod = Math.sin(Math.PI * k);
      mesh.rotation.z = .15 * nod;
      mesh.rotation.x = .18 * Math.sin(2 * Math.PI * k) * nod;
      token.scale.setScalar(scale * ease.outBack(appear));
      token.position.y = mesh.position.y + .85 + .17 * appear + .06 * nod;
    },
  })));
}
