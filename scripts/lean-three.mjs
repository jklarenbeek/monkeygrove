// Leaves out parts of three.js that this game never uses, but that the renderer always takes along:
// virtual reality, light from a surrounding picture, and saving a scene as JSON. Only in a build.
const none = 'throw new Error("Left out of the game, see scripts/lean-three.mjs")';
const STANDINS = {
  WebXRManager: `class WebXRManager {
  constructor() { this.enabled = this.isPresenting = this.cameraAutoUpdate = false; }
  addEventListener() {}
  removeEventListener() {}
  setAnimationLoop() {}
  updateCamera() {}
  getCamera() { return null; }
  getEnvironmentBlendMode() {}
  getDepthSensingMesh() { return null; }
  hasDepthSensing() { return false; }
  dispose() {}
}`,
  PMREMGenerator: `class PMREMGenerator { constructor() { ${none}; } }`,
};

// `parse` gives the tree of a script. Throws when a new three.js looks different.
export function lean(code, file, parse) {
  const cuts = [];
  for (const node of parse(code).body) {
    if (node.type !== 'ClassDeclaration') continue;
    const standin = file === 'three.module.js' && STANDINS[node.id.name];
    if (standin) cuts.push([node.start, node.end, standin]);
    // A copy of an object writes its `userData` as JSON, so the method has to stay, and stay short.
    else for (const m of node.body.body) if (m.key?.name === 'toJSON' && m.end - m.start > 200) cuts.push([m.start, m.end, 'toJSON() { return {}; }']);
  }
  if (cuts.length < (file === 'three.module.js' ? 2 : 10)) throw new Error(`${file} has changed: check scripts/lean-three.mjs`);
  for (const [from, to, text] of cuts.reverse()) code = code.slice(0, from) + text + code.slice(to);
  return code;
}

export const leanThree = () => ({
  name: 'monkeygrove-lean-three',
  apply: 'build',
  transform(code, id) {
    const file = id.match(/\/three\/build\/(three\.(?:core|module)\.js)$/)?.[1];
    return file && { code: lean(code, file, text => this.parse(text)), map: null };
  },
});
