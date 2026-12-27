// Farm: the scene controller of Tuk's farm (scenes/registry.js). Each answer is saved
// before the field shows it. A refused save leaves the field, the pantry and the purse
// as they were.
import { t } from '../i18n.js';
import * as hud from '../hud.js';
import { audio } from '../audio.js';
import { closeScreen } from '../screens/core.js';
import { activeProfile, persistNow } from '../state.js';
import { mountPlace } from '../scenes/mount.js';
import { BALANCE } from '../config.js';
import { curriculumStage } from '../curriculum/placement.js';
import { gardenPrize } from '../atlas/grove.js';
import { gardenTarget, prizeText } from '../atlas/seedprize.js';
import { money } from '../screens/business-labels.js';
import { ensureShop } from '../business/engine.js';
import { touchFriend } from '../tricks.js';
import { glimmer, pluck, poke, rustle } from '../rustle.js';
import { FarmPlace } from './scene.js';
import * as panels from './panels.js';
import { bedOf, beds, boxesOf, bring, fillChurn, icons, levelOf, milkRound, newJob, openStall, readFarm, stallRound, stockOf, supply, work } from './fields.js';

const jobsPerSeed = 5;

export class Farm {
  constructor(game, from = 'hub') {
    this.game = game;
    this.from = from;
  }

  farm() {
    const p = this.game.profile;
    return p.farm = readFarm(p.farm);
  }

  level() { return levelOf(Number(curriculumStage(this.game.profile.curriculum)?.split('_')[1]) || 4); }

  enter() {
    const g = this.game;
    g.farm = this; // debug surface, like g.business
    audio.ambience('hub');
    mountPlace(g, () => new FarmPlace(g.world, this.farm()), {
      music: 'score:mill',
      zoom: Math.max(g.input.sceneZoom('hub'), window.innerWidth < window.innerHeight ? 1.6 : 1),
      spawn: place => place.spawn,
      onBump: (x, z) => this.onTap(x, z),
    });
    const { size } = g.place, w = g.place.board[0].length, d = g.place.board.length;
    if (size.w > w) g.world.frameBoard(g.place.center(), w, d, g.player.mesh);
    hud.toast(t('farm.welcome'));
    return true;
  }

  controlPrompt() { return { icon: '🚜', label: t('farm.next') }; }
  onAction() { this.next(); return true; }
  onHome() { this.leave(); return true; }

  leave() {
    if (this.from === 'shops') return this.game.switchTo('villages', { shops: true });
    this.game.startHub();
  }

  onTap(x, z) {
    const id = this.game.mode === 'farm' && this.game.place?.stationAt?.(x, z);
    if (!id) return false;
    audio.sfx('click');
    this.open(id);
    return true;
  }

  // What stands around answers a finger, as on the home island. The tap also remains a tap on the ground.
  onBody(x, y) {
    const g = this.game;
    if (g.mode !== 'farm' || !g.place) return false;
    if (g.place.hens?.touch(g, x, y) || touchFriend(g, x, y)) return true;
    if (!poke(g, x, y) && !glimmer(g, x, y) && !rustle(g, x, y)) pluck(g, x, y);
    return false;
  }

  open(id) {
    this.last = id;
    if (id === 'next') return this.next();
    if (id === 'cow') return this.milk();
    if (id === 'stall') return this.stall();
    if (id === 'barn') return this.barn();
    this.bed(id);
  }

  // The field that is furthest along, or else the pantry that is emptiest.
  next() {
    const { beds: jobs } = this.farm(), busy = beds.filter(b => jobs[b.id]).sort((a, b) => jobs[b.id].step - jobs[a.id].step)[0];
    if (busy) return this.open(busy.id);
    const left = b => Math.min(...b.crops.map(crop => { const s = stockOf(this.game.profile, b.id, crop); return s ? s.have / s.most : .5; }));
    this.open(beds.slice().sort((a, b) => left(a) - left(b))[0].id);
  }

  refreshLanguage() {
    this.game.place?.refreshLanguage?.();
    if (document.querySelector('#screens .farm-task') && this.last) this.open(this.last);
  }

  // Everything a tap changes happens on a copy first. Returns null when it could not be saved.
  save(change) {
    const p = this.game.profile;
    if (activeProfile() !== p || this.game.scene !== this) return null;
    const before = { farm: p.farm, business: p.business, bananas: p.bananas, groveLand: p.groveLand };
    p.farm = structuredClone(this.farm());
    p.business = structuredClone(p.business);
    const result = change(p.farm, p);
    if (result && persistNow()) return result;
    Object.assign(p, before);
    if (result) hud.toast(t('business.save_failed'));
    return null;
  }

  // Every job pays like one customer. Every fifth one earns a seed and a watering can.
  prize(p) {
    // Keep the same draw if storage refuses the payment and the child retries.
    this.bananas ??= this.game.rng.int(...BALANCE.businessBananaReward);
    return gardenPrize(p, this.bananas, p.farm.done % jobsPerSeed === 0);
  }

  bed(id) {
    const p = this.game.profile, bed = bedOf(id), job = this.farm().beds[id], onClose = () => closeScreen();
    if (!job) {
      const start = crop => {
        if (!this.save(farm => farm.beds[id] = newJob(farm, id, crop, this.level()))) return;
        this.bed(id);
      };
      if (bed.crops.length === 1) return start(bed.crops[0]);
      return panels.showChoice({ bed, stock: Object.fromEntries(bed.crops.map(crop => [crop, stockOf(p, id, crop)])), onPick: start, onClose });
    }
    if (job.step === 3) return panels.showLoad({ bedId: id, job, onBring: () => this.deliver(id), onClose });
    panels.showWork({ bedId: id, job, onClose, onSubmit: answer => {
      const result = this.save(farm => farm.beds[id]?.step === job.step && work(farm, id, answer));
      if (!result) return { correct: false, handled: true };
      audio.sfx(result.correct ? 'correct' : 'boop');
      if (!result.correct) return result;
      this.watch(id);
      return result;
    } });
  }

  // First see it grow, then the next step.
  watch(id) {
    const g = this.game, place = g.place;
    closeScreen();
    place.show(this.farm());
    const p = place.spotOf(id);
    g.particles?.emit(place.worldPos(p.x, p.z, .5), 14, { colors: [0x8ee06a, 0xfff3a0, 0x7fd4ff], speed: .8, up: 1.5, life: 1000, spread: 1.4 });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      if (g.scene === this && g.place === place && !g.transitioning && !document.querySelector('#screens .screen')) this.open(id);
    }, 1500);
  }

  exit() { clearTimeout(this.timer); }

  finish(result, title, lines, shopId) {
    this.bananas = null;
    const g = this.game, target = gardenTarget(g.profile, result.prize);
    g.place.show(this.farm());
    g.refreshHudCounts();
    audio.sfx('chest');
    panels.showReceipt({
      title, lines, prize: prizeText(result.prize), shopId,
      progress: g.profile.farm.done % jobsPerSeed, goal: jobsPerSeed,
      onClose: () => closeScreen(), onShop: () => this.visit(shopId),
      onPlant: target.seed && (() => {
        if (g.scene !== this || g.profile !== target.profile || activeProfile() !== target.profile) return;
        closeScreen();
        g.gardenAfterHub = target;
        g.startHub();
      }),
    });
  }

  deliver(id) {
    const job = this.farm().beds[id];
    if (!job || job.step !== 3) return;
    const result = this.save((farm, p) => {
      const load = bring(p, farm, id);
      return load && { ...load, prize: this.prize(p) };
    });
    if (result) this.finish(result, `${icons[job.crop]} × ${boxesOf(job)}`, this.lines(result), id === 'grocery' ? null : id);
  }

  lines({ given, over, saved }) {
    return [given > 0 && '📦 ' + t('farm.given', { n: given }), over > 0 && '🏡 ' + t('farm.over', { n: over }), saved > 0 && '🪙 ' + t('farm.saved', { cost: money(saved) })];
  }

  milk() {
    const level = this.level(), round = milkRound(this.farm(), level);
    panels.showMilk({ round, level, onClose: () => closeScreen(), onSubmit: ({ poured }) => {
      const result = this.save((farm, p) => {
        const churn = fillChurn(farm, round, poured);
        if (!churn.correct) return churn;
        farm.turn++;
        farm.done++;
        return { ...churn, ...supply(p, 'bakery', 'milk', churn.cartons), prize: this.prize(p) };
      });
      if (!result) return { correct: false, handled: true };
      if (!result.correct) audio.sfx('boop');
      else this.finish(result, `${icons.milk} × ${result.cartons}`, this.lines(result), 'bakery');
      return result;
    } });
  }

  stall() {
    const round = stallRound(this.farm(), this.level());
    panels.showStall({ round, onClose: () => closeScreen(), onSubmit: price => {
      const result = this.save((farm, p) => {
        const sale = openStall(farm, round, price);
        if (!sale.correct) return sale;
        farm.turn++;
        farm.done++;
        return { ...sale, prize: this.prize(p) };
      });
      if (!result) return { correct: false, handled: true };
      if (!result.correct) audio.sfx('boop');
      else this.finish(result, '🧺 ' + t('farm.stall'), [t('farm.best', { sum: panels.bestSum(round, price) })]);
      return result;
    } });
  }

  barn() {
    const p = this.game.profile;
    const shops = beds.filter(b => b.id !== 'grocery').map(({ id, crops }) => {
      ensureShop(p, id);
      return { id, stock: Object.fromEntries([...crops, ...id === 'bakery' ? ['milk'] : []].map(crop => [crop, stockOf(p, id, crop)])) };
    });
    panels.showBarn({ shops, onClose: () => closeScreen(), onShop: id => this.visit(id) });
  }

  visit(id) { this.game.switchTo('business', { buildId: id, fromVillage: true, from: 'farm' }); }
}
