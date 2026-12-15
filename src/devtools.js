import { dev } from './dev-labels.js';
import { explorerName } from './i18n.js';
import { createMathState, SKILLS } from './mathengine.js';
import { BUILDS, freshIsland } from './island.js';
import { getPack } from './curriculum/index.js';
import { createCurriculumState } from './curriculum/placement.js';
import { ensureBusinessState } from './business/engine.js';
import { SHOPS } from './business/data.js';
import { CREATURES, CHARS, HATS, PROPS, AMBIENT } from './models.js';
import { voxelSvg } from './voxelsvg.js';
import { ensureMemory, adoptAnchor } from './memory/engine.js';
import { ANCHORS } from './memory/data.js';

function preset(id, label, detail) {
  return { id, get label() { return dev(...label); }, get detail() { return dev(...detail); } };
}

export const DEV_PRESETS = [
  preset('warmup_done', ['Opwarming klaar', 'Warmup done', 'Aufwärmen fertig', 'Разминка пройдена'],
    ['Intro bekeken en niveau bepaald.', 'Intro seen, placement complete.', 'Einführung und Einstufung abgeschlossen.', 'Вступление просмотрено, уровень выбран.']),
  preset('bakery_unlocked', ['Bakkerij vrij', 'Bakery unlocked', 'Bäckerei freigeschaltet', 'Пекарня доступна'],
    ['Genoeg bananen en kennis om te bouwen.', 'Enough bananas and mastery to build.', 'Genug Bananen und Können zum Bauen.', 'Хватит бананов и знаний для постройки.']),
  preset('bakery_built', ['Bakkerij gebouwd', 'Bakery built', 'Bäckerei gebaut', 'Пекарня построена'],
    ['De winkel is speelbaar.', 'Business scene is playable.', 'Der Laden ist spielbereit.', 'В магазине уже можно играть.']),
  preset('grade8_business', ['Winkel in groep 8', 'Grade 8 business', 'Laden in Gruppe 8', 'Магазин в группе 8'],
    ['Bakkerij met moeilijkere opgaven.', 'Bakery with advanced tasks.', 'Bäckerei mit schwierigeren Aufgaben.', 'Пекарня со сложными заданиями.']),
  preset('festival_complete', ['Feest voltooid', 'Festival complete', 'Fest abgeschlossen', 'Праздник завершён'],
    ['Alles gebouwd en geleerd.', 'All buildings and skills complete.', 'Alles gebaut und gelernt.', 'Всё построено и изучено.']),
  preset('memory_grove', ['Geheugenbos klaar', 'Memory Grove ready', 'Merkhain bereit', 'Роща памяти готова'],
    ['Vanaf groep 6, met edelstenen, ankers en wandelingen.', 'Group 6 or higher, with gems, anchors and walks.', 'Ab Gruppe 6 mit Edelsteinen, Ankern und Wegen.', 'С группы 6, с самоцветами, опорами и прогулками.']),
];

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

const STYLE = `<style>
.mg-devtools-panel{border-color:#f4b942}
.mg-devtools-summary,.mg-devtools-worlds{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}
.mg-devtools-summary span,.mg-devtools-worlds span{background:#fff;border:2px solid var(--cream-2);border-radius:999px;color:var(--ink-soft);font-size:13px;font-weight:900;padding:5px 10px}
.mg-devtools-manual{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin:10px 0 14px}
.mg-devtools-manual label{display:flex;flex-direction:column;gap:4px;color:var(--ink-soft);font-size:12px;font-weight:900}
.mg-devtools-manual input,.mg-devtools-manual select{border:2px solid var(--cream-2);border-radius:10px;font-family:var(--font);font-size:14px;font-weight:900;padding:7px 8px;pointer-events:auto}
.mg-devtools-presets{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px}
.mg-devtools-preset{display:flex;flex-direction:column;gap:3px;align-items:flex-start;text-align:left;width:100%}
.mg-devtools-preset small{color:var(--ink-soft);font-family:var(--font);font-size:12px;font-weight:800;line-height:1.25}
.mg-dev-note{color:var(--ink-soft);font-size:12px;font-weight:800;margin-bottom:8px}
.mg-dev-gallery h4{margin:14px 0 6px;color:var(--ink);font-size:14px;font-weight:950}
.mg-dev-gallery details{margin-top:8px;border-top:1px dashed var(--cream-2);padding-top:6px}
.mg-dev-gallery summary{cursor:pointer;font-weight:900;color:var(--ink-soft);font-size:13px;padding:3px 0}
.mg-dev-creatures{display:grid;grid-template-columns:repeat(auto-fill,minmax(154px,1fr));gap:10px}
.mg-dev-creature{border:2px solid var(--cream-2);border-radius:12px;padding:6px;background:#fff}
.mg-dev-creature-h{font-weight:950;font-size:12px;color:var(--ink);text-align:center;margin-bottom:3px}
.mg-dev-pair{display:grid;grid-template-columns:1fr 1fr;gap:4px}
.mg-dev-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:8px;margin-top:6px}
.mg-dev-model{margin:0;display:flex;flex-direction:column;align-items:center;gap:2px}
.mg-dev-stage{width:100%;height:74px;display:grid;place-items:center;background:linear-gradient(#eef6ff,#fbf4e6);border-radius:8px;overflow:hidden}
.mg-dev-voxel{width:88%;height:88%;max-height:66px}
.mg-dev-model figcaption{font-size:11px;font-weight:900;color:var(--ink-soft);text-align:center;line-height:1.15}
.mg-dev-model figcaption small{display:block;font-size:9px;color:var(--ink-soft);opacity:.7;font-weight:700}
</style>`;

function pctValue(summary, world) {
  const raw = summary?.worldValues?.[world] ?? summary?.worlds?.[world] ?? 0;
  if (typeof raw === 'number') return Math.round(raw);
  const n = Number(String(raw).replace('%', ''));
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function manualControlsHtml(summary) {
  if (!summary) return '';
  const pack = getPack(summary.packId || 'NL_PO');
  const stage = summary.stage || pack.stages[0]?.id || 'grade_1';
  const buildCount = Number(summary.buildCount || 0);
  return `
    <form id="settings-manual-devtools" class="mg-devtools-manual">
      <label>${dev('Bananen', 'Bananas', 'Bananen', 'Бананы')}
        <input id="dev-bananas" type="number" min="0" step="1" value="${esc(summary.bananas || 0)}">
      </label>
      <label>${dev('Niveau', 'Stage', 'Stufe', 'Уровень')}
        <select id="dev-stage">
          ${pack.stages.map((s) => `<option value="${esc(s.id)}" ${s.id === stage ? 'selected' : ''}>${esc(s.id)}</option>`).join('')}
        </select>
      </label>
      <label>${dev('Gebouwen', 'Builds', 'Gebäude', 'Здания')}
        <select id="dev-build-count">
          ${Array.from({ length: BUILDS.length + 1 }, (_, n) => {
            const label = n === 0 ? `0/${BUILDS.length} —` : `${n}/${BUILDS.length} ${BUILDS[n - 1].id}`;
            return `<option value="${n}" ${n === buildCount ? 'selected' : ''}>${esc(label)}</option>`;
          }).join('')}
        </select>
      </label>
      ${Object.keys(WORLD_SKILLS).map((world) => `
        <label>${esc(world)}
          <input id="dev-${esc(world)}" type="number" min="0" max="100" step="1" value="${esc(pctValue(summary, world))}">
        </label>
      `).join('')}
      <button class="btn green" id="dev-apply-manual" type="submit">${dev('Instellingen toepassen', 'Apply manual state', 'Einstellungen anwenden', 'Применить настройки')}</button>
    </form>`;
}

// ---------------------------------------------------------------------------
// Model viewer: render any voxel model as a static isometric SVG, so every mesh
// can be eyeballed straight from the dev-tools panel. The renderer now lives in
// the shared, dependency-free ../voxelsvg.js so the line-draw ceremony reuses it.
function modelCard(model, label, sub) {
  const art = voxelSvg(model) || '<span style="font-size:11px;color:#b00">—</span>';
  return `<figure class="mg-dev-model">
    <div class="mg-dev-stage">${art}</div>
    <figcaption>${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</figcaption>
  </figure>`;
}

function dims(model) {
  let w = 0;
  for (const layer of model.layers) for (const row of layer) w = Math.max(w, row.replace(/[. ]+$/, '').length);
  return `${w}w×${model.layers.length}L`;
}

function modelGalleryHtml() {
  const creatures = CREATURES.map((c) => `
    <div class="mg-dev-creature">
      <div class="mg-dev-creature-h">${esc(c.id)}${c.isDefault ? ' ★' : ''}${c.companion ? ' 💛' : ''}</div>
      <div class="mg-dev-pair">
        ${modelCard(c.small, dev('klein', 'small', 'klein', 'малый'), dims(c.small))}
        ${modelCard(c.full, dev('groot', 'full', 'groß', 'большой'), dims(c.full))}
      </div>
    </div>`).join('');
  const grid = (cards) => `<div class="mg-dev-grid">${cards}</div>`;
  const npcs = ['crab', 'crabKing'].filter((id) => CHARS[id])
    .map((id) => modelCard(CHARS[id], id, dims(CHARS[id]))).join('');
  const hats = HATS.map((h) => modelCard(h.model, h.id, dims(h.model))).join('');
  const props = Object.entries(PROPS).map(([k, m]) => modelCard(m, k, dims(m))).join('');
  const ambient = Object.entries(AMBIENT).map(([k, m]) => modelCard(m, k, dims(m))).join('');
  return `
    <div class="mg-dev-gallery">
      <h4>${dev('Dieren, klein ↔ groot', 'Creatures, small ↔ full', 'Tiere, klein ↔ groß', 'Звери, маленькие ↔ большие')} (${CREATURES.length})</h4>
      <div class="mg-dev-creatures">${creatures}</div>
      <details><summary>${dev('Verhaalfiguren', 'Story characters', 'Figuren der Geschichte', 'Персонажи истории')}</summary>${grid(npcs)}</details>
      <details><summary>${dev('Hoeden', 'Hats', 'Hüte', 'Головные уборы')} (${HATS.length})</summary>${grid(hats)}</details>
      <details><summary>${dev('Voorwerpen', 'Props', 'Gegenstände', 'Предметы')} (${Object.keys(PROPS).length})</summary>${grid(props)}</details>
      <details><summary>${dev('Dieren in de omgeving', 'Ambient critters', 'Tiere der Umgebung', 'Окружающие животные')} (${Object.keys(AMBIENT).length})</summary>${grid(ambient)}</details>
    </div>`;
}

export function renderDevTools({ summary, presets = DEV_PRESETS, open = false } = {}) {
  const heading = dev('Ontwikkelhulpmiddelen', 'Developer tools', 'Entwicklerwerkzeuge', 'Для разработчиков');
  const toggleHtml = `<button class="btn soft" id="settings-extra-toggle">${open ? dev('Hulpmiddelen verbergen', 'Hide developer tools', 'Werkzeuge ausblenden', 'Скрыть инструменты') : heading}</button>`;
  const panelHtml = !open ? '' : `
    ${STYLE}
    <div class="card mg-devtools-panel">
      <h3>${heading}</h3>
      ${summary ? `
        <div class="mg-devtools-summary">
          <span>${dev('Naam', 'Name', 'Name', 'Имя')}: ${esc(summary.name)}</span>
          <span>${dev('Bananen', 'Bananas', 'Bananen', 'Бананы')}: ${esc(summary.bananas)}</span>
          <span>${dev('Niveau', 'Stage', 'Stufe', 'Уровень')}: ${esc(summary.stage)}</span>
          <span>${dev('Opwarming', 'Warmup', 'Aufwärmen', 'Разминка')}: ${summary.warmup === 'done' ? '✓' : '…'}</span>
          <span>${dev('Gebouwen', 'Builds', 'Gebäude', 'Здания')}: ${esc(summary.builds)}</span>
          <span>${dev('Winkel', 'Business', 'Laden', 'Магазин')}: ${summary.business === 'open' ? '✓' : '—'}</span>
        </div>
        <div class="mg-devtools-worlds">
          ${Object.entries(summary.worlds || {}).map(([world, pct]) => `<span>${esc(world)} ${esc(pct)}</span>`).join('')}
        </div>
      ` : ''}
      ${manualControlsHtml(summary)}
      <div class="mg-devtools-presets">
        ${presets.map((preset) => `
          <button class="btn soft mg-devtools-preset" data-settings-preset="${esc(preset.id)}">
            <span>${esc(preset.label)}</span>
            <small>${esc(preset.detail)}</small>
          </button>
        `).join('')}
      </div>
      <div class="mg-dev-note" style="margin-top:12px">${dev('Pas licht en water aan en meet de prestaties.', 'Adjust light and water and measure performance.', 'Licht und Wasser anpassen und Leistung messen.', 'Настройте свет и воду, проверьте быстродействие.')}</div>
      <button class="btn soft" id="settings-gfxdev-toggle">🎨 ${dev('Beeldinstellingen', 'Graphics dev panel', 'Grafikwerkzeuge', 'Настройки графики')}</button>
    </div>
    <div class="card mg-devtools-panel">
      <h3>${dev('Modellen', 'Model viewer', 'Modelle', 'Модели')}</h3>
      <div class="mg-dev-note">${dev('★ standaardfiguur · 💛 maatje', '★ default avatar · 💛 companion', '★ Standardfigur · 💛 Begleiter', '★ игрок · 💛 спутник')}</div>
      ${modelGalleryHtml()}
    </div>`;
  return { toggleHtml, panelHtml };
}

// Settings draws this HTML once and keeps it, so each control is bound once too.
export function bindDevTools(root, { open, onToggle, onGfxDev, onApply, onManual }) {
  const on = (selector, event, action) => {
    for (const node of root.querySelectorAll(selector)) node[event] = action;
  };
  on('#settings-extra-toggle', 'onclick', () => onToggle(!open));
  on('#settings-gfxdev-toggle', 'onclick', onGfxDev);
  on('[data-settings-preset]', 'onclick', (e) => onApply(e.currentTarget.dataset.settingsPreset));
  on('#settings-manual-devtools', 'onsubmit', (e) => {
    e.preventDefault();
    const value = (id) => root.querySelector('#dev-' + id)?.value;
    onManual({
      bananas: value('bananas'), stage: value('stage'), buildCount: value('build-count'),
      worlds: Object.fromEntries(Object.keys(WORLD_SKILLS).map((world) => [world, value(world)])),
    });
  });
}

const BUILD_ORDER = BUILDS.map((build) => build.id);

function skillsForWorld(world) {
  return Object.values(SKILLS)
    .filter((skill) => skill.world === world)
    .sort((a, b) => a.order - b.order)
    .map((skill) => skill.id);
}

const WORLD_SKILLS = {
  tide: skillsForWorld('tide'),
  garden: skillsForWorld('garden'),
  stump: skillsForWorld('stump'),
  vines: skillsForWorld('vines'),
};

function markSkill(skill, mastered) {
  skill.r = mastered ? 900 : 600;
  skill.n = mastered ? 12 : 0;
  skill.hist = mastered ? Array(10).fill(1) : [];
}

function markSkillProgress(skill, fraction) {
  if (fraction >= 1) {
    markSkill(skill, true);
    return;
  }
  skill.r = Math.round(600 + Math.max(0, Math.min(1, fraction)) * 250);
  skill.n = fraction > 0 ? 10 : 0;
  skill.hist = [];
}

function setMastery(profile, countsByWorld) {
  profile.math = createMathState();
  for (const [world, ids] of Object.entries(WORLD_SKILLS)) {
    const count = countsByWorld[world] ?? 0;
    ids.forEach((id, index) => markSkill(profile.math.skills[id], index < count));
  }
}

function setAllMastered(profile) {
  setMastery(profile, Object.fromEntries(
    Object.entries(WORLD_SKILLS).map(([world, ids]) => [world, ids.length]),
  ));
}

function setWorldMasteryPercent(math, world, percent) {
  const ids = WORLD_SKILLS[world] || [];
  const n = Number(percent);
  const progress = Math.max(0, Math.min(100, Number.isFinite(n) ? n : 0)) / 100 * ids.length;
  ids.forEach((id, index) => {
    const fraction = Math.max(0, Math.min(1, progress - index));
    markSkillProgress(math.skills[id], fraction);
  });
}

function ensureBasics(profile, stage = profile.curriculum?.confirmedStage || 'grade_5') {
  if (!profile.curriculum) profile.curriculum = createCurriculumState({ age: 8 });
  // A completed synthetic checkup (frontier mid-target-band) so presets skip the
  // onboarding check and eligibility windows to stage..stage+1 like before.
  const order = Number(String(stage).split('_')[1]) || 5;
  const targetBand = Math.max(1, Math.min(7, order - 1));
  profile.curriculum = {
    ...profile.curriculum,
    estimatedStage: stage,
    confirmedStage: stage,
    stageSource: 'auto',
    placementBand: stage === 'grade_8' ? 'ahead' : (profile.curriculum.placementBand || 'on_track'),
    warmup: {
      ...(profile.curriculum.warmup || {}),
      completed: true,
      scored: profile.curriculum.warmup?.scored || { band: 'on_track' },
    },
    checkupDraft: null,
    checkup: {
      completed: true,
      on: new Date().toISOString().slice(0, 10),
      mode: 'probe',
      frontier: targetBand * 8 + 3,
      allClear: false,
      targetBand,
      ceilingBand: Math.min(7, targetBand + 2),
      bands: {},
      notFluent: [],
      supported: [],
      misconceptions: [],
      itemsAsked: 0,
      flags: {},
    },
  };
  profile.flags = profile.flags || {};
  profile.flags.introSeen = true;
  profile.stats = profile.stats || { chambers: 0, correct: 0, wrong: 0, msPlayed: 0, berries: 0, days: 0 };
}

function setBuilt(profile, ids) {
  if (!profile.island) profile.island = freshIsland();
  profile.island.built = ids.slice();
  profile.island.seen = [...new Set([...(profile.island.seen || []), ...ids])];
}

function stockBusiness(profile) {
  const business = ensureBusinessState(profile);
  // Fill each shop's own (disjoint) ingredient set to a comfortable level.
  for (const [id, shop] of Object.entries(business)) {
    shop.stock = Object.fromEntries(SHOPS[id].ingredientIds.map((key) => [key, 20]));
    shop.stockLimit = Math.max(shop.stockLimit || 0, 20);
  }
  return business;
}

function applyWarmupDone(profile) {
  ensureBasics(profile, 'grade_5');
  profile.bananas = Math.max(profile.bananas || 0, 120);
  return profile;
}

function applyBakeryUnlocked(profile) {
  applyWarmupDone(profile);
  setMastery(profile, { tide: 8, garden: 5, stump: 2, vines: 0 });
  setBuilt(profile, []);
  profile.bananas = Math.max(profile.bananas || 0, 200);
  profile.flags.festivalDone = false;
  return profile;
}

function applyBakeryBuilt(profile) {
  applyBakeryUnlocked(profile);
  setBuilt(profile, BUILD_ORDER.slice(0, BUILD_ORDER.indexOf('bakery') + 1));
  stockBusiness(profile);
  profile.bananas = Math.max(profile.bananas || 0, 500);
  return profile;
}

function applyGrade8Business(profile) {
  applyBakeryBuilt(profile);
  ensureBasics(profile, 'grade_8');
  setMastery(profile, { tide: 8, garden: 5, stump: 4, vines: 2 });
  const shops = stockBusiness(profile);
  for (const shop of Object.values(shops)) shop.shopCoins = Math.max(shop.shopCoins || 0, 2500);
  profile.bananas = Math.max(profile.bananas || 0, 1200);
  return profile;
}

function applyFestivalComplete(profile) {
  applyGrade8Business(profile);
  setAllMastered(profile);
  setBuilt(profile, BUILD_ORDER);
  profile.flags.festivalDone = true;
  profile.flags.portalStages = { tide: 4, garden: 4, stump: 4, vines: 4 };
  profile.bananas = Math.max(profile.bananas || 0, 9999);
  return profile;
}

// Light the times-table gems for a set of facts (Gem Tree + adoptable), the play
// path never runs here — this fakes the fact history the Memory Grove reads.
function lightFacts(profile, keys) {
  profile.math.facts = profile.math.facts || {};
  for (const key of keys) profile.math.facts[key] = { n: 6, ok: 5, lastOk: true };
}

// docs/06 Memory Grove: a groep-6+ child with plenty of lit gems, all loci
// restored (minus the finale plaza), the Grove enabled, and a couple of anchors
// already adopted — so every Phase 1–3 surface (adoption, hint, walks, codes,
// probe, parents analytics) has data the moment you land in the hub.
function applyMemoryGrove(profile) {
  applyGrade8Business(profile);              // grade_8 (order 8 ≥ 6), bakery built, bananas
  setAllMastered(profile);
  setBuilt(profile, BUILD_ORDER.slice(0, -1)); // every build except the finale plaza
  stockBusiness(profile);
  profile.bananas = Math.max(profile.bananas || 0, 999);
  lightFacts(profile, ANCHORS.map((a) => a.factKey));
  profile.math.facts['7x8'] = { n: 8, ok: 5, lastOk: false }; // wobbly → memory hint + echo target
  const memory = ensureMemory(profile);
  memory.enabled = true;
  const now = Date.now();
  adoptAnchor(memory, '7x8', { now });       // adopted + wobbly → the memory hint fires
  adoptAnchor(memory, '6x7', { now });
  return profile;
}

const APPLY = {
  warmup_done: applyWarmupDone,
  bakery_unlocked: applyBakeryUnlocked,
  bakery_built: applyBakeryBuilt,
  grade8_business: applyGrade8Business,
  festival_complete: applyFestivalComplete,
  memory_grove: applyMemoryGrove,
};

export function applyDevPreset(profile, id) {
  if (!profile || !APPLY[id]) return null;
  APPLY[id](profile);
  return DEV_PRESETS.find((preset) => preset.id === id) || null;
}

export function applyManualDevState(profile, values = {}) {
  if (!profile) return null;
  const bananas = Math.max(0, Math.floor(Number(values.bananas)));
  if (Number.isFinite(bananas)) profile.bananas = bananas;

  const pack = getPack(profile.curriculum?.packId || 'NL_PO');
  const stage = pack.stages.some((s) => s.id === values.stage)
    ? values.stage
    : (profile.curriculum?.confirmedStage || profile.curriculum?.estimatedStage || pack.stages[0]?.id);
  ensureBasics(profile, stage);

  const buildCount = Math.max(0, Math.min(BUILDS.length, Math.floor(Number(values.buildCount))));
  if (Number.isFinite(buildCount)) setBuilt(profile, BUILD_ORDER.slice(0, buildCount));

  if (!profile.math) profile.math = createMathState();
  for (const world of Object.keys(WORLD_SKILLS)) {
    if (values.worlds?.[world] !== undefined) setWorldMasteryPercent(profile.math, world, values.worlds[world]);
  }

  if (profile.island?.built?.includes('bakery')) stockBusiness(profile);
  profile.flags.festivalDone = profile.island?.built?.includes('plaza') || false;
  return { id: 'manual', label: dev('Instellingen toegepast', 'Manual state', 'Einstellungen übernommen', 'Настройки применены') };
}

export function describeDevState(profile, report) {
  if (!profile) return null;
  const worldValues = Object.fromEntries(Object.entries(report?.worlds || {})
    .map(([world, info]) => [world, Math.round((info.pct || 0) * 100)]));
  const worlds = Object.fromEntries(Object.entries(worldValues)
    .map(([world, pct]) => [world, `${pct}%`]));
  return {
    name: explorerName(profile) || '—',
    bananas: profile.bananas || 0,
    packId: profile.curriculum?.packId || 'NL_PO',
    stage: profile.curriculum?.confirmedStage || profile.curriculum?.estimatedStage || 'unknown',
    warmup: profile.curriculum?.warmup?.completed ? 'done' : 'pending',
    buildCount: profile.island?.built?.length || 0,
    builds: `${profile.island?.built?.length || 0}/${BUILDS.length}`,
    business: profile.island?.built?.includes('bakery') ? 'open' : 'closed',
    worldValues,
    worlds,
  };
}
