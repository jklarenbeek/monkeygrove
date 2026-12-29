// InputController — owns every raw input device and turns it into semantic
// intents the Game acts on. Keyboard (arrows/WASD hop, Space/Enter act, E hint),
// touch (joystick, tap to walk/act, swipe to step, drag to orbit), two-finger camera
// gestures (pinch zoom, drag pan), plus the mouse wheel. It reaches the Game
// through a small surface: the semantic handlers (inputStep via player,
// inputAction, inputHint, inputTapCell) plus world/place for picking and camera.
// The retained pinch/wheel zoom and the once-per-session gesture hint live here.
import * as hud from './hud.js';
import { t } from './i18n.js';
import { delay } from './anim.js';
import { TILE, IS_TOUCH, MOBILE_DEFAULT_ZOOM } from './config.js';
import { screenDirToGridStep } from './world.js';
import { leaveWithEscape } from './screens/core.js';
import { ripple } from './rustle.js';

export const JOYSTICK_RADIUS = 48;
export const JOYSTICK_DEAD_ZONE = 0.22;

const clamp01 = (n) => Math.max(0, Math.min(1, n));

export function joystickVectorFromPointer(origin, point, radius = JOYSTICK_RADIUS, deadZone = JOYSTICK_DEAD_ZONE) {
  if (!origin || !point || radius <= 0) return null;
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  const dist = Math.hypot(dx, dy);
  const strength = clamp01(dist / radius);
  if (strength < deadZone || dist === 0) return null;
  const clamped = Math.min(dist, radius);
  return {
    x: Number((dx / dist * (clamped / radius)).toFixed(4)),
    y: Number((dy / dist * (clamped / radius)).toFixed(4)),
    strength: Number(strength.toFixed(4)),
  };
}

export function joystickStepFromVector(v, orbit = 0, previous = null) {
  if (!v) return null;
  // Stabilise a nearly straight push on the boundary of two diagonals.
  const x = Math.abs(v.x) < Math.abs(v.y) * .1 ? 0 : v.x;
  const y = Math.abs(v.y) < Math.abs(v.x) * .1 ? 0 : -v.y;
  return screenDirToGridStep(x, y, orbit, previous);
}

export function joystickRepeatMs(strength) {
  const s = clamp01(strength || 0);
  return Math.round(260 - s * 95);
}

// The visible, fixed pad has a small margin around its ring. Hidden
// controls have no rectangle and leave the entire board available to tap.
function joystickOrigin(e) {
  const rect = document.getElementById('joystick')?.getBoundingClientRect();
  if (!rect?.width || !rect.height) return null;
  const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
  return Math.hypot(e.clientX - x, e.clientY - y) <= Math.min(rect.width, rect.height) / 2 ? { x, y } : null;
}

export function shouldOrbitDrag({ startX, dx, dy, pointerType = 'touch', width = window.innerWidth || 1 } = {}) {
  const dist = Math.hypot(dx || 0, dy || 0);
  if (pointerType === 'mouse') return dist > 8;
  return startX > width * 0.62 && dist > 18;
}

export function softVibrate(ms = 10) {
  try { navigator.vibrate?.(ms); } catch { /* unsupported or denied: harmless */ }
}

export class InputController {
  constructor(game) {
    this.game = game;
    this.canvas = game.canvas;
    this.userZoom = null;        // player's retained pinch/wheel zoom (null = comfort default)
    this.gestureHintDone = false; // pinch/pan hint shows at most once per session
    this.joystick = null;
    this.tintedCells = [];       // cells tinted by the tap preview, reset on expiry
    this.previewT = 0;           // remaining ms of the current path preview
  }

  bind() {
    this._bindKeyboard();
    this._bindPointerControls();
    this._bindWheel();
  }

  _bindKeyboard() {
    window.addEventListener('keydown', (e) => this._onKeyDown(e));
  }

  _onKeyDown(e) {
    leaveWithEscape(e);
    const game = this.game;
    if (game.mode === 'title' || document.querySelector('#screens .screen')) return;
    if (e.target?.matches?.('input[type=range]')) return;
    const code = e.code;
    if ((code === 'Space' || code === 'Enter') && e.target?.closest?.('button')) {
      if (e.repeat) e.preventDefault();
      return;
    }
    if (e.repeat && (code === 'Space' || code === 'Enter')) { e.preventDefault(); return; }
    // an open dialogue eats the confirm key first, Zelda-style
    if ((code === 'Space' || code === 'Enter') && hud.advanceBubble()) {
      e.preventDefault();
      return;
    }
    if (game.verb?.onKey?.(code)) { e.preventDefault(); return; }
    const dirs = {
      ArrowUp: [0, 1], KeyW: [0, 1],
      ArrowDown: [0, -1], KeyS: [0, -1],
      ArrowLeft: [-1, 0], KeyA: [-1, 0],
      ArrowRight: [1, 0], KeyD: [1, 0],
    };
    if (dirs[code]) {
      e.preventDefault();
      game.player?.tryStep(...screenDirToGridStep(...dirs[code], game.world.orbit));
    } else if (code === 'Space' || code === 'Enter') {
      e.preventDefault();
      game.inputAction();
    } else if (code === 'KeyE') {
      game.inputHint();
    }
  }

  _bindPointerControls() {
    // One finger drives the game (tap to walk/act, short swipe to step); two
    // fingers drive the camera (pinch to zoom, drag to pan). A two-finger
    // gesture suppresses the one-finger tap that would otherwise fire on lift.
    const state = {
      pointers: new Map(), // active pointers: id -> {x, y}
      downPos: null,
      dragging: false,
      gestured: false,
      orbitDrag: null,    // { pointerId, x, y } while one-finger orbiting
      pinch: null,        // { dist, zoom, cx, cy } during 2 fingers
    };
    this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e, state));
    this.canvas.addEventListener('pointermove', (e) => this._onPointerMove(e, state));
    const endPointer = (e) => this._onPointerEnd(e, state);
    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', endPointer);
    this.canvas.addEventListener('lostpointercapture', endPointer);
    // A tap can open a screen at once. The browser sends its click a moment later, and
    // that would press the button that has just appeared under the finger.
    this.canvas.addEventListener('touchend', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    this.cancelPointers = () => {
      this._endJoystick();
      state.pointers.clear();
      state.pinch = state.orbitDrag = state.downPos = null;
    };
    window.addEventListener('blur', this.cancelPointers);
    window.addEventListener('resize', this.cancelPointers);
    document.addEventListener('visibilitychange', this.cancelPointers);
  }

  _pointerCentroid(state) {
    let x = 0, y = 0;
    for (const p of state.pointers.values()) { x += p.x; y += p.y; }
    const n = state.pointers.size || 1;
    return { x: x / n, y: y / n };
  }

  _pointerSpread(state) {
    const pts = [...state.pointers.values()];
    return pts.length < 2 ? 0 : Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  _startJoystick(e, origin) {
    this.game.player.stop();
    this.clearPathPreview();
    this.joystick = { pointerId: e.pointerId, origin, vector: null, step: null };
    hud.setJoystickActive(true);
    try { this.canvas.setPointerCapture?.(e.pointerId); } catch { /* pointer already ended */ }
    // Picking up the yellow handle is neutral. Pressing the ring itself
    // deliberately chooses a direction, even before a drag.
    const handle = document.getElementById('joystick-knob');
    if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) < handle.offsetWidth / 2) {
      this.joystick.grab = { x: e.clientX, y: e.clientY };
      e.preventDefault();
    } else this._moveJoystick(e);
  }

  _moveJoystick(e) {
    const j = this.joystick;
    e.preventDefault();
    const point = { x: e.clientX, y: e.clientY };
    if (j.grab && !joystickVectorFromPointer(j.grab, point)) return;
    j.grab = null;
    j.vector = joystickVectorFromPointer(j.origin, point);
    hud.setJoystickVector(j.vector?.x || 0, j.vector?.y || 0);
    this._steer();
  }

  _steer() {
    const j = this.joystick;
    j.orbit = this.game.world.orbit;
    const step = joystickStepFromVector(j.vector, j.orbit, j.step);
    if (step) {
      if (j.step !== step) softVibrate(12);
      this.game.player?.setMoveIntent(step[0], step[1], j.vector.strength);
    } else this.game.player?.clearMoveIntent();
    j.step = step;
  }

  _endJoystick() {
    if (!this.joystick) return;
    this.joystick = null;
    this.game.player?.clearMoveIntent();
    hud.setJoystickActive(false);
    hud.setJoystickVector(0, 0);
  }

  _onPointerDown(e, state) {
    const game = this.game;
    if (game.mode === 'title' || game.transitioning || document.querySelector('#screens .screen')) return;
    const origin = joystickOrigin(e);
    if (origin && !state.pointers.size && game.player && !game.player.locked) {
      if (!this.joystick) this._startJoystick(e, origin);
      return;
    }
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (state.pointers.size === 1) {
      state.downPos = { x: e.clientX, y: e.clientY };
      state.dragging = false;
      // A second finger can orbit, but should never walk on release,
      // even when the child lifted the joystick thumb first.
      state.gestured = !!this.joystick;
      state.orbitDrag = null;
      if (state.gestured) return;
      const cell = this.pickCell(e.clientX, e.clientY);
      if (cell) this.previewTapCell(cell);
    } else if (state.pointers.size === 2) {
      const c = this._pointerCentroid(state);
      state.pinch = { dist: this._pointerSpread(state) || 1, zoom: game.world.zoom, cx: c.x, cy: c.y };
      state.gestured = true;
      state.orbitDrag = null;
    }
  }

  _onPointerMove(e, state) {
    if (this.joystick?.pointerId === e.pointerId) {
      this._moveJoystick(e);
      return;
    }
    if (!state.pointers.has(e.pointerId)) return this._point(e);
    state.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.game.mode === 'title') return;
    if (state.pointers.size >= 2 && state.pinch) {
      this._movePinchCamera(state);
    } else if (state.pointers.size === 1 && state.downPos) {
      this._moveSinglePointerCamera(e, state);
    }
  }

  // The arrow of a mouse becomes a hand above whatever does something. Ten looks a second are enough.
  _point({ pointerType, clientX, clientY }) {
    if (pointerType !== 'mouse') return;
    this.over = [clientX, clientY];
    this.pointing ||= setTimeout(() => {
      this.pointing = 0;
      const { mode, place, world } = this.game;
      const thing = mode !== 'title' && place && (this._pickCellAt(...this.over)?.target || world.magnetPick?.(...this.over));
      this.canvas.style.cursor = thing ? 'pointer' : '';
    }, 90);
  }

  _movePinchCamera(state) {
    const d = this._pointerSpread(state);
    if (d > 0) this.game.world.setZoom(state.pinch.zoom * (d / state.pinch.dist));
    const c = this._pointerCentroid(state);
    this.game.world.panByPixels(c.x - state.pinch.cx, c.y - state.pinch.cy);
    state.pinch.cx = c.x; state.pinch.cy = c.y;
    this.userZoom = this.game.world.zoom; // remember the level they settled on
  }

  _moveSinglePointerCamera(e, state) {
    const dx = e.clientX - state.downPos.x, dy = e.clientY - state.downPos.y;
    if (shouldOrbitDrag({ startX: state.downPos.x, dx, dy, pointerType: e.pointerType, width: window.innerWidth || 1 })) {
      state.dragging = true;
      state.gestured = true;
      if (!state.orbitDrag) state.orbitDrag = { pointerId: e.pointerId, x: state.downPos.x, y: state.downPos.y };
      this.game.world.orbitByPixels(e.clientX - state.orbitDrag.x);
      state.orbitDrag.x = e.clientX;
      state.orbitDrag.y = e.clientY;
    } else if (Math.hypot(dx, dy) > 14) state.dragging = true;
  }

  _onPointerEnd(e, state) {
    if (this.joystick?.pointerId === e.pointerId) {
      this._endJoystick();
      e.preventDefault();
      return;
    }
    const start = state.downPos;
    if (!state.pointers.delete(e.pointerId)) return;
    if (state.pointers.size < 2) state.pinch = null;
    if (state.pointers.size > 0) return;   // wait until every finger is up
    state.downPos = null;
    state.orbitDrag = null;
    const wasDrag = state.dragging, wasGesture = state.gestured;
    state.dragging = false; state.gestured = false;
    if (e.type !== 'pointerup' || this.game.mode === 'title' || wasGesture || this.joystick) return;
    if (!wasDrag) {
      if (this.game.scene?.onGuest?.(e.clientX, e.clientY)) return this.clearPathPreview();
      const cell = this.pickCell(e.clientX, e.clientY);
      if (!cell?.thing && this.game.scene?.onBody?.(e.clientX, e.clientY)) return this.clearPathPreview();
      if (!cell) { this._touchSea(e.clientX, e.clientY); return; }
      this.previewTapCell(cell);
      this.game.inputTapCell(cell);
    } else {
      this._finishSwipe(e, start);
    }
  }

  _finishSwipe(e, start) {
    const dx = e.clientX - (start?.x ?? e.clientX), dy = e.clientY - (start?.y ?? e.clientY);
    if (Math.hypot(dx, dy) <= 30) return;
    // Swipe = one step, screen-relative, using the same iso resolver as the
    // joystick so touch movement feels like one language.
    const d = screenDirToGridStep(dx, -dy, this.game.world.orbit);
    if (d) this.game.player?.tryStep(d[0], d[1]);
  }

  _bindWheel() {
    this.canvas.addEventListener('wheel', (e) => {
      if (this.game.mode === 'title') return;
      e.preventDefault();
      this.game.world.zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1);
      this.userZoom = this.game.world.zoom; // remember the level they settled on
    }, { passive: false });
  }

  update(dtMs) {
    const j = this.joystick;
    if (j) {
      if (this.game.player?.locked || this.game.transitioning || document.querySelector('#screens .screen')) this._endJoystick();
      else if (j.orbit !== this.game.world.orbit) this._steer();
    }
    this.game.player?.updateMoveIntent?.(dtMs);
  }

  // Per-frame touch-feedback pass: expire the path preview, refresh the
  // contextual prompt. Called by the Game after the movers have updated, so
  // the prompt reflects where the player actually stands this frame.
  updateUX(dtMs) {
    if (this.previewT > 0) {
      this.previewT -= dtMs;
      if (this.previewT <= 0) this.clearPathPreview();
    }
    // On the island ten times a second, and at once on a new tile. That spares a slow phone.
    const { mode, player } = this.game, here = mode === 'hub' && player ? player.x * 1000 + player.z : null;
    this.promptT = (this.promptT || 0) - dtMs;
    if (here !== null && here === this.promptAt && this.promptT > 0) return;
    this.promptAt = here;
    this.promptT = 100;
    this.refreshControlPrompt();
  }

  // A pressed-down (not yet released) tap: glow the reachable cells and the
  // path the hop would take, so the child sees what the tap will do.
  previewTapCell(cell) {
    const game = this.game;
    if (!cell || !game.player || !game.place) return;
    this.showPathPreview(cell, 1800);
  }

  clearPathPreview() {
    for (const c of this.tintedCells) this.game.place?.resetCellTint?.(c.x, c.z);
    this.tintedCells = [];
    this.previewT = 0;
  }

  showPathPreview(cell, ttlMs = 1200) {
    const game = this.game;
    if (!game.player || !game.place) return;
    this.clearPathPreview();
    const seen = new Set();
    const tint = (c, hex) => {
      const key = `${c.x},${c.z}`;
      if (!seen.has(key)) {
        seen.add(key);
        this.tintedCells.push({ x: c.x, z: c.z });
      }
      game.place.tintCell?.(c.x, c.z, hex);
    };
    for (const c of game.player.reachableCells?.(3) || []) tint(c, 0xfff3b8);
    const path = game.player.previewPathTo?.(cell.x, cell.z);
    if (path) for (const c of path) tint(c, 0x54cce7);
    this.previewT = ttlMs;
  }

  // The contextual action button + proximity prompt. The active scene may
  // offer its own (the hub's 💬 beside a friend); scenes with no opinion get
  // the default rules (the verb's act prompt in a chamber).
  refreshControlPrompt() {
    const game = this.game;
    if (!game.player || !game.place || game.mode === 'title') return;
    if (document.querySelector('#screens .screen')) return;
    const w = game.world;
    const reset = document.getElementById('btn-camera-reset');
    if (reset && w) reset.classList.toggle('hidden',
      !w.orbit && !w.pan?.lengthSq() && Math.abs(w.zoom - w.defaultZoom) < .001);
    const offered = game.scene?.controlPrompt?.();
    if (offered !== undefined) {
      if (offered) {
        hud.setAction(offered.icon, { label: offered.label, ready: true, visibleWhenIdle: true });
        hud.setProximityPrompt(offered.label);
      } else {
        hud.setAction(null);
        hud.setProximityPrompt(null);
      }
      return;
    }
    if (game.mode === 'chamber') {
      hud.setProximityPrompt(null);
      if (!hud.hasActionContext()) hud.setAction(null);
      return;
    }
    if (hud.hasActionContext?.()) {
      hud.setProximityPrompt(t('hud.action'));
    } else {
      hud.setAction(null);
      hud.setProximityPrompt(null);
    }
  }

  // One-time nudge so touch players discover the camera gestures.
  maybeGestureHint() {
    if (!IS_TOUCH || this.gestureHintDone) return;
    this.gestureHintDone = true;   // once per session, even if storage is unavailable
    try {
      if (localStorage.getItem('monkeygrove.gestureHint')) return; // shown on a past visit
      localStorage.setItem('monkeygrove.gestureHint', '1');
    } catch { /* private mode: the session flag above still holds it to one toast */ }
    delay(900, () => hud.toast(t('hint.controls')));
  }

  // Startup zoom for the next scene. Portrait phones open closer in (the full
  // fit sits too far back); desktop, landscape, and the number line keep 1 so
  // the whole board / both ends stay visible. Pinch overrides at any time.
  mobileZoom(kind) {
    const portrait = (window.innerHeight || 1) / (window.innerWidth || 1) > 1.35;
    if (!IS_TOUCH || !portrait) return 1;
    if (kind === 'hub') return MOBILE_DEFAULT_ZOOM.hub;
    if (kind === 'numberline') return 1;
    return MOBILE_DEFAULT_ZOOM.chamber;
  }

  // Default zoom for the next gameplay scene: once the player has pinched/wheeled
  // to a level they like, keep it across hub and chambers (including the number
  // line — overriding a retained zoom each time read as a bug). Until they set
  // one, fall back to the per-device comfort default, which is fit (1) for the
  // number line so both ends show for magnitude estimation. The title is not
  // routed through here — it stays pinned to its full-island framing.
  //
  // One guardrail on portrait phones: a remembered pinch-OUT never carries a
  // scene below its comfort default. Retaining "zoomed all the way out" made
  // every later chamber open as a tiny speck in a sea of blue — the child had
  // to pinch back in each time. Zooming out within a scene still works; it just
  // doesn't become the permanent opening shot. (Scenes whose comfort default is
  // fit — the number line, desktop, landscape — keep the retained zoom as-is.)
  sceneZoom(kind) {
    const comfort = this.mobileZoom(kind);
    if (this.userZoom == null) return comfort;
    return comfort > 1 ? Math.max(this.userZoom, comfort) : this.userZoom;
  }

  // Resolve a tap to the grid cell the child MEANT, in three passes:
  //  1. the ray hit an interactable's own 3D body (altar, stone, friend,
  //     building — anything a Place registered) → that thing's cell, always;
  //  2. otherwise the intent magnet: a registered interactable whose on-screen
  //     anchor is within a fingertip of the tap claims it — so tapping just
  //     beside the altar never reads as "walk to the tile behind it";
  //  3. otherwise the floor tile the ray hit, then the old fat-finger ring.
  pickCell(cx, cy) {
    const direct = this._pickCellAt(cx, cy);
    if (direct?.target) return { ...direct, thing: true };
    const magnet = this.game.world.magnetPick?.(cx, cy);
    if (magnet) return { ...magnet, thing: true };
    if (direct) return direct;
    // Fat-finger fallback: sample a small ring around the touch point before
    // giving up. This keeps picking forgiving without changing the world.
    for (const r of [14, 24, 34]) {
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        const cell = this._pickCellAt(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        if (cell) return cell;
      }
    }
    return null;
  }

  // Nothing to walk to under this finger. Let the water answer.
  _touchSea(cx, cy) {
    const { place, world } = this.game;
    const at = place?.charm && world.groundPoint(cx, cy);
    if (!at) return;
    if (place.charm.touch) place.charm.touch(at.x, at.z);
    else ripple(place, at.x, at.z);
  }

  _pickCellAt(cx, cy) {
    const place = this.game.place;
    if (!place) return null;
    const hit = this.game.world.pick(cx, cy);
    if (!hit) return null;
    return pickCellFromHit(hit, place);
  }
}

// Map a raycast hit to a grid cell. Registered interactables carry the cell
// they stand on (userData.pickCell, set by Place.registerPickable) — the ray
// strikes a child mesh of the registered group, so walk up the parent chain.
// `target: true` marks "the tap landed on the thing itself" so pickCell can
// trust it over any forgiveness heuristics. Exported pure for tests.
export function pickCellFromHit(hit, place) {
  for (let o = hit.object; o; o = o.parent) {
    const pc = o.userData?.pickCell;
    if (pc) {
      const cell = typeof pc === 'function' ? pc() : pc;
      if (cell) return { x: cell.x, z: cell.z, target: true };
    }
  }
  const gridList = hit.object?.userData?.gridList;
  if (gridList && hit.instanceId !== undefined) {
    const it = gridList[hit.instanceId];
    if (it) return { x: it.x, z: it.z };
  }
  if (hit.object === place?.floor && hit.instanceId !== undefined) {
    const it = place.floorList[hit.instanceId];
    if (it) return { x: it.x, z: it.z };
  }
  // fall back: derive from point
  const p = hit.point;
  const x = Math.floor(p.x / TILE + place.size.w / 2);
  const z = Math.floor(p.z / TILE + place.size.d / 2);
  if (place.cellAt(x, z)) return { x, z };
  return null;
}
