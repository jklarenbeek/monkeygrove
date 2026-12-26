// Quality tiers — the foundation every "liveliness" feature keys off.
//
// Instead of the old binary QUALITY ('low' | 'high'), the renderer and every scene
// feature read a single resolved feature-flag object, `GFX`, computed ONCE per
// session from three inputs: the auto-detected device tier, the player's "Graphics"
// setting, and reducedMotion(). Feature code asks `GFX.bloom`, `GFX.fog`,
// `GFX.decorDensity`, … instead of scattering ad-hoc `if (QUALITY === 'high')`
// checks — and so there is a single, testable place that guarantees a clean
// rollback boundary.
//
// HARD RULES (tested in tests/gfx.test.mjs):
//   1. The `low` tier never costs a slow device more than the original renderer did:
//      no shadows, no tone mapping, no shaders of our own. Colours and light are free,
//      so it may look as good as they allow (one painted sea, green terraces, snow).
//   2. The default 'auto' setting resolves purely from the detected device tier
//      (desktop → `high`, capable phone/tablet → `medium`, weak/tiny touch
//      device → `low`) — see config.js QUALITY for the capability heuristic.
// Because of (1)/(2) the per-tier table below is intentionally conservative: only
// `shadows`/`shadowMapSize` are wired up by the renderer (world.js). Every other flag
// is declared so individual features have a home, but flipping one on is that feature's
// job, not this table's — so `high` keeps shadowMapSize at today's 1024 (the high-tier
// shadow pass raises it).
import { QUALITY } from './config.js';
import { renderSettings } from './state.js';
import { reducedMotion as a11yReducedMotion } from './a11y.js';
import { knownTier } from './pace.js';

// The valid values for the user-facing "Graphics" setting.
export const GRAPHICS_SETTINGS = ['auto', 'low', 'medium', 'high'];

// Auto device tier == the QUALITY heuristic (config.js): desktops → 'high',
// capable phones/tablets → 'medium', genuinely weak or tiny touch devices →
// 'low'. A device that could not keep up before starts lower (pace.js). The
// Graphics setting overrides in either direction.
export function detectDeviceTier() { return knownTier(QUALITY); }

// Per-tier flag sets. Tune per feature; keep the `low` column == today's renderer.
const TIERS = {
  low: {
    tier: 'low',
    shadows: false, shadowMapSize: 0, contactShadows: true,   // P2
    toneMap: false, fog: false,                                // P1
    bloom: false, bloomHalfRes: false, glowSprites: true,      // P6
    dof: false,                                                // P12
    decorDensity: 0, ambientScale: 0.35,                       // P3 / P4-P5
    water: 'flat',                                             // P7
    npcRoutines: 'limited', cameraMoments: 'minimal',          // P9 / P12
    perspectiveHub: false,                                     // P12 (optional)
  },
  medium: {
    tier: 'medium',
    shadows: true, shadowMapSize: 1024, contactShadows: true,
    toneMap: true, fog: true,
    bloom: false, bloomHalfRes: false, glowSprites: true,
    dof: false,
    decorDensity: 1, ambientScale: 0.75,
    water: 'animated',
    npcRoutines: 'full', cameraMoments: 'full',
    perspectiveHub: false,
  },
  high: {
    tier: 'high',
    // The high tier raises the sun shadow map 1024 → 2048 (crisper, with bias
    // re-tuned for the finer texel in world.js). Medium stays 1024; low stays off.
    shadows: true, shadowMapSize: 2048, contactShadows: true,
    toneMap: true, fog: true,
    bloom: true, bloomHalfRes: true, glowSprites: true,
    dof: true,
    decorDensity: 2, ambientScale: 1.0,
    water: 'animated',
    npcRoutines: 'full', cameraMoments: 'full',
    perspectiveHub: false,
  },
};

// Pure resolver — exported for testing. Given the device `tier`, the user `setting`
// ('auto' | 'low' | 'medium' | 'high'), and `reducedMotion`, return a frozen flags
// object. reducedMotion folds the *motion-heavy* flags down (it never disables
// static bloom/fog/tone mapping — those don't move, and a child on reduce-motion
// still deserves a pretty, calm island).
export function resolveGfx({ tier = 'high', setting = 'auto', reducedMotion = false } = {}) {
  const effective = setting === 'auto' ? tier : setting;
  const base = TIERS[effective] || TIERS[tier] || TIERS.high;
  const gfx = { ...base, reducedMotion: !!reducedMotion };
  if (reducedMotion) {
    gfx.ambientScale = Math.min(gfx.ambientScale, 0.35);
    gfx.dof = false;
    gfx.cameraMoments = 'minimal';
    gfx.water = 'flat';
    if (gfx.npcRoutines === 'full') gfx.npcRoutines = 'limited';
  }
  return Object.freeze(gfx);
}

// Motion budget for decorative, non-essential liveliness such as prop sway and
// GPU field wind. Low keeps a small `ambientScale` for sparse ambient actors, but
// the Low-tier contract says static decor/wind must be fully off.
export function ambientMotionScale(gfx = GFX, isReduced = gfx?.reducedMotion) {
  if (!gfx || isReduced || gfx.tier === 'low') return 0;
  return Math.max(0, gfx.ambientScale || 0);
}

// Read the persisted Graphics setting, defaulting to 'auto'. Defensive: renderSettings()
// touches localStorage, which can be unavailable (SSR / tests before loadSave).
function readSetting() {
  try {
    const g = renderSettings()?.graphics;
    return GRAPHICS_SETTINGS.includes(g) ? g : 'auto';
  } catch { return 'auto'; }
}

function currentReducedMotion() {
  try { return a11yReducedMotion(); } catch { return false; }
}

export const isAuto = () => readSetting() === 'auto';

// Resolve once at module load from the live inputs.
export let GFX = resolveGfx({
  tier: detectDeviceTier(),
  setting: readSetting(),
  reducedMotion: currentReducedMotion(),
});

// Re-resolve after the player changes the Graphics setting (or reduce-motion). Live
// bindings mean callers that `import { GFX }` see the new object after this runs —
// but flags baked into GL state at construction (shadows, tone mapping, a composer)
// only take effect on the next scene/renderer build, so the settings UI shows a
// gentle "applies next launch" hint for those.
export function refreshGfx() {
  GFX = resolveGfx({
    tier: detectDeviceTier(),
    setting: readSetting(),
    reducedMotion: currentReducedMotion(),
  });
  return GFX;
}

// ---------------------------------------------------------------------------
// Dev-only live tuning overrides. The dev tuning panel (devtools.js) writes here;
// feature code reads these so a value can be dialed in without a code edit. Defaults
// match today's look, so this object is a no-op until a slider is moved. NEVER read
// in production paths beyond the feature that owns each knob — it exists for tuning.
export const GFX_TUNING = {
  sunIntensity: 1.95,     // world.js DirectionalLight (Low; world.js has its own for the graded tiers)
  fillIntensity: 0.25,    // world.js fill light (Low)
  hemiIntensity: 1.35,    // world.js HemisphereLight (Low): white is white, nothing burns out
  exposure: 1.18,         // toneMappingExposure (only when GFX.toneMap)
  bloomIntensity: 1.0,    // P6
  waterSpeed: 1.0,        // P7
  ambientScale: 1.0,      // multiplier on GFX.ambientScale (P4/P5)
};
