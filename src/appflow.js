// App flow — the DOM screen flows that sit in front of (or on top of) the 3D
// game: title/attract, player picker, parent dashboard, and settings. Extracted
// from main.js; each flow takes the Game and drives screens.js, reaching back
// into the shell only through its public surface (startHub, playCutscene,
// startCheckupFromHub, startDuelSetup, afterLanguageChange, refreshHudCounts).
import { drawUpdate, refreshOnTitle } from './update/notice.js';
import { forgetSteps } from './steps.js';
import { settings, profiles, activeProfile, selectProfile, deleteProfile, persist, persistNow, todayString } from './state.js';
import { prepareLocale, setPageLanguage } from './i18n.js';
import { masteryReport } from './math/results.js';
import { applyParentPatch } from './curriculum/placement.js';
import { setMemoryEnabled } from './memory/engine.js';
import * as screens from './screens.js';
import * as hud from './hud.js';
import { audio } from './audio.js';
import { loadActivity } from './scenes/load.js';

// The panels of the island are not part of the first download. Until a player taps
// Play, Settings loads them. A late answer must not cover a newer screen.
async function loadPanels(game) {
  const token = game.flowToken, front = () => document.getElementById('screens').firstElementChild, screen = front();
  const panels = await loadActivity(import('./screens/panels.js'),
    () => token === game.flowToken && front() === screen);
  if (panels) game.panels = panels;
  return panels;
}

// Whoever plays on this device stands on the start button, for children who cannot read their
// name yet. They come once the island behind it is there, so they never keep the title waiting.
async function gather(game) {
  const start = document.getElementById('attract-start'), here = () => !!start?.isConnected;
  const people = profiles().slice(0, 5);
  while (here() && (!game.place || game.place.rising)) await new Promise(done => setTimeout(done, 250));
  if (!here() || !people.length) return;
  const { dressUp, explorer } = await import('./screens/figures.js');
  await dressUp(game, people, here);
  if (here()) start.insertAdjacentHTML('beforebegin', `<div class="start-self" aria-hidden="true">${people.map(explorer).join('')}</div>`);
}

export function showTitle(game, books = false) {
  if (refreshOnTitle()) return;
  game.mode = 'title';
  game.setScene(null);
  game.flowToken++;
  hud.showHud(false);
  game.clearPlace();
  game.player = null;
  game.pet = null;
  audio.music(null);
  if (books) {
    // Keep the title tour and its floating equations out of the reader.
    screens.closeScreen();
    const token = game.flowToken;
    return import('./language/library.js').then(({ library }) => {
      if (token === game.flowToken) library(game, () => showTitle(game));
    }, () => showTitle(game));
  }
  // the island itself is the title screen: a fully bloomed grove, alive
  // behind the logo — the game advertising the game
  game.hub.openTitle();
  screens.showAttract({
    onLibrary: () => showTitle(game, true),
    onStart: () => {
      const ps = profiles();
      if (ps.length > 1) showPlayerSelect(game);
      else playAs(game, (ps[0] || screens.newExplorer()).id);
    },
    onSwitch: () => showPlayerSelect(game),
    onSettings: async (leave) => {
      const panels = game.panels || await loadPanels(game);
      if (panels && leave()) panels.showSettings({
        onClose: () => showTitle(game), onSwitchPlayer: () => showPlayerSelect(game),
        onLangChange: () => game.place?.refreshLanguage?.(),
      });
    },
    onParents: () => showParentSelect(game),
    onDuel: () => game.startDuelSetup(),
    onLangChange: () => { game.place?.refreshLanguage?.(); setTimeout(() => { drawUpdate(); gather(game); }); },
  });
  drawUpdate();
  gather(game);
}

export async function showParentSelect(game, onBack = () => showTitle(game)) {
  if (profiles().length === 1) return showParents(game, profiles()[0].id, onBack);
  const token = game.flowToken;
  const parents = await import('./screens/parents.js');
  if (game.flowToken !== token) return;
  parents.showParentProfileSelect({
    profiles: profiles(),
    onChoose: (profileId) => showParents(game, profileId, () => showParentSelect(game, onBack)),
    onBack,
  });
}

// Parent dashboard: mastery + curriculum coverage, and the controls that edit
// birthday / pack / stage / strictness. Each changes the live profile, and the
// screen draws it again.
export async function showParents(game, profileId = null, onClose = () => showTitle(game), details = false) {
  const token = game.flowToken;
  const parents = await import('./screens/parents.js');
  if (game.flowToken !== token) return;
  const p = profileId
    ? profiles().find((profile) => profile.id === profileId) || null
    : activeProfile();
  const { aggregateBusinessReport, stageReport } = parents;
  parents.showParents({
    onReopen: (opened) => showParents(game, profileId, onClose, opened),
    details,
    report: p ? masteryReport(p.math, { now: Date.now() }) : null,
    profile: p,
    businessReport: p?.business ? aggregateBusinessReport(p) : null,
    stageReport: p?.stage ? stageReport(p.stage) : null,
    onRemove: p ? () => {
      deleteProfile(p.id);
      forgetSteps(); // of the device, so they go with any explorer that goes
      if (profiles().length > 1) onClose();
      else showTitle(game);
    } : null,
    onClearGuide: p?.post?.mimi ? () => {
      if (!profiles().includes(p)) return false;
      const previous = p.post.mimi;
      delete p.post.mimi;
      if (!persistNow()) {
        p.post.mimi = previous;
        return false;
      }
      return true;
    } : null,
    onCurriculumChange: (patch) => {
      if (!p) return;
      p.curriculum = applyParentPatch(p.curriculum, patch, { on: todayString() });
      persistNow();
    },
    // Queues Mimi's offer for the child's next hub visit (docs/05 §3.1.4).
    onRequestCheckup: p ? () => {
      p.flags = p.flags || {};
      p.flags.checkupRequested = true;
      persistNow();
    } : null,
    // Parent enable/disable of the Memory Grove (docs/06 §4.2) — can turn it on
    // before Mimi's groep-6 offer, or off entirely.
    onMemoryToggle: p ? (on) => {
      setMemoryEnabled(p, on);
      persistNow();
    } : null,
    onClose,
  });
}

export async function playAs(game, pid, seed) {
  const chosen = profiles().find(p => p.id === pid);
  if (!chosen) return;
  const before = game.flowToken;
  await prepareLocale(settings().nextLanguage || chosen.lang);
  if (game.flowToken !== before || !profiles().includes(chosen)) return;
  game.profile = selectProfile(pid);
  if (!game.profile) return;
  // The chosen explorer can use a different language from the title screen.
  setPageLanguage(game.profile.lang);
  hud.refreshLabels();
  const p = game.profile, token = ++game.flowToken;
  game.lastHubEntry = null;
  const current = () => game.profile === p && game.flowToken === token;
  const loaded = await loadActivity(Promise.all([import('./atlas/map.js'), import('./screens/panels.js')]), current);
  if (!current()) return;
  // The start button has already been consumed. Restore it on load failure.
  if (!loaded) return showTitle(game);
  [game.atlas, game.panels] = loaded;
  // A challenge can start from a cold title before either module is present.
  if (seed) {
    game.gardenAfterHub = { profile: p, seed };
    return game.startHub();
  }
  if (p.flags.needsWelcome) return game.atlas.welcome(game, () => arrive(game));
  arrive(game);
}

// A new explorer first sees how the story begins. The mark stays until the scene has
// ended or was skipped, so a closed tab opens on it again. Explorers from before this
// never get it by surprise: it waits for them on the map.
function arrive(game) {
  const { flags } = game.profile;
  if (flags.introDue) {
    const done = () => {
      delete flags.introDue;
      flags.introSeen = true;
      persistNow();
      game.mode = 'title'; // still the first arrival: no other pop-ups yet
      arrive(game);
    };
    game.playCutscene('intro', done, () => game.panels.showStory(done));
    return;
  }
  if (game.profile.flags.atFerry) {
    game.switchTo('ferry').catch(() => game.startHub());
  } else game.startHub();
}

export async function showPlayerSelect(game) {
  const token = game.flowToken, panels = game.panels || await loadPanels(game);
  // The start button has already been used. Give it back when this page cannot load.
  if (!panels) return token === game.flowToken ? showTitle(game) : undefined;
  panels.showTitle({
    paint: (who, wanted) => panels.dressUp(game, who, wanted),
    onLangChange: () => game.place?.refreshLanguage?.(),
    onPlay: (pid) => playAs(game, pid),
    onParents: () => showParentSelect(game, () => showPlayerSelect(game)),
    onDuel: () => game.startDuelSetup(),
  });
}

export async function openSettings(game, devOpen = false) {
  game.player?.stop();
  hud.hideBubble();
  hud.hideModelPanel();
  // A duel from the title screen can get here before the island has loaded.
  const panels = game.panels || await loadPanels(game);
  if (!panels) return;
  let devTools = null;
  if (import.meta.env.DEV) {
    const mod = await import('./devtools.js');
    const summary = mod.describeDevState(game.profile, game.profile ? masteryReport(game.profile.math, { now: Date.now() }) : null);
    devTools = {
      open: devOpen,
      ...mod.renderDevTools({ summary, presets: mod.DEV_PRESETS, open: devOpen }),
      bind: (root) => mod.bindDevTools(root, devTools),
      onToggle: (open) => openSettings(game, open),
      onGfxDev: () => game.toggleGfxDev(),
      onApply: (id) => {
        const preset = mod.applyDevPreset(game.profile, id);
        if (!preset) return;
        persistNow();
        afterDevPresetApplied(game, preset);
        openSettings(game, true);
      },
      onManual: (values) => {
        const result = mod.applyManualDevState(game.profile, values);
        if (!result) return;
        persistNow();
        afterDevPresetApplied(game, result);
        openSettings(game, true);
      },
    };
  }
  panels.showSettings({
    onClose: () => screens.closeScreen(),
    onSwitchPlayer: () => showTitle(game),
    onEdit: game.mode !== 'hub' ? null : () => panels.editExplorer(game.profile, () => {
      screens.closeScreen();
      game.avatar.refreshAvatar();
    }),
    onStory: game.mode === 'hub' ? () => {
      screens.closeScreen();
      const done = () => {
        game.profile.flags.introSeen = true;
        persist();
        game.startHub();
      };
      game.playCutscene('intro', done, () => panels.showStory(done));
    } : null,
    onCheck: game.mode === 'hub' ? () => game.startCheckupFromHub() : null,
    onLangChange: () => game.afterLanguageChange(),
    devTools,
  });
}

function afterDevPresetApplied(game, preset) {
  hud.toast(preset.label);
  if (game.mode === 'hub') {
    game.hub.buildHub();
    hud.showHud(true);
    game.refreshHudCounts();
    return;
  }
  if (game.mode !== 'title') game.startHub();
}
