// Barrel for the full-screen DOM overlays. The screens were split out of a single
// 1,353-line module into per-family files under src/screens/ (TODO_16); this file
// preserves the original public API so callers keep importing from './screens.js'
// (most do `import * as screens`). Shared spine + emoji maps live in screens/core.js.
export { closeScreen, esc, PET_EMOJI, HAT_EMOJI, WORLD_EMOJI } from './screens/core.js';
export { showAttract, newExplorer, editExplorer, showTitle, showStory, showFinale } from './screens/intro.js';
export { showLineCeremony, showStoryBeat, showAltar, storyHexagram } from './screens/story.js';
export { showCheckup } from './screens/checkup.js';
export { showSettings } from './screens/settings.js';
export { showShop, showPets, showHatch, showIsland } from './screens/cosmetics.js';
export { showGems } from './screens/gems.js';
export { showWalkStep, showWalkDone, showMemory, showProbeItem, showProbeDone } from './screens/memory.js';
export {
  showBusinessOrder, showBusinessPrep, showBusinessPayment,
  showBusinessStock, showBusinessUpgrades,
} from './screens/business.js';
export { showBusinessDaySummary } from './screens/business-summary.js';
export {
  showStageSongs, showStageEcho, showStageCount, showStageBeat,
} from './screens/stage.js';
export { showParents, showParentProfileSelect } from './screens/parents.js';
export { showResult } from './screens/result.js';
