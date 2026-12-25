// The cutscene runner, extracted from main.js into the lazy chunk so the
// scene-swap choreography ships with the director it drives. The Game shell's
// playCutscene() resolves the scene and guards the fallback; this owns the play.
import { Particles } from '../entities.js';
import { closeScreen } from '../screens/core.js';
import * as hud from '../hud.js';
import { runSceneTransition } from '../scene-transition.js';
import { CutscenePlace, roomy } from './place.js';
import { CutsceneDirector } from './director.js';

// A cutscene with its own diorama: swap the current place out (behind the
// portal transition), play, and leave the diorama standing — the caller's
// continuation (hub build, checkup screen) replaces or covers it.
export async function playPlaced(game, script) {
  const scene = roomy(script);
  game.mode = 'cutscene';
  game.setScene(null); // dialog owns the input; the continuation re-registers
  const token = ++game.flowToken;
  let director = null;
  await runSceneTransition(() => {
    if (token !== game.flowToken) return;
    closeScreen();
    hud.showHud(false);
    hud.hideBubble();
    game.clearPlace();
    game.player = null;
    game.pet = null;
    game.place = new CutscenePlace(game.world, scene.place);
    game.particles = new Particles(game.place.group);
    game.place.fx = game.particles;
    director = new CutsceneDirector(game, scene, { place: game.place });
  }, { kind: 'soft' });
  if (!director) return;
  try { await director.play(); } finally { director.dispose(); }
}
