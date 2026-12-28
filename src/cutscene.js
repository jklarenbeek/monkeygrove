// Lazy entry for the story cutscenes (src/cutscene/). main.js dynamically
// import()s this barrel from playCutscene(), so Rollup bundles the director,
// the dialog overlay, the scene scripts, and the diorama place into one async
// `cutscene-*` chunk the title/hub never download up front. The DOM card
// screens (screens/explorers.js, screens/story.js) are the fallback. They
// come with panels.js, which is there before play begins, so story flow never waits for
// this chunk.
export { CutscenePlace } from './cutscene/place.js';
export { CutsceneDirector } from './cutscene/director.js';
export { CUTSCENES } from './cutscene/scenes.js';
export { playPlaced } from './cutscene/run.js';
