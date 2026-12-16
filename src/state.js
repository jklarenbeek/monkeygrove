import { browserLanguage as detectLang, supported } from './locales.js';
import { readAlbum } from './chorus/album.js';
import { readLibrary } from './language/state.js';
import { readBook } from './expeditions/book.js';
// Save/load, profiles, settings, streak, economy. localStorage under monkeygrove.*
import { createMathState, SKILLS } from './mathengine.js';
import { readPost } from './villages/atlas.js';
import { readBeach } from './houses/ledger.js';
import { readClock } from './clock/save.js';
import { seasons, phases, weatherTypes, readStars } from './seasons.js';
import { readTrail } from './math/trail.js';
import { readDesign } from './grove/lanterns.js';
import { freshIsland } from './island.js';
import { freshStory } from './story/engine.js';
import { BALANCE, RARITY_WEIGHTS } from './config.js';
import { createCurriculumState, estimateStageFromAge, refreshCurriculumForDate } from './curriculum/placement.js';
import { getPack, suggestedPack } from './curriculum/index.js';
import { createBusinessState, createShopState, ensureBusinessState } from './business/engine.js';
import { createStageState, ensureStageState } from './stage/engine.js';
import { createMemoryState, ensureMemory } from './memory/engine.js';
import { DEFAULT_CREATURE_ID, COMPANION_IDS } from './mesh/creatures.js';

const KEY = 'monkeygrove.save';
const VERSION = 3;

let save = null;
let loadedRaw = null;
let saveTimer = null;

function freshProfile(name, opts = {}) {
  const avatarPet = typeof opts.avatarPet === 'string' && opts.avatarPet ? opts.avatarPet : null;
  const avatarCreature = typeof opts.avatarCreature === 'string' && opts.avatarCreature
    ? opts.avatarCreature : DEFAULT_CREATURE_ID;
  const lang = normalizeLang(opts.lang, 'en');
  // Companions (monkey, mimi) are always owned so they can tag along as pets;
  // the starter buddy is owned too. A follower can never be the creature you ARE.
  const startingPets = [...new Set([...COMPANION_IDS, ...(avatarPet ? [avatarPet] : [])])];
  return {
    id: 'p' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
    name,
    lang,
    avatar: {
      creature: avatarCreature, fur: 'classic', hat: null, trail: null,
      pet: avatarPet && avatarPet !== avatarCreature ? avatarPet : null,
    },
    bananas: 0,
    egg: { points: 0, goal: BALANCE.eggGoal },
    pets: startingPets,
    owned: { hats: [], furs: ['classic'], trails: [] },
    streak: { count: 0, lastDay: null, freezes: 0, giftDay: null },
    island: freshIsland(),
    story: freshStory(),
    curriculum: createCurriculumState({
      age: opts.age,
      birthDate: opts.birthDate,
      packId: opts.packId ?? suggestedPack(lang),
      today: opts.today || dayString(),
    }),
    business: createBusinessState(),
    stage: createStageState(),
    memory: createMemoryState(),
    math: createMathState(),
    stats: { chambers: 0, correct: 0, wrong: 0, msPlayed: 0, berries: 0, days: 0 },
    flags: opts.placementWarmup ? { needsPlacementWarmup: true } : {},
    created: Date.now(),
  };
}

// reduceMotion null = follow the OS (prefers-reduced-motion); true/false = explicit.
function settingsDefaults() {
  return {
    lang: detectLang(), sfx: true, music: true,
    reduceMotion: null, dyslexiaFont: false, highContrast: false,
    colorblind: false, textScale: 1,
    season: 'auto', phase: 'auto', weather: 'auto',
    graphics: 'auto', // 'auto' | 'low' | 'medium' | 'high' — see gfx.js
    ambience: true,   // procedural ambient beds (audio.js)
  };
}

function freshSave() {
  return {
    v: VERSION,
    profiles: [],
    activeProfile: null,
    settings: settingsDefaults(),
  };
}

function normalizeLang(lang, fallback = 'en') {
  return supported(lang) ? lang : fallback;
}

// A corrupt or unreadable save must never hand a child a blank screen. Any failure
// path — storage disabled, bad JSON, wrong shape, or a migration that throws —
// preserves the bad payload under BACKUP_KEY (for recovery/debugging) and falls back
// to a clean, playable save.
const BACKUP_KEY = 'monkeygrove.save.corrupt';

function storageApi() {
  try { if (globalThis.localStorage) return globalThis.localStorage; } catch {}
  try { if (localStorage) return localStorage; } catch {}
  return null;
}

function backupCorruptSave(raw) {
  if (!raw) return;
  try { storageApi()?.setItem(BACKUP_KEY, raw); } catch { /* storage may be unavailable */ }
  try { globalThis.localStorage?.setItem(BACKUP_KEY, raw); } catch { /* storage may be unavailable */ }
  try { localStorage?.setItem(BACKUP_KEY, raw); } catch { /* storage may be unavailable */ }
}

export function loadSave() {
  let raw;
  try { raw = storageApi()?.getItem(KEY) ?? null; } catch { raw = null; } // storage can be disabled
  if (save && raw === loadedRaw) return save;
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.v >= 1 && Array.isArray(parsed.profiles) && parsed.profiles.every(isObject)) {
        save = migrate(parsed);
        loadedRaw = raw;
        return save;
      }
      backupCorruptSave(raw);
    } catch {
      backupCorruptSave(raw); // unreadable JSON, or migrate() threw
    }
  }
  save = freshSave();
  loadedRaw = raw;
  return save;
}

// ---------- save migration ----------
// Version-step ladder. STEPS[n] upgrades a v(n) save to v(n+1); migrate() runs them
// in order from the save's stored version up to VERSION, then heals. Reach for a step
// when a fresh-profile heal can't express the change — a *renamed, moved, or
// restructured* field. (Healing only fills in fields that are missing; it can't
// rename `coins`→`bananas` or turn a bare number into `{ points, goal }`.) The ladder
// is empty today because v1 is the only shipped format, but the rails — and the test
// that drives a synthetic old save through them — exist so the first real v2 step
// lands on tested machinery instead of a hopeful comment.
//
//   const STEPS = {
//     1: (s) => { for (const p of s.profiles) { p.egg = { points: p.eggPoints ?? 0, goal: BALANCE.eggGoal }; delete p.eggPoints; } return s; },
//     2: (s) => …,   // v2 -> v3 lives here, and so on
//   };
// docs/04 §5 / SUPER_PROMPT Phase 1: the 18-skill ladder gained three finer skills
// (counting, number_bonds at the bottom; big_numbers at the top). v1 -> v2 seeds each
// new skill's Elo from its nearest old parent so a child mid-climb keeps their place —
// counting/number_bonds are new foundations below the old floor (fresh start);
// big_numbers extends +/- to 1.000 upward, so it inherits the child's sub_100 rating.
const SKILL_SEED_PARENT = { counting: null, number_bonds: null, big_numbers: 'sub_100' };

function migrate18to64(s) {
  const fresh = createMathState();
  for (const p of s.profiles) {
    if (!isObject(p.math) || !isObject(p.math.skills)) continue;
    for (const [id, parent] of Object.entries(SKILL_SEED_PARENT)) {
      if (isObject(p.math.skills[id])) continue;
      const seeded = structuredClone(fresh.skills[id]); // { r: START, n: 0, hist: [] }
      if (parent && isObject(p.math.skills[parent])) seeded.r = p.math.skills[parent].r;
      p.math.skills[id] = seeded;
    }
  }
  return s;
}

// v2 -> v3: the bakery and pizzeria split into two independent shops. A pre-split save
// had one flat `business` object (mixed recipes, one wallet). It becomes the BAKERY shop
// (it already has that shape) and a fresh pizzeria is seeded beside it — no progress lost,
// and healSave() below normalizes each shop's stock/day/upgrades afterward.
function migrate2to3(s) {
  for (const p of s.profiles) {
    const biz = p.business;
    if (!isObject(biz) || isObject(biz.bakery) || isObject(biz.pizzeria)) continue;
    p.business = { bakery: { ...biz, id: 'bakery' }, pizzeria: createShopState('pizzeria') };
  }
  return s;
}

const STEPS = { 1: migrate18to64, 2: migrate2to3 };

// Upgrade a parsed save to the current shape: run version steps, then heal missing
// fields against a fresh profile (the final, additive step). A step may mutate `s` in
// place or return a new object — either is fine. `steps`/`target` are injectable so
// the ladder can be exercised by tests before a real step ships. A step that throws
// propagates to loadSave(), which backs up the raw payload and falls back to a fresh
// save — a child never sees a blank screen.
export function migrate(s, steps = STEPS, target = VERSION) {
  let v = Number.isFinite(s.v) ? s.v : 1;
  while (v < target) {
    const step = steps[v];
    if (!step) break; // gap in the ladder: the heal below still normalizes what it can
    s = step(s) || s;
    v += 1;
  }
  healSave(s);
  s.v = v;
  return s;
}

// Final migration step: additively heal any field missing against a fresh profile.
// Additive-only by contract — it never renames or restructures (that's a step's job),
// so it stays safe to re-run on every load.
function healSave(s) {
  const ref = freshProfile('x');
  for (const p of s.profiles) {
    const missingLang = p.lang === undefined;
    if (p.chorus !== undefined) p.chorus = readAlbum(p.chorus);
    if (p.language !== undefined) p.language = readLibrary(p.language);
    if (p.starTree !== undefined) p.starTree = readStars(p.starTree);
    if (p.expeditions !== undefined) p.expeditions = readBook(p.expeditions);
    if (p.trail !== undefined) p.trail = readTrail(p.trail);
    if (p.post !== undefined) p.post = readPost(p.post);
    if (p.beach !== undefined) p.beach = readBeach(p.beach);
    if (p.clock !== undefined) p.clock = readClock(p.clock);
    if (p.workshop !== undefined && !readDesign(p.workshop)) delete p.workshop;
    for (const k of Object.keys(ref)) if (p[k] === undefined) p[k] = structuredClone(ref[k]);
    if (!isObject(p.stats)) p.stats = structuredClone(ref.stats);
    if (!isObject(p.avatar)) p.avatar = structuredClone(ref.avatar);
    for (const k of Object.keys(ref.stats)) if (p.stats[k] === undefined) p.stats[k] = 0;
    for (const k of Object.keys(ref.avatar)) if (p.avatar[k] === undefined) p.avatar[k] = ref.avatar[k];
    // Companions (monkey, mimi) are always-owned followers — grant them to any
    // save that predates them so they never appear as locked '?' pet tiles.
    if (Array.isArray(p.pets)) {
      for (const id of COMPANION_IDS) if (!p.pets.includes(id)) p.pets.push(id);
    }
    // Identity invariant: your follower can never be the creature you ARE.
    if (p.avatar.pet && p.avatar.pet === p.avatar.creature) p.avatar.pet = null;
    p.lang = normalizeLang(missingLang ? undefined : p.lang, normalizeLang(s.settings?.lang, detectLang()));
    if (!isObject(p.curriculum)) p.curriculum = createCurriculumState();
    const ageCapturedOn = p.curriculum.ageCapturedOn || dayFromTimestamp(p.created);
    const cref = createCurriculumState({
      age: p.curriculum.ageAtStart,
      birthDate: p.curriculum.birthDate,
      packId: p.curriculum.packId,
      today: ageCapturedOn,
    });
    for (const k of Object.keys(cref)) {
      if (p.curriculum[k] === undefined) p.curriculum[k] = structuredClone(cref[k]);
    }
    p.curriculum.packId = cref.packId;
    const fallbackStage = cref.estimatedStage
      || estimateStageFromAge(cref.packId, p.curriculum.ageAtStart);
    if (p.curriculum.estimatedStage === undefined || p.curriculum.estimatedStage === null) {
      p.curriculum.estimatedStage = fallbackStage;
    }
    if (p.curriculum.confirmedStage === undefined || p.curriculum.confirmedStage === null) {
      p.curriculum.confirmedStage = cref.confirmedStage || fallbackStage;
    }
    const stageIds = new Set(getPack(p.curriculum.packId).stages.map((stage) => stage.id));
    if (!stageIds.has(p.curriculum.estimatedStage)) p.curriculum.estimatedStage = fallbackStage;
    if (!stageIds.has(p.curriculum.confirmedStage)) p.curriculum.confirmedStage = cref.confirmedStage || fallbackStage;
    p.curriculum.stageSource = p.curriculum.confirmedStage !== p.curriculum.estimatedStage
      ? 'parent'
      : (p.curriculum.stageSource || 'auto');
    if (!isObject(p.curriculum.warmup)) p.curriculum.warmup = {};
    if (p.curriculum.warmup.completed === undefined) p.curriculum.warmup.completed = false;
    if (p.curriculum.warmup.results === undefined) p.curriculum.warmup.results = [];
    if (p.curriculum.warmup.skillIds === undefined) p.curriculum.warmup.skillIds = [];
    // Additively ensure every engine skill has a rating slot (a save predating a new
    // skill that the version step did not seed still gets a fresh, playable entry).
    if (!isObject(p.math) || !isObject(p.math.skills)) p.math = createMathState();
    else for (const id of Object.keys(SKILLS)) {
      if (!isObject(p.math.skills[id])) p.math.skills[id] = structuredClone(ref.math.skills[id]);
    }
    ensureBusinessState(p);
    ensureStageState(p);
    ensureMemory(p);
  }
  // heal settings so saves from before comfort/accessibility options get the defaults
  if (!isObject(s.settings)) s.settings = settingsDefaults();
  else {
    if (!seasons.includes(s.settings.season)) s.settings.season = 'auto';
    if (!weatherTypes.includes(s.settings.weather)) s.settings.weather = 'auto';
    if (!phases.includes(s.settings.phase)) s.settings.phase = 'auto';
    const d = settingsDefaults();
    const settings = s.settings;
    const reader = settings.libraryLang ?? (settings.germanLibrary ? 'de' : '');
    if (reader === 'ru' || reader === 'de') {
      settings.lang = reader;
      const profile = s.profiles.find(p => p.id === s.activeProfile);
      if (profile) profile.lang = reader;
    }
    delete settings.libraryLang;
    delete settings.germanLibrary;
    settings.lang = normalizeLang(settings.lang, d.lang);
    if (!supported(settings.nextLanguage)) delete settings.nextLanguage;
    // Before the region picker, English readers kept their choice in the library.
    for (const p of s.profiles) {
      if (p.lang !== 'en') continue;
      const books = p.language?.courses;
      const course = p.language?.english || (books?.EN_NZ ? 'EN_NZ' : books?.EN_US_MA ? 'EN_US_MA' : books?.EN_GB ? 'EN_GB' : null);
      const region = d.lang.startsWith('en-') ? d.lang : 'en-GB';
      p.lang = course ? (course === 'EN_US_MA' ? 'en-US' : course === 'EN_GB' ? 'en-GB' : 'en-NZ') : region;
      if (s.activeProfile === p.id && settings.lang === 'en') settings.lang = p.lang;
    }
    if (settings.lang === 'en') settings.lang = d.lang.startsWith('en-') ? d.lang : 'en-GB';
    for (const k of Object.keys(d)) if (s.settings[k] === undefined) s.settings[k] = d[k];
  }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function dayFromTimestamp(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  const d = new Date(n);
  if (Number.isNaN(d.getTime())) return null;
  return dayString(d);
}

export function persist() {
  if (saveTimer) return;
  const storage = storageApi();
  saveTimer = setTimeout(() => {
    saveTimer = null;
    writeSave(storage);
  }, 250);
}

export function persistNow() {
  if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
  return writeSave(storageApi());
}

// Keep the in-memory explorer when storage is disabled/full. A stale tab
// must never restore a deleted sibling by flushing its old copy on unload.
function writeSave(storage) {
  try {
    if (!storage || (storage.getItem(KEY) ?? null) !== loadedRaw) return false;
    const raw = JSON.stringify(save);
    storage.setItem(KEY, raw);
    loadedRaw = raw;
    return true;
  } catch { return false; }
}

export function settings() { return loadSave().settings; }
// Render-only access. Avoid a synchronous storage read on every animation frame.
// All changes go through settings() and the usual stale-tab checks.
export function renderSettings() { return save?.settings ?? settings(); }

export function profiles() { return loadSave().profiles; }

export function activeProfile() {
  const s = loadSave();
  const p = s.profiles.find((profile) => profile.id === s.activeProfile) || null;
  if (p && refreshProfileCurriculum(p)) persist();
  return p;
}

export function refreshProfileCurriculum(p, today = dayString()) {
  if (!p?.curriculum) return false;
  const before = JSON.stringify(p.curriculum);
  p.curriculum = refreshCurriculumForDate(p.curriculum, today);
  return JSON.stringify(p.curriculum) !== before;
}

export function createProfile(name, opts = {}) {
  const s = loadSave();
  delete s.settings.nextLanguage;
  const p = freshProfile(name, { ...opts, lang: normalizeLang(opts.lang, normalizeLang(s.settings?.lang, detectLang())) });
  s.profiles.push(p);
  s.activeProfile = p.id;
  s.settings.lang = p.lang;
  persistNow();
  return p;
}

// The transfer reader supplies a sanitised copy with no identifier or
// name. Append once without changing the player in an open game.
export function appendExplorer(data, aliasNumber, name) {
  const s = loadSave();
  const p = freshProfile(name, { lang: data.lang });
  Object.assign(p, data, { aliasNumber, name, id: p.id });
  if (s.profiles.some(row => row.id === p.id)) return false;
  s.profiles.push(p);
  if (persistNow()) return p;
  s.profiles.pop();
  return false;
}

export function selectProfile(id) {
  const s = loadSave();
  s.activeProfile = id;
  const p = s.profiles.find((profile) => profile.id === id) || null;
  if (p) {
    p.lang = normalizeLang(s.settings.nextLanguage, normalizeLang(p.lang, normalizeLang(s.settings?.lang, detectLang())));
    delete s.settings.nextLanguage;
    s.settings.lang = p.lang;
  }
  persistNow();
  return activeProfile();
}

export function setActiveProfileLanguage(lang) {
  const s = loadSave();
  const p = s.profiles.find((profile) => profile.id === s.activeProfile) || null;
  const next = normalizeLang(lang, normalizeLang(s.settings?.lang, detectLang()));
  delete s.settings.nextLanguage;
  s.settings.lang = next;
  if (p) p.lang = next;
  persistNow();
  return next;
}

export function deleteProfile(id) {
  const s = loadSave();
  s.profiles = s.profiles.filter((p) => p.id !== id);
  if (s.activeProfile === id) s.activeProfile = s.profiles[0]?.id || null;
  persistNow();
}

// ---------- daily streak ----------
function dayString(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function todayString() { return dayString(); }

// Returns {kind: 'same'|'extended'|'frozen'|'reset'|'first', gift: bool}
export function touchDailyStreak(p) {
  const today = dayString();
  const st = p.streak;
  if (st.lastDay === today) return { kind: 'same', gift: st.giftDay !== today ? false : false };
  const yesterday = dayString(new Date(Date.now() - 864e5));
  let kind;
  if (!st.lastDay) { st.count = 1; kind = 'first'; }
  else if (st.lastDay === yesterday) { st.count += 1; kind = 'extended'; }
  else if (st.freezes > 0) { st.freezes -= 1; st.count += 1; kind = 'frozen'; }
  else { st.count = 1; kind = 'reset'; }
  st.lastDay = today;
  p.stats.days += 1;
  const gift = st.giftDay !== today;
  st.giftDay = today;
  persist();
  return { kind, gift };
}

// ---------- economy ----------
export function addBananas(p, n) {
  p.bananas = Math.max(0, p.bananas + n);
  persist();
  return p.bananas;
}

export function canSpend(p, n) {
  return Number.isSafeInteger(n) && n >= 0 && Number.isSafeInteger(p.bananas) && p.bananas >= n;
}

export function spendBananas(p, n) {
  if (!canSpend(p, n)) return false;
  p.bananas -= n;
  persist();
  return true;
}

export function addEggPoints(p, n) {
  if (!p.egg) p.egg = { points: 0, goal: BALANCE.eggGoal };
  p.egg.points += n;
  persist();
  return p.egg.points >= p.egg.goal;
}

// Roll a pet the profile doesn't own yet (weighted by rarity); null if all owned.
export function rollPet(p, allPets, rng = Math.random) {
  const unowned = allPets.filter((pet) => !p.pets.includes(pet.id));
  if (!unowned.length) return null;
  const weighted = [];
  for (const pet of unowned) {
    const w = RARITY_WEIGHTS[pet.rarity] || 10;
    for (let i = 0; i < w; i++) weighted.push(pet);
  }
  return weighted[Math.floor(rng() * weighted.length)];
}

export function hatchEgg(p, allPets) {
  const pet = rollPet(p, allPets);
  p.egg.points = Math.max(0, p.egg.points - p.egg.goal);
  p.egg.goal = Math.round(p.egg.goal * 1.25); // each egg a little bigger
  if (pet) {
    p.pets.push(pet.id);
    if (!p.avatar.pet) p.avatar.pet = pet.id;
  }
  persist();
  return pet;
}

export function ownItem(p, kind, id) {
  const list = p.owned[kind];
  if (list && !list.includes(id)) list.push(id);
  persist();
}

export function equip(p, slot, id) {
  p.avatar[slot] = id;
  // Switching your avatar creature to the one currently following you would
  // make two of you — drop the follower so you never trail a copy of yourself.
  if (slot === 'creature' && p.avatar.pet === id) p.avatar.pet = null;
  persist();
}
