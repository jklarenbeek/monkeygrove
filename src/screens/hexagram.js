import { islandHexagram } from '../story/engine.js';
import { LINE_POLARITY, LINE_BIT } from '../story/constants.js';
import { echoShadow } from '../story/pacing.js';

// Six stacked lines, line 6 (top) -> line 1 (bottom). Drawn lines are solid and
// bright; not-yet-drawn lines sit faint at their eventual yang/yin shape. The
// line(s) being celebrated this beat pulse. The intro shows the same motif (a
// fallen, all-faint island), so this module loads with the title screen.
// With `shadow`, each line takes its shape from the ECHO of the island —
// echoShadow(islandHexagram): every line flipped, gold turned to moon-silver.
// That is the Gray Echo Realm drawn by the engine's own inversion.
export function storyHexagram(story, highlight = [], { shadow = false } = {}) {
  const hi = new Set(highlight);
  const shadowHex = shadow ? echoShadow(islandHexagram(story)) : 0;
  let rows = '';
  for (let i = 5; i >= 0; i--) {
    const yang = shadow ? ((shadowHex >> LINE_BIT[i]) & 1) === 1 : LINE_POLARITY[i] === 1;
    const drawn = !!story.lines[i];
    const bar = yang
      ? '<span style="display:inline-block;width:128px;height:14px;border-radius:7px;background:currentColor"></span>'
      : '<span style="display:inline-block;width:56px;height:14px;border-radius:7px;background:currentColor"></span>'
        + '<span style="display:inline-block;width:16px"></span>'
        + '<span style="display:inline-block;width:56px;height:14px;border-radius:7px;background:currentColor"></span>';
    const color = drawn ? (shadow ? '#b9c9dd' : '#f4c95d') : 'rgba(110,84,48,.17)';   // a groove in the cream of the card
    const pulse = hi.has(i) ? 'animation:slot-pulse 1.1s ease-in-out infinite;' : '';
    rows += `<div style="color:${color};line-height:0;margin:5px 0;${pulse}">${bar}</div>`;
  }
  return `<div style="display:flex;flex-direction:column;align-items:center">${rows}</div>`;
}
