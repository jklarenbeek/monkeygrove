// The island camera uses an isometric projection. Frame the performers in
// the clear part of the screen, including after a rotation or larger text.
export function composition(width, height, dialogTop, skipBottom, cast) {
  const scale = Math.SQRT1_2;
  const across = cast.map(p => (p.x - p.z) * scale);
  const down = cast.map(p => (p.x + p.z) * scale);
  const mid = a => (Math.min(...a) + Math.max(...a)) / 2;
  const range = a => Math.max(...a) - Math.min(...a);
  const room = Math.max(100, dialogTop - skipBottom);
  const margin = cast.length === 1 ? 1.9 : 2.45;
  const pixels = Math.min(width / (range(across) + margin), room / (range(down) * .63 + 2.35), 206);
  const v = height / pixels;
  return {
    x: (mid(down) + mid(across)) * scale, z: (mid(down) - mid(across)) * scale,
    // Move the target below the cast when dialogue covers the foreground.
    y: .48 + ((skipBottom + dialogTop - height) / 2) / (pixels * .776),
    span: v / Math.max(1, 1.15 * height / width),
  };
}

export function framePage(world, cast) {
  const dialog = document.getElementById('cutscene-dialog');
  const skip = document.getElementById('cutscene-skip');
  const fit = () => {
    if (!cast.length || !dialog.offsetHeight) return;
    const frame = composition(innerWidth, innerHeight, dialog.offsetTop, skip.offsetTop + skip.offsetHeight, cast);
    world._shotTween?.cancel?.();
    world.followObj = world.followMode = null;
    world.boardCenter.set(frame.x, frame.y, frame.z);
    world.goal.copy(world.boardCenter);
    world.target.copy(world.goal);
    world.setSpan(frame.span * world.zoom);
  };
  fit();
  const observer = window.ResizeObserver && new ResizeObserver(fit);
  observer?.observe(dialog);
  window.addEventListener('resize', fit);
  return () => {
    observer?.disconnect();
    window.removeEventListener('resize', fit);
  };
}
