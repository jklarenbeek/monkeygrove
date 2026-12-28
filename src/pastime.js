// Something the explorer does while standing still beside a thing: fishing, toasting marshmallows. It is
// made of parts that follow each other. Every step the player asks for ends it at once, at any moment.
import { tween, ease } from './anim.js';

// `toy` has the direction to look in (`dir`) and knows its `guest`. `tidy` puts everything back.
// Returns null when the explorer has something else to do.
export function pastime(game, toy, tidy) {
  const { player } = game, m = player?.mesh;
  if (game.mode !== 'hub' || !m?.parent || player.hopping || player.locked || player.carrying || player.riding || player.queue.length || player.moveIntent) return null;
  let part = null;
  player.hopping = true; // a step that is asked for meanwhile waits in the queue
  player.face(toy.dir.x, toy.dir.z);
  m.rotation.y = player.facing;
  toy.guest = player;
  player.trick = () => {
    part?.cancel();
    player.trick = toy.guest = null;
    player.hopping = false;
    tidy();
  };
  const over = () => player.queue.length || player.moveIntent || game.mode !== 'hub' || game.player !== player;
  const end = () => { player.trick?.(); if (game.player === player) player._next(); };
  // One part. `move` may end it early by returning the next part.
  const phase = (ms, move, then) => {
    part = tween({ ms, ease: ease.linear, onUpdate(_, k) {
      const next = over() ? end : move(k);
      if (!next) return;
      part.cancel();
      next();
    }, onDone: then });
  };
  return { phase, end };
}
