// Places: ASCII-template dioramas (chambers + hub island), instanced tile floors,
// water, themed decoration, marker extraction. Public barrel over the split modules:
//   templates.js  the hand-authored ASCII boards + the marker-char legend
//   layout.js     reads a board
//   place.js      the shared Place scene base (chambers, business, cutscenes, stage)
//   hubplace.js   the HubPlace subclass (portals, gem tree, builds, bloom)
// board.js (vary / scatter / host a problem) is not here: only lessons load it.
export { TEMPLATES, HUB_PORTALS } from './templates.js';
export { parseLayout } from './layout.js';
export { Place } from './place.js';
export { HubPlace } from './hubplace.js';
