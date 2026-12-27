// Every kind of surface has its own small program on the graphics chip. A weak phone needs tens of
// milliseconds to make one, and the picture waits for it. three.js throws a program away with the
// last thing that wore it, so every step into a lesson and back made the same twenty again.
// Here the first of each kind stays. There are a few dozen kinds in the whole game.
const MOST = 90;

const none = () => {};

/** Call this before a scene is taken away: what it was drawn with is there for the next one. */
export function keepPrograms(renderer, scene) {
  const { programs } = renderer.info;
  if (!programs || programs.length > MOST) return;
  scene.traverse(({ material }) => {
    for (const one of [material].flat()) {
      if (!one) continue;
      for (const program of renderer.properties.get(one).programs?.values() || []) {
        if (program.kept) continue;
        program.kept = true;
        // A written shader is recognised by its text, and three.js forgets the text with the last
        // material that has it. So this material is never let go. Of the others a count is enough.
        if (one.isShaderMaterial) one.dispose = none;
        else program.usedTimes++;
      }
    }
  });
}

/**
 * The chip makes the programs for these things while the page goes on. A picture asked too early
 * waits for them. `things` may still be outside the scene. Resolves at the latest after `most` ms.
 * Not with `compileAsync` of three.js: that throws when somebody takes the things away meanwhile.
 */
export function programsReady({ renderer, scene, camera }, things = scene, most = 1500) {
  const waiting = renderer.compile(things, camera, scene), late = performance.now() + most;
  for (const material of waiting) if (isReady(material)) waiting.delete(material);
  if (!waiting.size) return null;
  return new Promise(done => {
    const look = () => {
      for (const material of waiting) if (isReady(material)) waiting.delete(material);
      if (!waiting.size || performance.now() > late) done(); else setTimeout(look, 10);
    };
    look();
  });
  function isReady(material) {
    const { currentProgram } = renderer.properties.get(material);
    return !currentProgram || currentProgram.isReady();
  }
}
