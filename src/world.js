// Renderer, isometric ortho camera rig, lighting, picking.
import * as THREE from 'three';
import { TILE } from './config.js';
import { GFX, GFX_TUNING, ambientMotionScale, isAuto } from './gfx.js';
import { useQuickShadows } from './shadow.js';
import { drain, useDrain } from './drain.js';
import { RESTING } from './settle.js';
import { Pace, rememberTier } from './pace.js';
import { makeSky, SKY_HORIZON } from './sky.js';
import { folkLight, setWind } from './voxel.js';
import { driftClouds } from './ground.js';
import { tween, ease } from './anim.js';
import { reducedMotion } from './a11y.js';

const ISO_DIR = new THREE.Vector3(1, 1.15, 1).normalize();
const CAM_DIST = 40;

export function orbitIsoOffset(angle = 0, dist = CAM_DIST, target = new THREE.Vector3()) {
  target.copy(ISO_DIR).multiplyScalar(dist);
  if (angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const x = target.x * c - target.z * s;
    const z = target.x * s + target.z * c;
    target.x = x;
    target.z = z;
  }
  return target;
}

const CAM_OFF = orbitIsoOffset(0, CAM_DIST); // hot path: no per-frame clone
const _screenV = new THREE.Vector3();        // scratch for screenPos/magnetPick
const [_sunTo, _sunAt, _sunRight, _sunUp] = [0, 0, 0, 0].map(() => new THREE.Vector3());

// Screen-space share of one ground-plane world unit under the iso camera
// (derived from ISO_DIR so the two stay in sync) — used to pick a span that
// keeps a whole w×d tile board on screen at any aspect.
const _fwd = ISO_DIR.clone().negate();
const _upScr = new THREE.Vector3(0, 1, 0).projectOnPlane(_fwd).normalize();
const ISO_PROJ_H = Math.abs(new THREE.Vector3().crossVectors(_fwd, _upScr).x); // ≈ 0.71
const ISO_PROJ_V = Math.abs(_upScr.x);                                          // ≈ 0.45

// Ground-plane directions that a screen-space drag maps to under the iso camera
// — screen +X (right) and screen +Y (up). Used to turn a finger pan into a
// look-at offset so the world tracks the fingers. Derived from ISO_DIR so they
// stay in sync with the camera angle.
const SCREEN_RIGHT_GROUND = new THREE.Vector3(-_fwd.z, 0, _fwd.x).normalize();
const SCREEN_UP_GROUND = new THREE.Vector3()
  .crossVectors(SCREEN_RIGHT_GROUND, _fwd)
  .setComponent(1, 0)
  .normalize();

// Project the four legal hops onto the current view. Undo the same orbit
// that orbitIsoOffset applies to the camera. The projected lengths change
// as it turns, so compare the angle of each hop with the requested direction.
const GRID_STEPS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

export function screenDirToGridStep(sx, sy, orbit = 0, previous = null) {
  const length = Math.hypot(sx, sy);
  if (!length) return null;
  const c = Math.cos(orbit), s = Math.sin(orbit);
  let best = null, bestDot = -Infinity;
  for (const step of GRID_STEPS) {
    const [dx, dz] = step;
    const x = dx * c + dz * s, z = dz * c - dx * s;
    const gx = x * SCREEN_RIGHT_GROUND.x + z * SCREEN_RIGHT_GROUND.z;
    const gy = x * _upScr.x + z * _upScr.z;
    let dot = (gx * sx + gy * sy) / (Math.hypot(gx, gy) * length);
    // A held thumb can wobble a few degrees without turning. On an exact
    // tie prefer clockwise, preserving the original arrow-key directions.
    if (previous && dx === previous[0] && dz === previous[1]) dot += .14;
    if (Math.abs(dot - bestDot) < 1e-9 ? sx * gy < sy * gx : dot > bestDot) {
      bestDot = dot;
      best = step;
    }
  }
  return best;
}

// User zoom range: 1 = the auto fit/follow framing; >1 zooms in. Below 1 just
// pulls back a touch for breathing room.
const ZOOM_MIN = 0.8;
const ZOOM_MAX = 4;

// Opt-in via GFX.perspectiveHub: a narrow-FOV perspective camera gives the
// HUB gentle toy-diorama depth. It keeps the exact ISO_DIR angle — only the projection
// and camera distance change — so screenDirToGridStep() and picking stay valid and no
// input lock is needed. Chambers (frameBoard) ALWAYS stay orthographic.
const PERSP_FOV = 28;                                   // degrees — narrow, diorama-ish
const PERSP_TAN = Math.tan((PERSP_FOV * Math.PI) / 360); // tan(fov/2)

// Daylight moods (setDaylight): tiny hue/intensity nudges around the default
// rig ('noon' == exactly the constructor's values). All bright, all friendly.
// waterMood multiplies the water shader's tint so the sea agrees with the sun.
const DAYLIGHT = {
  noon:    { sun: 0xfff2d8, hemiSky: 0xeaf6ff, hemiGround: 0xcdeac0, sunMul: 1.00, waterMood: { r: 1, g: 1, b: 1 } },
  morning: { sun: 0xfff8ea, hemiSky: 0xe2f3ff, hemiGround: 0xd2ecc8, sunMul: 0.97, waterMood: { r: 0.97, g: 1.0, b: 1.04 } },
  golden:  { sun: 0xffe2ae, hemiSky: 0xfff1d9, hemiGround: 0xdbe6b4, sunMul: 1.06, waterMood: { r: 1.05, g: 1.0, b: 0.95 } },
  breezy:  { sun: 0xfff6e0, hemiSky: 0xf0faff, hemiGround: 0xd6f0cc, sunMul: 1.03, waterMood: { r: 0.98, g: 1.02, b: 1.03 } },
};

// Where the lower edge of an element comes to rest. The banner drops in from above, so a look at the
// screen at that moment would find it outside, and the lesson would open too large.
function bottomAtRest(el) {
  let y = el.offsetHeight;
  for (let e = el; e; e = e.offsetParent) y += e.offsetTop;
  return y;
}

export class World {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({
      canvas, antialias: true, alpha: true, powerPreference: 'high-performance',
    });
    // Asking for error reports makes the browser wait for every shader, up to half a second
    // of the start on a slow phone. Only somebody who writes shaders needs them.
    this.renderer.debug.checkShaderErrors = !!import.meta.env?.DEV;
    // Half the pixels on Low. The words and buttons are not on the canvas and stay sharp.
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, GFX.tier === 'low' ? 1.4 : 2);
    this.renderer.setPixelRatio(this.pixelRatio);
    const { tier } = GFX;
    this.pace = new Pace({ apply: (step) => this.ease(step), remember: (down) => rememberTier(tier, down) });
    this.shadows = GFX.shadows;
    if (this.shadows) {
      useQuickShadows();
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    }
    // Tone-mapping atmosphere, ALL gated so low tier is byte-identical to before.
    // The neutral curve keeps the painted colours and only rolls off what is too
    // bright. The filmic curve used before it drained grass, sand and labels to a
    // milky pastel. outputColorSpace stays the three.js default sRGB.
    this.toneMap = GFX.toneMap;
    if (this.toneMap) {
      useDrain();
      this.renderer.toneMapping = THREE.NeutralToneMapping;
      this.renderer.toneMappingExposure = GFX_TUNING.exposure;
    }

    this.scene = new THREE.Scene();
    this.scene.background = null; // sky comes from the in-engine dome (toneMap on) or the CSS gradient (low)

    // In-engine gradient sky + gentle distance haze (medium/high only). The dome is
    // built once and shared; fog distances are derived from the framing each
    // projection update so the fully-framed board always stays crisp (no number,
    // stone, or number-line end is ever hazed — see _applyProjection).
    this.sky = null;
    this.fog = null;
    if (this.toneMap) {
      this.sky = makeSky();
      this.scene.add(this.sky);
    }
    if (GFX.fog) {
      this.fog = new THREE.Fog(SKY_HORIZON, 60, 160); // near/far retuned in _applyProjection
      this.scene.fog = this.fog;
    }

    this.orthoCam = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 200);
    // Optional perspective hub camera — built ONLY when the feature flag is
    // on, so the default rig is byte-identical to before. `this.camera` is always the
    // ACTIVE camera; pick(), _place(), and render() all read it, so framing methods
    // just point it at the right one (chambers force ortho; hub uses persp when on).
    this.perspCam = GFX.perspectiveHub ? new THREE.PerspectiveCamera(PERSP_FOV, 1, 0.1, 400) : null;
    this.camera = this.orthoCam;
    this.perspDist = CAM_DIST;            // camera distance along ISO_DIR (perspective)
    this._perspOff = new THREE.Vector3(); // reused per-frame in _place (no GC churn)
    this._orbitOff = new THREE.Vector3(); // reused when the player has orbited the view
    this.span = 14;                       // world units visible vertically-ish
    this.fitBoard = null;                 // when set: keep this {w,d} board fully in frame
    this.target = new THREE.Vector3();    // smoothed look-at
    this.goal = new THREE.Vector3();      // where target wants to be
    this.followObj = null;
    this.shakeAmp = 0;

    // user camera control, composited over the auto fit/follow base:
    //   zoom — multiplier on the framing span (1 = auto, >1 = closer)
    //   pan  — ground-plane offset added to the look-at (pinch/two-finger drag)
    // followMode decides whose position drives the look-at:
    //   'always' (hub) follows the player at any zoom; 'zoomed' (chamber) shows
    //   the whole board at min zoom and follows the player once zoomed in.
    this.zoom = 1;
    this.defaultZoom = 1;             // per-scene startup zoom (mobile starts closer)
    this.pan = new THREE.Vector3();
    this.cover = { right: 0, bottom: 0 }; // see uncover()
    this.panLimit = new THREE.Vector3(16, 0, 16);
    this.boardCenter = new THREE.Vector3();
    this.followMode = null;
    this.aspect = 1;
    this.orbit = 0;

    // Light rig. Intensities flow through GFX_TUNING so the dev sliders (gfxdev.js)
    // dial the warm/cool/hemisphere balance in by eye. When tone mapping is on we
    // retune for a touch more warm/cool contrast and ground-bounce — but keep fill
    // strong so faces, props, and numbers never fall into deep shadow (bright &
    // friendly beats moody for young learners). At low tier GFX_TUNING holds today's
    // exact values, so the rig is byte-identical to before.
    if (this.toneMap) {
      GFX_TUNING.sunIntensity = 2.05;
      GFX_TUNING.fillIntensity = 0.3;
      GFX_TUNING.hemiIntensity = 1.32;
      this.renderer.toneMappingExposure = GFX_TUNING.exposure = 1;
    }
    const hemi = new THREE.HemisphereLight(0xeaf6ff, 0xcdeac0, GFX_TUNING.hemiIntensity);
    this.hemi = hemi; // kept for the dev tuning panel (gfxdev.js)
    this.scene.add(hemi);
    this.folk = new THREE.Color(1, 1, 1); // how much warmer everybody is than the light, see climate.js
    this.sun = new THREE.DirectionalLight(0xfff2d8, GFX_TUNING.sunIntensity);
    this.sun.position.set(8, 14, 5);
    if (this.shadows) {
      this.sun.castShadow = true;
      const sz = GFX.shadowMapSize || 1024;
      this.sun.shadow.mapSize.set(sz, sz);
      this.sun.shadow.normalBias = 0.02; // the depth bias goes with the size of the box, see _aimSun
    }
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.fill = new THREE.DirectionalLight(0xbfd8ff, GFX_TUNING.fillIntensity);
    this.fill.position.set(-6, 8, -4);
    this.scene.add(this.fill);

    this.raycaster = new THREE.Raycaster();
    this.raycaster.layers.enable(RESTING); // a joined thing can still be tapped
    this.pickables = []; // set by current place (floor meshes with .gridInfo)

    // Selective bloom / DoF — HIGH tier only, and lazily loaded so the
    // postprocessing addons never enter the first-load `index` chunk (budget-guarded in
    // scripts/check-budget.mjs). Until it resolves — or if the chunk fails to load —
    // update() falls back to the plain direct render path, so nothing ever breaks.
    this.composer = null;

    window.addEventListener('resize', () => this.resize());
    this.resize();
    if (GFX.bloom || GFX.dof) this._initComposer();
  }

  async _initComposer() {
    if (this._composerInit) return;
    this._composerInit = true;
    try {
      const { createComposer } = await import('./postfx.js');
      const c = await createComposer(this.renderer, {
        width: window.innerWidth, height: window.innerHeight, halfRes: GFX.bloomHalfRes,
        amount: 0.3 * (GFX_TUNING.bloomIntensity || 1), // calm by default; dev slider scales it
      });
      if (c) {
        c.setSize(window.innerWidth, window.innerHeight);
        if (this.camera.isPerspectiveCamera && GFX.dof) c.setDofParams({ focus: this.perspDist });
        this.composer = c;
      }
    } catch { this.composer = null; }
  }

  // One reading of the clock per frame. A family that chose a quality keeps it.
  // The camera stands where it wants to be.
  get still() { return !this.flight && this.shakeAmp < .001 && this.target.distanceToSquared(this.goal) < 1e-4; }

  keepPace(ms) { if (isAuto()) this.pace.frame(ms); }

  // Lighten the picture without rebuilding the scene (pace.js decides when).
  ease({ ratio, glow, shadows }) {
    this.renderer.setPixelRatio(Math.max(.75, this.pixelRatio * ratio));
    this.glow = glow;
    this.sun.castShadow = this.shadows && shadows;
    this.renderer.domElement.dataset.pace = String(ratio);
    this.resize();
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    this.aspect = w / h;
    // fit-board mode (chambers): the whole diorama must stay visible on ANY
    // aspect — stones in the far corner can't hide off-screen, and number-line
    // magnitude estimation needs the full bridge in view. The fit targets the
    // USABLE viewport: the equation banner eats the top of the screen, so the
    // board fits and centers in the clear band below it instead of hiding a
    // slice of itself behind the HUD (worst on portrait phones).
    if (this.fitBoard) {
      const ins = this._viewInsets(h);
      const usable = Math.max(0.4, 1 - ins.top - ins.bottom);
      // `head` is the room for a stone and its number on the furthest tile.
      const { across = this.fitBoard.w + this.fitBoard.d, deep = across, head = 0 } = this.fitBoard;
      const horiz = across * TILE * ISO_PROJ_H + 1.5;  // side margin
      const vert = deep * TILE * ISO_PROJ_V + 1.5 + head;   // prop headroom (banner handled via insets)
      this.span = Math.max(vert / usable, horiz / this.aspect);
      this._insetShift = (ins.top - ins.bottom) / 2 + head / 2 / this.span; // fraction of view height
    } else {
      this._insetShift = 0;
    }
    this._applyProjection();
  }

  // Fractions of the viewport covered by persistent overlay UI, measured live
  // so language/wrapping changes are folded into the next resize()/frameBoard().
  // The equation banner always pins to the top; on small screens the verb panel
  // stacks under it (its position turns static inside #top-stack — style.css),
  // so it joins the inset there and stays a bottom overlay everywhere else.
  // Include a mounted opening cue at board fit time. Defensive: no DOM
  // (tests) or hidden elements → no insets.
  _viewInsets(h) {
    let top = 0;
    try {
      for (const id of ['banner', 'verb-panel', 'bubble']) {
        const el = document.getElementById(id);
        if (!el || el.classList.contains('hidden')) continue;
        if (id !== 'banner' && getComputedStyle(el).position !== 'static') continue;
        top = Math.max(top, bottomAtRest(el) / (h || 1));
      }
      top = Math.min(0.4, Math.max(0, top));
    } catch { /* no DOM (tests) -> no insets */ }
    const playing = typeof document !== 'undefined' && document.getElementById('hud')?.dataset?.task;
    // On a phone on its side the buttons stand in the corners, beside the lesson. Only the row
    // of helper questions still needs a little room below it.
    const low = h <= 480 && this.aspect > 1.5;
    return { top, bottom: playing && playing !== 'hub' ? low ? 44 / h : Math.min(.206, 84 / h) : 0 };
  }

  // Rebuild the ortho frustum from span + aspect + user zoom. Split out from
  // resize() so a pinch can re-zoom without recomputing the fit.
  _applyProjection() {
    const aspect = this.aspect || 1;
    // Keep a minimum horizontal span so portrait phones still see the diorama.
    // In fit-board mode `this.span` already folds in the aspect (via horiz/aspect
    // above), so the guard must NOT divide by aspect again — doing so double-counts
    // it and zooms a chamber to a tiny speck on portrait screens.
    const baseVSpan = this.fitBoard ? this.span : Math.max(this.span, (this.span * 1.15) / aspect);
    this.baseVSpan = baseVSpan;
    const vSpan = baseVSpan / this.zoom;
    // Distance from camera to the look-at plane. Ortho is a fixed rig distance; the
    // perspective hub camera backs off just far enough that a `vSpan`-tall slice fills
    // the frame at PERSP_FOV — so both projections frame the same board, only the
    // perspective one adds gentle depth falloff.
    let camDist = CAM_DIST;
    if (this.flight) {
      // A real lens for the title. Upright phones get a taller view, not a narrower one.
      this.camera.fov = aspect < 1 ? 62 : 48;
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
      if (this.fog) { this.fog.near = 26; this.fog.far = 118; }
      return;
    }
    if (this.camera.isPerspectiveCamera) {
      camDist = this.perspDist = vSpan / (2 * PERSP_TAN);
      this.camera.fov = PERSP_FOV;
      this.camera.aspect = aspect;
      this.camera.near = 0.1;
      this.camera.far = 400;
      this.camera.updateProjectionMatrix();
      // Keep DoF focused on the look-at plane so the player/build stays crisp.
      if (this.composer && GFX.dof) this.composer.setDofParams({ focus: this.perspDist });
    } else {
      // Frustum shift: with a top HUD inset the whole view slides up in world
      // space, so the framed board renders centered in the CLEAR band below the
      // banner. Picking stays exact — the raycaster reads this same projection.
      const { right, bottom } = this.cover;
      const shift = this.fitBoard ? ((this._insetShift || 0) - bottom / 2) * vSpan : 0;
      const aside = right / 2 * vSpan * aspect;
      this.camera.top = vSpan / 2 + shift;
      this.camera.bottom = -vSpan / 2 + shift;
      this.camera.left = (-vSpan * aspect) / 2 + aside;
      this.camera.right = (vSpan * aspect) / 2 + aside;
      this.camera.updateProjectionMatrix();
    }
    // Normal haze stays behind the framed board. In foggy outdoor
    // weather, bring it closer until leaving the island or the fog lifts.
    if (this.fog) {
      this.fog.near = camDist + baseVSpan * (this.mist ? -.36 : 1.1);
      this.fog.far = camDist + baseVSpan * (this.mist ? 1.42 : 3.2);
    }
  }

  // Point the active camera at the ortho or perspective rig. Framing methods call this:
  // chambers force ortho (math must stay perfectly readable); hub/static scenes use the
  // perspective camera when the feature flag built one. A no-op when already active.
  _useCamera(cam) {
    this.flight = null;
    drain.value.w = 0; // the land never stays grey behind the title
    if (!cam || this.camera === cam) return;
    this.camera = cam;
  }

  setSpan(span) {
    this.span = span;
    this.resize();
  }

  // ---------- user camera control (pinch-zoom / two-finger pan) ----------

  setMist(enabled) {
    if (this.mist === enabled) return;
    this.mist = enabled;
    if (this.fog) this._applyProjection();
  }

  setZoom(z) {
    this.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z));
    this._clampPan();           // zooming out shrinks how far you can pan
    this._applyProjection();
  }

  zoomBy(factor) { this.setZoom(this.zoom * factor); }

  // Pan the look-at by a finger drag (screen pixels), so the world tracks the
  // fingers. Converted to a ground-plane offset via the iso screen basis.
  panByPixels(dxPx, dyPx) {
    const wpp = this.baseVSpan / this.zoom / (window.innerHeight || 1);
    const x = (-dxPx * SCREEN_RIGHT_GROUND.x + dyPx * SCREEN_UP_GROUND.x) * wpp;
    const z = (-dxPx * SCREEN_RIGHT_GROUND.z + dyPx * SCREEN_UP_GROUND.z) * wpp;
    const c = Math.cos(this.orbit), s = Math.sin(this.orbit);
    this.pan.x += x * c - z * s;
    this.pan.z += x * s + z * c;
    this._clampPan();
  }

  // Allowed pan scales with zoom: none at min zoom (board centered), up to the
  // board half-extent when fully zoomed in — so you can never lose the island.
  _clampPan() {
    const f = Math.max(0, Math.min(1, (this.zoom - 1) / (ZOOM_MAX - 1)));
    const lx = this.panLimit.x * f, lz = this.panLimit.z * f;
    this.pan.x = Math.max(-lx, Math.min(lx, this.pan.x));
    this.pan.z = Math.max(-lz, Math.min(lz, this.pan.z));
  }

  resetCamera() {
    this.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, this.defaultZoom || 1));
    this.pan.set(0, 0, 0);
    this.orbit = 0;
    this._applyProjection();
  }

  // A panel covers this part of a room. Keep the framed middle in what is left.
  uncover(right = 0, bottom = 0) {
    this.cover = { right, bottom };
    this._applyProjection();
  }

  setOrbit(angle) {
    this.orbit = Number.isFinite(angle) ? angle : 0;
    this._place();
  }

  orbitByPixels(dxPx) {
    if (!Number.isFinite(dxPx) || dxPx === 0) return;
    this.setOrbit(this.orbit - dxPx * 0.006);
  }

  // Frame a static diorama (hub overview / chamber)
  lookAt(center, span) {
    this._useCamera(this.perspCam || this.orthoCam); // hub/static may use perspective
    this.fitBoard = null;
    this.followObj = null;
    this.followMode = null;
    this.boardCenter.copy(center);
    this.goal.copy(center);
    this.target.copy(center);
    if (span) this.span = span;
    this.resetCamera();
    this.resize();
    this._place();
  }

  follow(obj, span, bound) {
    this._useCamera(this.perspCam || this.orthoCam); // hub follow may use perspective
    this.fitBoard = null;
    this.followObj = obj;
    this.followMode = 'always';
    this.panLimit.set(bound?.x ?? 16, 0, bound?.z ?? 16);
    if (span) this.span = span;
    // snap to the followed object so the scene opens framed on it, rather than
    // gliding in from the previous scene's look-at (matches lookAt/frameBoard).
    this.target.copy(obj.position);
    this.goal.copy(obj.position);
    this.resetCamera();
    this.resize();
    this._place();
  }

  // The title only: a moving picture with its own lens (flight.js). Every other framing ends it.
  fly(flight) {
    this.follow(flight.focus, 13);
    this.flight = flight;
    this.camera = flight.camera;
    this._applyProjection();
    this._place();
  }

  // Centered framing that keeps a whole w×d tile board on screen (re-fitted on
  // resize). When a followObj is given, the camera follows it once the player
  // zooms in past the fit, while min zoom keeps the whole board in view.
  // `snug` (chamber/layout.js) knows how wide the land on the board really is.
  frameBoard(center, w, d, followObj = null, snug = null) {
    this._useCamera(this.orthoCam); // chambers ALWAYS orthographic — math stays readable
    this._shotTween?.cancel?.(); // the arrival shot of the hub may still be running
    this.followObj = followObj;
    this.followMode = followObj ? 'zoomed' : null;
    this.fitBoard = { w, d, ...snug };
    this.boardCenter.copy(center);
    this.panLimit.set(w * TILE * 0.5, 0, d * TILE * 0.5);
    // when the startup zoom already trails the player (mobile), open framed on
    // them; otherwise center the whole board (the default, full-puzzle view).
    const onPlayer = followObj && (this.defaultZoom || 1) > 1.05;
    const c = onPlayer ? followObj.position : center;
    this.goal.copy(c);
    this.target.copy(c);
    this.resetCamera();
    this.resize();
    this._place();
  }

  _place() {
    // Both projections use the same orbit as the movement resolver.
    const off = this.camera.isPerspectiveCamera
      ? orbitIsoOffset(this.orbit, this.perspDist, this._perspOff)
      : (this.orbit ? orbitIsoOffset(this.orbit, CAM_DIST, this._orbitOff) : CAM_OFF);
    let sx = 0, sz = 0;
    if (this.shakeAmp > 0.001) {
      sx = (Math.random() - 0.5) * this.shakeAmp;
      sz = (Math.random() - 0.5) * this.shakeAmp;
    }
    // look-at = smoothed target + user pan offset (+ shake)
    const lx = this.target.x + this.pan.x + sx;
    const ly = this.target.y;
    const lz = this.target.z + this.pan.z + sz;
    if (!this.flight) {
      this.camera.position.set(lx + off.x, ly + off.y, lz + off.z);
      this.camera.lookAt(lx, ly, lz);
    }
    // The shared skydome rides with the camera so it always surrounds the view.
    if (this.sky) this.sky.position.copy(this.camera.position);
    const seen = this.flight?.sight;
    if (seen) this._aimSun(seen.x, 0, seen.z);
    else this._aimSun(lx, ly, lz);
  }

  // The sun follows the action, so that its shadow box stays small and the shadows sharp. Three
  // rules keep them quiet. The box grows in steps and moves by whole points of the shadow map,
  // or every edge would crawl along with the camera. It is only as deep as it must be, because
  // the bias counts in parts of that depth: in a deep box a shadow comes loose from its feet.
  // And at its rim the shadows fade (shadow.js), so none of them jumps in or out.
  _aimSun(x, y, z) {
    const { sun } = this, to = _sunTo.fromArray(this.sunWay || [8, 14, 5]), at = _sunAt.set(x, y, z);
    if (!sun.castShadow) {
      sun.target.position.copy(at);
      sun.position.copy(at).add(to);
      return;
    }
    const { shadow } = sun, flat = Math.hypot(to.x, to.z) / to.y;
    const wish = this.flight ? this.flight.shade : (this.baseVSpan || this.span) * .9;
    const half = 1.12 ** Math.ceil(Math.log(wish) / Math.log(1.12)), point = 2 * half / shadow.mapSize.x;
    to.normalize();
    _sunRight.set(0, 1, 0).cross(to).normalize();
    _sunUp.copy(to).cross(_sunRight);
    for (const way of [_sunRight, _sunUp]) { const d = at.dot(way); at.addScaledVector(way, Math.round(d / point) * point - d); }
    const reach = half * flat + 9; // the ground at the rim of the box, and what stands on it
    sun.target.position.copy(at);
    sun.position.copy(at).addScaledVector(to, reach);
    const c = shadow.camera;
    if (c.right !== half || c.far !== reach * 2) {
      c.left = c.bottom = -half; c.right = c.top = half;
      c.near = 0; c.far = reach * 2;
      c.updateProjectionMatrix();
      shadow.bias = -(.012 + point * .6) / c.far;
    }
  }

  shake(amount = 0.15) {
    if (reducedMotion()) return; // camera shake is the motion most worth skipping
    this.shakeAmp = Math.max(this.shakeAmp, amount);
  }

  // The chamber preset supplies the base. The island clock then layers
  // local lighting over it while the active scene is on screen.
  setDaylight(name = 'noon') {
    const mood = this.mood = DAYLIGHT[name] || DAYLIGHT.noon;
    this.sun.color.setHex(mood.sun);
    this.sun.intensity = GFX_TUNING.sunIntensity * mood.sunMul;
    this.hemi.color.setHex(mood.hemiSky);
    this.hemi.groundColor.setHex(mood.hemiGround);
    this.folk.setScalar(1);
    return mood;
  }

  // Short, eased orthographic "moment": a gentle push-in/pull-back on a
  // non-gameplay beat (hub arrival, build complete…). Animates SPAN only — the camera
  // ANGLE (ISO_DIR) never changes, so screenDirToGridStep and picking stay valid and
  // no input lock is needed. 'minimal' tier and reducedMotion() play nothing (snap
  // only) → Low is identical to today. Never used during active chamber solving.
  cameraShot({ fromSpanMul = 1.25, span = null, duration = 900, ease: e = ease.outCubic, onDone = null } = {}) {
    if (GFX.cameraMoments === 'minimal' || reducedMotion()) { onDone?.(); return; }
    const target = span ?? this.span;
    const start = target * fromSpanMul;
    this._shotTween?.cancel?.();
    this._shotTween = tween({
      ms: duration, ease: e,
      onUpdate: (v, k) => { this.span = start + (target - start) * k; this._applyProjection(); },
      onDone: () => { this.span = target; this._applyProjection(); this._shotTween = null; onDone?.(); },
    });
  }

  // Below a full page (cover.js) the camera still follows, but nothing is drawn.
  update(dtMs, seen = true) {
    // who the camera frames: the hub always trails the player; a chamber shows
    // the whole board until the player zooms in, then trails them too.
    if (this.followObj && (this.followMode === 'always' || this.zoom > 1.05)) {
      this.goal.copy(this.followObj.userData?.rest || this.followObj.position); // a trick (tricks.js) does not swing the view
    } else {
      this.goal.copy(this.boardCenter);
    }
    const k = 1 - Math.pow(0.0015, dtMs / 1000); // smooth exp follow
    this.target.lerp(this.goal, k);
    this.shakeAmp *= Math.pow(0.0005, dtMs / 1000);
    if (!seen) return;
    // GPU field wind: one uniform write per frame for the whole scatter
    // field. Fully static under reduced-motion or low tier (amp 0).
    const windAmp = (this.gust ? .148 : .06) * ambientMotionScale(GFX, reducedMotion());
    setWind((this._windT = (this._windT || 0) + dtMs / 1000), windAmp);
    driftClouds(reducedMotion() ? 0 : this._windT, this.shade ?? 0);
    this._place();
    // High tier renders through the lazy selective-bloom composer (DoF only when the
    // perspective hub camera is active). Everywhere else — and until/if the composer
    // loads — this is the exact direct render path as before.
    // The sun shadow is drawn for every second picture, and once for the pictures with a
    // glow. It lies on the ground, so it stays right while the camera travels.
    const { shadowMap } = this.renderer;
    shadowMap.autoUpdate = false;
    shadowMap.needsUpdate = this._shade = !this._shade;
    const dof = !!(this.composer && GFX.dof && this.camera.isPerspectiveCamera && !this.flight);
    const picture = () => {
      if (this.composer && this.glow !== false && (GFX.bloom || dof)) this.composer.render(this.scene, this.camera, { dof });
      else this.renderer.render(this.scene, this.camera);
    };
    folkLight.copy(this.folk);
    if (this.crowd) this.crowd.draw(this.camera, picture);
    else picture();
    folkLight.setScalar(1);
    shadowMap.autoUpdate = true; // other scenes draw with this renderer too
  }

  // Release GPU resources owned by the world (composer render targets, renderer). The
  // World is a session singleton today, so this is mainly for tests and a clean
  // teardown hook; per-place GL objects are freed by Place.dispose().
  dispose() {
    this._shotTween?.cancel?.();
    this.composer?.dispose();
    this.composer = null;
    this.renderer.dispose?.();
  }

  // Returns the first pickable intersection ({point, object}) or null.
  pick(clientX, clientY) {
    if (!this.pickables.length) return null;
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - r.left) / r.width) * 2 - 1,
      -((clientY - r.top) / r.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, true);
    return hits[0] || null;
  }

  // Where a tap meets the surface of the sea, or null.
  groundPoint(clientX, clientY, y = -.2) {
    const r = this.renderer.domElement.getBoundingClientRect();
    this.raycaster.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1,
      -((clientY - r.top) / r.height) * 2 + 1), this.camera);
    return this.raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), new THREE.Vector3());
  }

  // Client-pixel screen position of a world-space point (canvas-rect aware,
  // matching pick()'s coordinate space).
  screenPos(worldPoint) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const v = _screenV.copy(worldPoint).project(this.camera);
    return {
      x: r.left + (v.x * 0.5 + 0.5) * r.width,
      y: r.top + (-v.y * 0.5 + 0.5) * r.height,
    };
  }

  // The tap "intent magnet": children aim at things, not pixels. Any registered
  // interactable (Place.registerPickable) whose on-screen anchor sits within its
  // fingertip radius of the tap claims it, nearest first — so a tap just beside
  // a stone means the stone, never the floor tile the ray landed on behind it.
  // Returns the interactable's grid cell, or null when no anchor is close.
  magnetPick(clientX, clientY) {
    let best = null, bestD = Infinity;
    for (const o of this.pickables) {
      const pc = o.userData?.pickCell;
      const radius = o.userData?.pickMagnet || 0;
      if (!pc || radius <= 0 || !o.visible || !o.parent) continue;
      o.getWorldPosition(_screenV);
      _screenV.y += o.userData.pickAnchorY || 0;
      const s = this.screenPos(_screenV);
      const d = Math.hypot(s.x - clientX, s.y - clientY);
      if (d <= radius && d < bestD) {
        const cell = typeof pc === 'function' ? pc() : pc;
        if (cell) { bestD = d; best = { x: cell.x, z: cell.z }; }
      }
    }
    return best;
  }

}
