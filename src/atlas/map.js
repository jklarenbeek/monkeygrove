import { sign } from './signs.js';
import { plantLandmarks } from '../chamber/sights.js';
import { dressUp, friend } from '../screens/figures.js';
import { playerCourse } from '../language/curricula.js';
import { persistNow, todayString, activeProfile, settings } from '../state.js';
import { getPack, listPacks } from '../curriculum/index.js';
import { stageLabel, yearLabel } from '../screens/school.js';
import { setCurriculumGroep, refreshCurriculumForDate, retargetCurriculumPack } from '../curriculum/placement.js';
import { closeScreen, esc } from '../screens/core.js';
import { loadActivity } from '../scenes/load.js';
import { island } from '../expeditions/art.js';
import { t, explorerName } from '../i18n.js';
import * as hud from '../hud.js';
import { audio } from '../audio.js';
import { say as s, sheet, button as btn, card } from './paper.js';
import { scenery } from './island-art.js';
import { arrival } from './arrive-art.js';
import { label } from '../town/names.js';
import { join, pier } from '../town/life.js';
import { settleStreet } from '../town/street.js';
import { guestAt, orders, townPrompt, walk } from '../town/orders.js';
import { furnish as gardens } from './terrain.js';
import { chart, evening, self } from './chart.js';
import { grow, islandAt } from '../chamber/land.js';
import { routes, readGrove, fruitSeed as earnFruitSeed, archipelago as islands } from './grove.js';
import { plantName } from './seedprize.js';
import { estate, flowerGarden, openTown } from './estate.js';
import { houses, settleStrand, strand, tune } from './strand.js';
import { greet, tell } from './buskers.js';
import { hidden, placeOf, places } from './dial.js';
import { settleHours, spots } from './hours.js';
import { portrait } from './house-art.js';
import { clock } from '../clock/state.js';
import { crossing } from '../town/hex.js';
import { readBeach } from '../houses/ledger.js';
import { wardrobe } from '../dress/room.js';
export { accessories } from '../dress/art.js';
export { portraits } from '../dress/mirror.js';
import { ready, academy } from './academy.js';
import { mapButtons } from '../openings.js';
import { invited, album } from '../splash/album.js';
import { earlyYears } from '../grove/content.js';
import { filmShelf } from '../story/films.js';
import './map.css';

// The standalone bookshelf has no running island or HUD to return to.
export const openGarden = (g, initial, reader) => reader ? flowerGarden(g, reader, null, initial) :
  flowerGarden(g, () => estate(g, 'home', closeScreen), undefined, initial);

export function fruitSeed(p) {
  const previous = p.groveLand, i = earnFruitSeed(p);
  if (i == null) return;
  if (!persistNow()) { p.groveLand = previous; return; }
  hud.toast('🌱 ' + t('garden.new_seed', { plant: plantName(i) }), 'gem');
}

// Every hour of the clock has its own music. Coordinates stay in world space even as the camera turns.
export function walkingScore({ x, z }) {
  const song = tune({ x, z });
  if (song) return song;
  if (x >= crossing.x) return 'score:coast';
  const place = places[islandAt({ x, z }) - 1];
  if (!place) return 'beach:crab';
  if (routes.some(r => r.id === place.id)) return 'chamber:' + place.id;
  return { mill: 'score:mill', bloom: 'score:bloom', cape: 'score:cape', stars: 'score:cape', town: 'score:town', coast: 'score:coast', moon: 'score:cape' }[place.id] || 'beach:crab';
}

export function splashInvite(p) {
  if (!invited(p) || p.flags.splashInvite) return false;
  p.flags.splashInvite = true;
  persistNow();
  hud.toast('💦 ' + t('atlas.map') + ' → ' + s('Operatie Plons', 'Operation Splash'), 'gem');
  return true;
}

function ticket(p) {
  if (!invited(p)) return '';
  const count = album(p.splash).best.length;
  return card('splash', '💦', s('Operatie Plons', 'Operation Splash'), '',
    count < 8 ? yearLabel(p.curriculum, 8) + ' · ' + count + '/8' : s('Toegift', 'Encore'));
}


export { dressed } from './terrain.js';
export { ready };
export { chamberPrize } from './seedprize.js';
export { district } from '../town/life.js';
export { walk };

export function archipelago(rows, d, p = activeProfile()) {
  return grow(join(strand(islands(rows, clock(p).struck)), d));
}

export function furnish(place, p, d) {
  const steps = furnishing(place, p, d);
  while (!steps.next().done);
}

export function* furnishing(place, p, d) {
  gardens(place, p);
  yield;
  settleStreet(place, p, d);
  yield;
  settleStrand(place, p);
  yield;
  settleHours(place, clock(p));
  yield* plantLandmarks(place);
}

// The longest word of a school year decides how large its letters can be: no word is cut in two.
const fitting = name => `<span style="--long:${Math.max(...name.split(/\s+/).map(word => word.length))}">${name}</span>`;

// A new explorer gives a name, a group and an age, then picks an animal in the dressing room.
// Later only the group and the age come back here, from the map.
export function welcome(g, done, edit = false) {
  const p = g.profile;
  let draft = p.curriculum;
  let group = draft.groep;
  const count = n => `<small>${edit ? n - 1 : n} / ${edit ? 2 : 4}</small>`;
  const introduce = () => {
    const root = sheet('', `<form class="at-welcome">${arrival('name')}
      ${count(1)}<h2><label for="explorer-name">${t('title.wizard_name_title')}</label></h2>
      <input id="explorer-name" maxlength="16" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="next"
        placeholder="${esc(explorerName(p))}" value="${Number.isSafeInteger(p.aliasNumber) ? '' : esc(explorerName(p))}">
      <p>${s('Je naam blijft op dit apparaat. Een verzonnen naam mag ook.', 'Your name stays on this device. A made-up name is fine too.')}</p>
      <button id="name-next" class="at-gold">${s('Verder', 'Next')} ›</button>
      ${btn('name-skip', s('Liever overslaan', 'Skip this question'), 'at-link')}</form>`,
    id => id === 'name-skip' && pick('group'), null, 'at-arrive');
    root.querySelector('form').onsubmit = e => {
      e.preventDefault();
      if (p !== activeProfile()) return;
      const name = root.querySelector('input').value.trim();
      if (name && name !== explorerName(p)) {
        p.name = name;
        delete p.aliasNumber;
        persistNow();
      }
      pick('group');
    };
  };
  // The whole dressing room, prices and all. A closed tab opens here again.
  const dress = () => wardrobe(g, () => pick('age'), () => {
    delete p.flags.needsWelcome;
    if (!p.flags.atFerry) p.flags.firstQuest = 'ready';
    // The first companion is a duckling. Whoever is the duckling walks with the monkey.
    p.avatar.pet ||= 'monkey';
    persistNow();
    done();
  });
  const pick = step => {
    const age = step === 'age';
    const pack = getPack(draft.packId);
    const prompt = age ? s('Hoe oud ben je?', 'How old are you?') : t('math.prompt');
    const numbers = Array.from({ length: age ? 12 : 8 }, (_, i) => i + (age ? 4 : 1));
    const school = age ? '' : `<label class="at-school">${t('math.school')}
      <select id="math-school">${listPacks().map(item =>
        `<option value="${item.id}"${item.id === pack.id ? ' selected' : ''}>${t(item.countryKey)}</option>`).join('')}</select>
    </label>`;
    const content = `<div class="at-welcome">${edit ? island(age ? 'trade' : 'light', true) : arrival(step)}
      ${count(age ? 3 : 2)}${school}<h2>${prompt}</h2>
      <div class="at-digits${!age && pack.locale ? ' at-years' : ''}">${numbers.map(n =>
        btn(step + '-' + n, age || !pack.locale ? n : fitting(stageLabel(pack, 'grade_' + n)), 'at-cream')).join('')}</div>
      ${btn(step + '-skip', s('Liever overslaan', 'Skip this question'), 'at-link')}</div>`;
    const root = sheet('', content, id => {
      const n = Number(id.split('-')[1]) || null;
      if (!age) {
        group = n || (edit ? draft.groep : null);
        if (!p.curriculum.birthDate) return pick('age');
      }
      if (p !== activeProfile()) return;
      let c = group === draft.groep ? draft : setCurriculumGroep(draft, group);
      if (age && n && !c.birthDate) {
        c = refreshCurriculumForDate({ ...c, ageAtStart: n, ageCapturedOn: todayString(),
          estimatedStage: null, confirmedStage: c.stageSource === 'parent' ? c.confirmedStage : null });
      }
      p.curriculum = c;
      if (!edit) Object.assign(p.flags, { needsWelcome: 'dress', atFerry: !group && c.ageAtStart == null });
      persistNow();
      (edit ? done : dress)();
    }, age ? () => pick('group') : edit ? done : introduce, 'at-arrive');
    root.querySelector('#math-school')?.addEventListener('change', e => {
      draft = retargetCurriculumPack(p.curriculum, e.target.value);
      pick('group');
    });
  };
  if (edit) pick('group');
  else if (p.flags.needsWelcome === 'dress') dress();
  else introduce();
}

const total = book => routes.reduce((sum, r) => sum + Number(!!book.plots[r.id].flags), 0);
const islandName = r => t('world.' + r.id);

export async function openCoast(g, root, back, trade = false, ref) {
  const p = g.profile, place = g.place;
  const mod = await loadActivity(import('../town/shore.js'), () =>
    g.profile === p && p === activeProfile() && g.mode === 'hub' && place === g.place &&
    (root ? root.isConnected : !document.querySelector('#screens .screen')));
  mod?.shore(g, back, trade, ref);
}

// The clock and everything below it load when a child opens them.
export async function openClock(g, back, page = 'clock') {
  const p = g.profile, place = g.place;
  const mod = await loadActivity(import('../clock/clock.js'), () => g.profile === p && p === activeProfile() && g.mode === 'hub' && place === g.place);
  mod?.[page](g, back);
}

export function questStage(p) {
  const stage = p.flags.firstQuest;
  return stage === 'ready' ? earlyYears(p.curriculum) ? 'ferry' : 'tide' : stage;
}

export function firstAdventure(g) {
  const p = g.profile;
  if (g.mode !== 'hub' || g.transitioning || p !== activeProfile() || !p.flags.firstQuest) return;
  g.player.stop();
  closeScreen();
  if (p.flags.firstQuest === 'garden') return estate(g, p.flags.questPlot || 'tide', closeScreen);
  if (p.flags.firstQuest === 'ready') {
    p.flags.firstQuest = questStage(p);
    persistNow();
  }
  if (p.flags.firstQuest === 'ferry') return g.switchTo('ferry');
  // Whoever already stands at the gate, and asks again, goes in.
  const { x, z } = g.player, door = g.place.portals?.tide;
  if (door && Math.abs(door.x - x) + Math.abs(door.z - z) === 1) return g.enterWorldFromPortal('tide');
  return travel(g, routes.find(r => r.id === 'tide'));
}

export function showMap(g) {
  const p = g.profile, book = readGrove(p.groveLand), state = clock(p);
  // A new hour shines. The clock tells it once, before the map opens.
  if (state.bits & ~state.seen) return openClock(g, () => showMap(g), 'strike');
  const course = playerCourse(settings().lang, p.language);
  const title = s('Mijn eilanden', 'My islands');
  const routeButtons = routes.map(r => {
    const count = book.plots[r.id].flags;
    return btn('sail-' + r.id, `<span>${r.icon} ${islandName(r)}</span>
      <small>${count ? '🚩 ' + count : s('Over de brug', 'Cross the bridge')}</small>`);
  }).join('');
  const unseen = filmShelf(p).filter(film => film.fresh).length;
  const added = mapButtons(), star = ready(p), spawn = g.place.markers.P[0];
  const atHome = g.player.x === spawn.x && g.player.z === spawn.z;
  const root = sheet(title, `<div class="at-purse"><b>🍌 ${p.bananas}</b><span>🥚 ${p.egg.points}/${p.egg.goal}</span>
      <span>🔥 ${p.streak.count}</span><b>🚩 ${total(book)}/4</b></div>
    ${p.flags.firstQuest ? `<div class="at-card at-first-quest"><p>${friend('🐵')} ${t('quest.invite')}</p><p>${t('quest.goal.' + questStage(p))}</p>
      ${btn('first-adventure', t(p.flags.firstQuest === 'garden' ? 'quest.reward' : 'quest.go'), 'at-gold at-wide')}</div>` : ''}
    <div class="at-sea${evening(g.place) ? ' at-night' : ''}">${chart(g, book, state)}<div class="at-routes">${routeButtons}</div></div>
    <div class="at-list at-cards">
      ${card('island-story', sign('film'), t('film.all'), 'at-mint', unseen ? '✨ ' + unseen : '')}
      ${card('clock', sign('clock'), s('De eilandklok', 'The island clock'), 'at-gold', state.lit + '/12')}
      ${p.island?.built?.includes('stage') ? card('stage', sign('songs'), t('stage.songs'), 'at-mint') : ''}
      ${card('chorus', sign('voice'), s('De zevende stem', 'The seventh voice'), 'at-gold', (p.chorus?.plays.filter(Boolean).length || 0) + '/7')}
      ${course ? card('language', sign('book'), s('Taalavonturen', 'English adventures'), '', (p.language?.courses?.[course.id]?.books.filter(b => b.last).length || 0) + '/3') : ''}
      ${card('vz-open', sign('star'), t('voyage'), 'at-mint')}
      ${card('strand', sign('beach'), s('Muziekstrand', 'Music Beach'), 'at-mint', readBeach(p.beach).plays.filter(Boolean).length + '/7')}
      ${p.memory?.enabled ? card('memory-grove', sign('mind'), t('memory.title'), 'at-mint') : ''}
      ${card('my-plot', sign('tulip'), s('Mijn tuin', 'My garden'), 'at-gold')}
      ${card('wardrobe', sign('shirt'), s('Aankleden', 'Dress up'), 'at-gold')}
      ${card('town', sign('crane'), s('Bouwbaai', 'Build Bay'), 'at-mint')}
      ${card('coast', sign('lantern'), s('Lichtbaai', 'Lantern Coast'), 'at-mint')}
      ${g.place.district ? card('town-walk', sign('steps'), s('Wandel in wijk ', 'Walk district ') + (g.place.district.index + 1), 'at-mint') : ''}
      ${card('farm', sign('tractor'), t('farm.title'), 'at-mint')}
      ${card('btn-villages', sign('house'), t('village.map'))}
      ${card('btn-upper', sign('compass'), t('math.trips'))}
      ${atHome ? '' : card('back-home', sign('island'), s('Naar huis', 'Go home'))}
      ${card('academy', sign(star ? 'gold' : 'scope'), s('Brugklas', 'Year 1 +'), star ? 'at-gold' : '')}
      ${ticket(p)}${added.map(b => btn(b.id, b.label, 'at-mint')).join('')}
      ${btn('more', s('Meer op het eiland', 'More on the island') + '  ›', 'at-link')}
    </div>`, go, closeScreen, 'at-map');
  async function go(id) {
      if (id === 'first-adventure') return firstAdventure(g);
      const r = routes.find(x => id === 'sail-' + x.id);
      if (r) return travel(g, r);
      if (id.startsWith('walk-')) return stroll(g, id.slice(5));
      if (id === 'clock') return openClock(g, () => showMap(g));
      const back = () => showMap(g);
      const current = () => root.isConnected && g.mode === 'hub' && g.profile === p && activeProfile() === p;
      if (id === 'island-story') return (await loadActivity(import('../screens/films.js'), current))?.showFilms(g, back);
      const extra = added.find(b => b.id === id);
      if (extra) return extra.open(g, back);
      if (id === 'vz-open') return (await loadActivity(import('../voyage/voyage.js'), current))?.voyage(p, back, current, { game: g });
      if (id === 'stage' || id === 'farm') return g.switchTo(id);
      if (id === 'chorus') return (await loadActivity(import('../chorus/chorus.js'), current))?.chorus(g, back);
      if (id === 'language' && course) {
        const mod = await loadActivity(import('../language/language.js'), () =>
          current() && playerCourse(settings().lang, p.language) === course);
        return mod?.language(g, back);
      }
      if (id === 'strand') return beach(g, back);
      if (id === 'memory-grove' && p.memory?.enabled) return g.hub.openMemory();
      if (id === 'my-plot') return estate(g, 'home', back);
      if (id === 'town-walk') return walk(g);
      if (id === 'coast') return openCoast(g, root, back);
      if (id === 'town') return openTown(root, g, p, back);
      if (id === 'wardrobe') return wardrobe(g, back);
      if (id === 'splash' && invited(p)) {
        const mod = await loadActivity(import('../splash/splash.js'), () => current() && invited(p));
        return mod?.play(g, back);
      }
      if (id === 'academy') return academy(g, back);
      if (id === 'more') return more(g, back);
      closeScreen();
      if (id === 'back-home') {
        return g.transitionTo(() => {
          g.player.setPlace(g.place, spawn.x, spawn.z);
          g.avatar.respawnPet();
          g.world.resetCamera();
        });
      }
      g.switchTo(id === 'btn-upper' ? 'expeditions' : 'villages', { fromMap: true });
  }
  dressUp(g, [p], () => root.isConnected).then(changed => { if (changed) root.querySelector('.at-pin').innerHTML = self(p); });
  root.querySelector('.at-chart').onclick = e => {
    const id = e.target.dataset.trip;
    if (!id) return;
    const card = root.querySelector('#' + (atHome && id === 'back-home' ? 'atlas-close' : id));
    // The villages share one card. On the drawing each of them is a walk of its own.
    if (card) return card.click();
    audio.sfx('click');
    go(id);
  };
}

function more(g, back) {
  const view = (id, name) => card(id, scenery(id), name);
  sheet(s('Op het eiland', 'On the island'), `<div class="at-list at-cards">
      ${view('btn-ferry', t('start.ferry'))}
      ${view('btn-workshop', t('start.workshop'))}
      ${view('photo', s('Foto’s', 'Photos'))}
      ${view('closet', s('Winkel', 'Shop'))}
      ${view('worktable', s('Eiland opknappen', 'Restore island'))}
      ${view('pets', s('Dieren', 'Pets'))}
      ${view('school', s('Groep en leeftijd', 'Group and age'))}
      ${btn('title', '⌂ ' + s('Startscherm', 'Title screen'), 'at-link')}
    </div>`, id => {
    if (id === 'school') return welcome(g, back, true);
    closeScreen();
    if (id === 'title') return g.showTitle();
    if (id === 'photo') return openCamera(g);
    if (id === 'closet') return g.hub.openShop();
    if (id === 'worktable') return g.hub.openIsland();
    if (id === 'pets') return g.hub.openPets();
    g.switchTo(id.slice(4));
  }, back, 'at-strand at-island');
}

async function openCamera(g) {
  const p = g.profile, place = g.place;
  const mod = await loadActivity(import('../photo.js'), () => g.profile === p && p === activeProfile() && g.mode === 'hub' && place === g.place && !document.querySelector('#screens .screen'));
  mod?.camera(g);
}

// Set the explorer down on an island and look around.
async function stroll(g, id) {
  if (g.transitioning || g.mode !== 'hub') return;
  closeScreen();
  const place = g.place, { x, z } = id === 'hour' ? hidden : placeOf(id);
  audio.sfx('swoosh');
  await g.transitionTo(() => {
    g.player.setPlace(place, id === 'hour' ? x : x + 1, id === 'hour' ? z : z + 1);
    g.avatar.respawnPet();
    g.world.resetCamera();
  });
}

// The map drops the explorer at the near end. They hop over real plank cells
// and can take over, turn around or walk down the coast at any time.
async function travel(g, r) {
  if (g.transitioning || g.mode !== 'hub') return;
  closeScreen();
  const place = g.place;
  audio.sfx('swoosh');
  await g.transitionTo(() => {
    g.player.setPlace(place, r.quay.x, r.quay.z);
    g.avatar.respawnPet();
    g.world.resetCamera();
  });
  if (g.place !== place || g.mode !== 'hub') return;
  g.player.pathTo(r.x, r.z);
  // The crossing itself shows the route. Keep the centre clear for the player.
}

// The seven houses, each with its own tune. Choosing one puts the explorer in front of its door.
function beach(g, back) {
  const { plays } = readBeach(g.profile.beach);
  sheet(s('Muziekstrand', 'Music Beach'), `<p class="at-card">${s('Elk huis heeft een eigen lied en een eigen spel.', 'Every house has its own song and its own game.')}</p>
    <div class="at-list at-cards">${houses.map((h, i) => card('house-' + h.id, portrait(h.id), s(...h.name), plays[i] ? 'at-gold' : '', plays[i] ? '★' : '')).join('')}</div>`, async id => {
    const h = houses.find(item => id === 'house-' + item.id), place = g.place;
    if (!h || g.transitioning || g.mode !== 'hub') return;
    closeScreen();
    audio.sfx('swoosh');
    await g.transitionTo(() => {
      g.player.setPlace(place, h.x, h.z);
      g.player.face(0, -1);
      g.avatar.respawnPet();
      g.world.resetCamera();
    });
  }, back, 'at-strand');
}

export function enterHouse(g, id) {
  const h = houses.find(item => item.id === id);
  if (g.transitioning) return;
  g.lastHubEntry = { type: 'landing', x: h.x, z: h.z };
  audio.sfx('door');
  g.switchTo('houses', { house: id });
}

// Four islands have their own way in: a telescope, a whale, a lighthouse and a crane.
async function land(g, id) {
  const p = g.profile, current = () => g.mode === 'hub' && g.profile === p && activeProfile() === p;
  g.player.stop();
  if (id === 'stars') return (await loadActivity(import('../voyage/voyage.js'), current))?.voyage(p, closeScreen, current, { game: g });
  if (id === 'moon') return g.switchTo('villages', { moon: true });
  if (id === 'coast') return openCoast(g, null, closeScreen);
  return openTown({ isConnected: true }, g, p, closeScreen);
}

function visit(g, mark) {
  if (mark.kind === 'house') return enterHouse(g, mark.id);
  if (mark.kind === 'busker') {
    // Come closer, or you hear another song.
    if (Math.hypot(g.player.x - mark.x, g.player.z - mark.z) > 1.5) g.player.pathTo(mark.x, mark.z - 1);
    else g.player.stop();
    const { html, face } = tell(mark.id);
    hud.say(html, { face });
    return;
  }
  if (mark.kind === 'clock') return openClock(g, closeScreen);
  if (mark.kind === 'hour') return openClock(g, closeScreen, 'unwritten');
  if (mark.kind === 'spot') return land(g, mark.id);
  if (mark.kind === 'hex') return openCoast(g, null, closeScreen, !!mark.market, mark.ref);
  if (townPrompt(mark, g.place.district)) return orders(g, mark);
  const r = routes.find(item => item.id === mark.id);
  if (mark.kind === 'dock') return travel(g, r);
  if (mark.kind === 'shore') return g.player.pathTo(r.x, r.z);
  if (r && !g.profile.groveLand.plots[r.id].flags) {
    hud.toast(s('Ga door de poort voor je vlag!', 'Enter the gate to win your flag!'));
    return;
  }
  g.player.stop();
  estate(g, mark.id, closeScreen);
}

// Walking into a door opens a house. Everything else waits for a tap or the button.
export function tapLand(g, x, z, bump = false) {
  const mark = g.place.landmarks?.get(x + ',' + z) || guestAt(g.place, x, z);
  if (mark && (!bump || mark.kind === 'house')) {
    visit(g, mark);
    return true;
  }
  return false;
}

export function nearby(g) {
  if (g.transitioning || g.player.queue.length || g.player.hopping) return;
  const { x, z } = g.player;
  if (g.place.district && x === pier.x && z === pier.z) {
    return { ...townPrompt({ kind: 'orders' }), run: () => orders(g) };
  }
  for (const r of routes) {
    if (z === r.z && x === r.x && g.profile.groveLand.plots[r.id].flags) {
      return { icon: '🌷', label: s('Mijn tuin', 'My garden'), run: () => visit(g, { id: r.id }) };
    }
    const door = g.place.portals?.[r.id];
    if (door && Math.abs(door.x - x) + Math.abs(door.z - z) === 1) {
      return { icon: r.icon, label: islandName(r), run: () => g.enterWorldFromPortal(r.id) };
    }
  }
  for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const mark = g.place.landmarks?.get((x + dx) + ',' + (z + dz)) || guestAt(g.place, x + dx, z + dz);
    if (!mark || (mark.kind === 'plot' && mark.id !== 'home' && !g.profile.groveLand.plots[mark.id].flags)) continue;
    if (mark.kind === 'house') {
      const h = houses.find(item => item.id === mark.id);
      return { icon: h.icon, label: s(...h.name), run: () => visit(g, mark) };
    }
    if (mark.kind === 'busker') return { ...greet(mark.id), run: () => visit(g, mark) };
    if (mark.kind === 'spot') return { icon: spots[mark.id].icon, label: spots[mark.id].name(), run: () => visit(g, mark) };
    if (mark.kind === 'clock') return { icon: '🕰️', label: s('De eilandklok', 'The island clock'), run: () => visit(g, mark) };
    if (mark.kind === 'hour') return { icon: '✨', label: s('Het ongeschreven uur', 'The unwritten hour'), run: () => visit(g, mark) };
    if (mark.market) return { icon: '🍓', label: s('Havenmarkt', 'Harbour market'), run: () => visit(g, mark) };
    if (mark.ref === 'garden') return { icon: '🌷', label: s('Mijn tuin', 'My garden'), run: () => visit(g, mark) };
    if (mark.ref != null) return { icon: '🏗️', label: mark.ref === 'district' ? s('Mijn wijk', 'My district') :
      label(g.place.district.tiles[mark.ref].id), run: () => visit(g, mark) };
    if (mark.kind === 'hex') return { icon: '🏝️', label: s('Lichtbaai', 'Lantern Coast'), run: () => visit(g, mark) };
    const prompt = townPrompt(mark, g.place.district);
    if (prompt) return { ...prompt, run: () => visit(g, mark) };
    const plot = mark.kind === 'plot';
    return { icon: plot ? '🌷' : '⛵', label: plot ? s('Mijn tuin', 'My garden') : t('world.' + mark.id), run: () => visit(g, mark) };
  }
  return null;
}
