import { createMathState, SKILLS } from '../mathengine.js';
import { readLibrary } from '../language/state.js';
import { languages } from '../locales.js';
import { readDays } from '../history.js';
import { filmShelf, readFilms } from '../story/films.js';
import { getPack } from '../curriculum/index.js';
import { createCurriculumState, setCurriculumGroep, applyParentPatch, schoolStage } from '../curriculum/placement.js';
import { readBook } from '../expeditions/book.js';
import { readGrove } from '../atlas/grove.js';
import { readTown, orderFlags } from '../town/plan.js';
import { portable } from '../sea/save.js';
import { readTrail } from '../math/trail.js';
import { readDesign } from '../grove/lanterns.js';
import { readStars } from '../seasons.js';
import { readClock } from '../clock/save.js';
import { readAlbum } from '../chorus/album.js';
import { album } from '../splash/album.js';
import { readBeach } from '../houses/ledger.js';
import { BUILDS } from '../island.js';
import { HATS, FURS, TRAILS } from '../models/cosmetics.js';
import { CREATURE_IDS } from '../mesh/creatures.js';
import { createMemoryState } from '../memory/engine.js';
import { ANCHORS, LOCI_ORDER } from '../memory/data.js';
import { journal } from './book.js';

const format = 'monkeygrove-learning-1';
export const limit = 1024 * 1024;
const count = (n, max = 9999999) => Number.isSafeInteger(n) && n >= 0 && n <= max ? n : 0;
const time = n => count(n, 7258118400000);
const include = (list, ids) => Array.isArray(list) ? ids.filter(id => list.includes(id)) : [];

function practice(raw) {
  if (!raw?.skills || !Array.isArray(raw.log)) throw new TypeError('Missing scores');
  const math = createMathState();
  for (const [k, item] of Object.entries(math.skills)) {
    const s = raw.skills[k];
    if (!s) continue;
    if (!Array.isArray(s.hist) || !Number.isFinite(s.r)) throw new TypeError('Invalid skill');
    item.r = Math.max(100, Math.min(2000, s.r));
    item.n = count(s.n);
    item.hist = item.n ? s.hist.slice(-Math.min(item.n, 10)).map(n => Number(n === 1)) : [];
    if (Array.isArray(s.soloHist)) item.soloHist = item.n ? s.soloHist.slice(-Math.min(item.n, 10)).map(n => Number(n === 1)) : [];
  }
  for (const [k, f] of Object.entries(raw.facts || {})) {
    if (!/^(10|[1-9])x(10|[1-9])$/.test(k)) continue;
    const n = count(f?.n);
    math.facts[k] = { n, ok: count(f?.ok, n), lastOk: f?.lastOk === true };
  }
  math.log = raw.log.slice(-200).filter(a => typeof a?.skill === 'string' && Object.hasOwn(SKILLS, a.skill))
    .map(a => ({ t: time(a.t), skill: a.skill, ok: a.ok === true, hint: a.hint === true,
      ...(typeof a.solo === 'boolean' ? { solo: a.solo && a.ok === true && a.hint !== true } : {}),
      ...(['activity', 'correction', 'hint'].includes(a.support) ? { support: a.support } : {}),
      ms: count(a.ms), exercise: Number.isInteger(a.exercise) ? a.exercise : null,
      item: typeof a.item === 'string' && /^\d{1,4}\/\d{1,4}$/.test(a.item) ? a.item : null,
      value: Number.isFinite(a.value) ? a.value : null }));
  math.days = readDays(raw.days);
  if (raw.verified) math.verified = { days: readDays(raw.verified.days) };
  return math;
}

function recall(raw) {
  const memory = createMemoryState();
  memory.enabled = raw?.enabled === true;
  for (const { factKey, loci } of ANCHORS) {
    const a = raw?.anchors?.[factKey];
    if (a) memory.anchors[factKey] = {
      lociId: LOCI_ORDER.includes(a.lociId) ? a.lociId : loci,
      adoptedAt: time(a.adoptedAt), recalls: count(a.recalls), lastOk: a.lastOk === true,
    };
  }
  for (const [id, walk] of Object.entries(raw?.walks || {}).slice(0, 40)) {
    if (/^[a-z0-9_-]{1,36}$/i.test(id) && walk?.built === true && !Object.hasOwn(Object.prototype, id)) {
      memory.walks[id] = { built: true, bestStreak: count(walk.bestStreak), lastAt: time(walk.lastAt) };
    }
  }
  return memory;
}

// Reconstruct both directions from the same allow-list. A file can contain
// scores, never arbitrary profile fields, names, birthdays or typed answers.
function copy(p) {
  if (typeof p?.lang !== 'string' || !Object.hasOwn(languages, p.lang) ||
      !p.curriculum || getPack(p.curriculum.packId).id !== p.curriculum.packId) throw new TypeError('Invalid route');
  const c = p.curriculum;
  const owned = {}, avatar = { creature: CREATURE_IDS.includes(p.avatar?.creature) ? p.avatar.creature : 'monkey' };
  const pets = [...new Set(['monkey', 'mimi', ...include(p.pets, CREATURE_IDS)])];
  avatar.pet = pets.includes(p.avatar?.pet) && p.avatar.pet !== avatar.creature ? p.avatar.pet : null;
  for (const [slot, choices] of [['hat', HATS], ['trail', TRAILS], ['fur', FURS]]) {
    const list = owned[slot + 's'] = include(p.owned?.[slot + 's'], choices.map(item => item.id));
    if (slot === 'fur' && !list.includes('classic')) list.push('classic');
    avatar[slot] = list.includes(p.avatar?.[slot]) ? p.avatar[slot] : slot === 'fur' ? 'classic' : null;
  }
  const builds = BUILDS.map(b => b.id);
  const a = p.story;
  const town = readTown(p.town);
  const school = getPack(c.packId), sea = portable(p);
  const stage = school.stages.find(s => s.id === c.stage)?.id ?? null;
  return {
    lang: p.lang, avatar, owned, pets, bananas: count(p.bananas),
    math: practice(p.math), memory: recall(p.memory), language: readLibrary(p.language),
    chorus: readAlbum(p.chorus), voyage: journal(p.voyage), trail: readTrail(p.trail),
    expeditions: readBook(p.expeditions), workshop: readDesign(p.workshop) || undefined,
    groveLand: readGrove(p.groveLand), town, starTree: readStars(p.starTree),
    ...(Array.isArray(p.townOrders) && { townOrders: orderFlags(p, town.districts.length) }),
    ...(sea && { sea }),
    beach: readBeach(p.beach), clock: readClock(p.clock), splash: album(p.splash), island: { built: include(p.island?.built, builds), seen: include(p.island?.seen, builds), perkDay: null },
    story: {
      phase: count(a?.phase, 6), mimiPhase: count(a?.mimiPhase, 2), crabKingReconciled: a?.crabKingReconciled === true,
      lines: Array.from({ length: 6 }, (_, i) => a?.lines?.[i] === true),
      beats: Array.isArray(a?.beats) ? a.beats.slice(-60).filter(b => typeof b === 'string' && /^[a-z0-9_-]{1,30}$/i.test(b)) : [],
    },
    // The file says which scenes are open. One from before the list opens what has happened.
    films: Array.isArray(p.films) && !p.created ? readFilms(p.films) : filmShelf(p).filter(film => film.open).map(film => film.id),
    curriculum: { packId: c.packId, groep: count(c.groep, 8) || null, stage, strictness: c.strictness === 'strict' ? 'strict' : 'soft' },
  };
}

export function encode(p) {
  const data = copy({ ...p, curriculum: { ...p.curriculum, stage: schoolStage(p.curriculum) } });
  return JSON.stringify({ format, data });
}

export function decode(text) {
  if (typeof text !== 'string' || text.length > limit) return null;
  try {
    const file = JSON.parse(text);
    if (file?.format !== format) return null;
    const data = copy(file.data);
    const { packId, groep, stage, strictness } = data.curriculum;
    let curriculum = createCurriculumState({ packId });
    if (groep) curriculum = setCurriculumGroep(curriculum, groep);
    if (stage && stage !== schoolStage(curriculum)) curriculum = applyParentPatch(curriculum, { confirmedStage: stage });
    data.curriculum = { ...curriculum, strictness };
    return data;
  } catch { return null; }
}
