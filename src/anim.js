// Tiny tween engine + easing. One global ticker driven by main loop's update(dt).

export const ease = {
  linear: (t) => t,
  inQuad: (t) => t * t,
  outQuad: (t) => t * (2 - t),
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t),
  outCubic: (t) => 1 + (--t) * t * t,
  outBack: (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  outElastic: (t) => t === 0 || t === 1 ? t :
    Math.pow(2, -10 * t) * Math.sin((t - 0.075) * (2 * Math.PI) / 0.3) + 1,
  outBounce: (t) => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
};

const active = new Set();

// tween({ from, to, ms, ease, onUpdate(v, t), onDone, delay })
export function tween(opts) {
  const tw = {
    t: -(opts.delay || 0),
    ms: opts.ms || 300,
    from: opts.from ?? 0,
    to: opts.to ?? 1,
    ease: opts.ease || ease.outQuad,
    onUpdate: opts.onUpdate,
    onDone: opts.onDone,
    cancelled: false,
    cancel() { this.cancelled = true; active.delete(this); },
  };
  active.add(tw);
  return tw;
}

export function updateTweens(dtMs) {
  for (const tw of [...active]) {
    if (tw.cancelled) continue;
    tw.t += dtMs;
    if (tw.t < 0) continue;
    const k = Math.min(1, tw.t / tw.ms);
    const v = tw.from + (tw.to - tw.from) * tw.ease(k);
    tw.onUpdate?.(v, k);
    if (k >= 1 && !tw.cancelled) { // cancelled in its own last frame: it is not done
      active.delete(tw);
      tw.onDone?.();
    }
  }
}

export function delay(ms, fn) {
  return tween({ ms, onUpdate: () => {}, onDone: fn });
}

export function cancelAllTweens() { active.clear(); }

// --- Pure animation utilities — side-effect-free; callers mutate the mesh.
// Shortest-arc eased yaw step (wraps to [-π, π]). Generalizes the inline facing lerp.
export function dampRotateToward(cur, target, k) {
  let d = target - cur;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return cur + d * Math.max(0, Math.min(1, k));
}

// Yaw to face a point under the +Z convention (matches Player.face()).
export function lookAtYaw(fromX, fromZ, toX, toZ) {
  return Math.atan2(toX - fromX, toZ - fromZ);
}

// Small additive breathing offset (Y or scale) — the shared idle bob.
export function idleBob(t, speed = 1, amp = 0.04) {
  return Math.abs(Math.sin(t * speed)) * amp;
}

// Hop arc height at progress k (0..1): 0 at the ends, peak at the middle.
export function hopArc(k, height = 1) {
  return Math.sin(k * Math.PI) * height;
}

// One-shot squash→recover for celebrations/landings (neutral at k=0 and k=1).
export function squashPulse(k, amount = 0.2) {
  const p = Math.sin(Math.max(0, Math.min(1, k)) * Math.PI);
  return { sy: 1 + amount * p, sxz: 1 - amount * 0.6 * p };
}

// Damped one-shot wobble for gentle tilts (starts and settles at 0).
export function wobble(k, amount = 0.1, freq = 3) {
  const kk = Math.max(0, Math.min(1, k));
  return Math.sin(kk * freq * Math.PI) * amount * (1 - kk);
}

// Squash & stretch helper for hop animations: returns {sy, sxz}
export function squash(k) {
  // k 0..1 over a hop: anticipate squash, stretch mid-air, land squash
  if (k < 0.15) { const s = 1 - 0.25 * (k / 0.15); return { sy: s, sxz: 1 + 0.18 * (1 - s) * 4 }; }
  if (k < 0.6) { const s = (k - 0.15) / 0.45; return { sy: 1 + 0.22 * Math.sin(s * Math.PI), sxz: 1 - 0.1 * Math.sin(s * Math.PI) }; }
  const s = (k - 0.6) / 0.4;
  const land = Math.sin(s * Math.PI);
  return { sy: 1 - 0.18 * land, sxz: 1 + 0.12 * land };
}

// The friends are thin from the side. Whoever wants to look at something never stands quite side-on to
// the camera of the islands, but at least thirty degrees off it, towards the nearer side.
export function broad(yaw) {
  const off = Math.atan2(Math.sin(yaw - Math.PI / 4), Math.cos(yaw - Math.PI / 4)), a = Math.abs(off);
  if (a <= Math.PI / 3 || a >= Math.PI * 2 / 3) return yaw;
  return Math.PI / 4 + Math.sign(off) * Math.PI / 3 * (a > Math.PI / 2 + .1 ? 2 : 1);
}
