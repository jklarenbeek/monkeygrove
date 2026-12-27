// Cosmetics + economy overlays: the shop (hats/furs/trails + streak freeze), the
// pets/egg screen, the hatch animation, and Mimi's island-restoration worktable.
import { open, heading, button, closeButton } from '../ui.js';
import { flash, PET_EMOJI } from './core.js';
import { t } from '../i18n.js';
import { audio } from '../audio.js';
import { activeProfile, spendBananas, ownItem, equip, persist } from '../state.js';
import { sparks } from './chest-art.js';
import { building } from './build-art.js';
import { eggArt } from './egg-art.js';
import { picture, shown, trailArt, tryOn } from './figures.js';
import { HATS, FURS, TRAILS, PET_CREATURES, getCreature } from '../models.js';
import { RARITY_STARS, BALANCE } from '../config.js';

const chip = (icon, text, style) => ['div', { class: 'chip', style }, ['span', { class: 'chip-icon' }, icon], text];
const tooDear = () => { audio.sfx('boop'); flash(t('shop.too_pricey')); };

// ---------- shop ----------

const TABS = {
  hats: { items: HATS, slot: 'hat', icon: (it, me) => shown(tryOn(me.fur, it.id)) },
  furs: { items: FURS, slot: 'fur', icon: (it, me) => shown(me.creature === 'mimi' ? tryOn(it.id, null, 'mimi') : tryOn(it.id, me.hat)) },
  trails: { items: TRAILS, slot: 'trail', icon: it => shown(trailArt(it)) },
};
let cur = 'hats'; // the next visit opens the same tab

export function showShop({ onClose, onChanged }) {
  const p = activeProfile();
  open(() => {
    const { items, slot, icon } = TABS[cur];
    // Hats anchor only on the monkey; fur recolours only the monkey/mimi fur
    // slots. Tell the player so the shop never silently no-ops on a pet avatar.
    const creature = getCreature(p.avatar.creature);
    const cosmeticNote = (cur === 'hats' && !creature.hat) || (cur === 'furs' && !creature.fur);
    return [
      closeButton(),
      heading(`🛍️ ${t('shop.title')}`),
      chip('🍌', p.bananas, 'margin-bottom:10px'),
      ['div', { class: 'menu-row', style: 'margin-bottom:12px' }, Object.keys(TABS).map(id =>
        button(undefined, 'soft', { action: 'tab', with: id }, t('shop.' + id),
          { 'data-tab': id, style: id === cur ? 'outline:4px solid var(--sun)' : null }))],
      cosmeticNote && ['div', { class: 'form-help', style: 'margin-bottom:10px' }, t('shop.cosmetic_note')],
      ['div', { class: 'card' }, ['div', { class: 'tile-grid' }, items.map(it => {
        const owned = p.owned[cur].includes(it.id);
        const equipped = p.avatar[slot] === it.id;
        return ['div', {
          key: it.id, 'data-item': it.id, on: { click: { action: 'item', with: it } },
          class: `tile pressable ${owned ? 'owned' : ''} ${equipped ? 'equipped' : ''}`,
        },
        ['div', { class: 't-icon' }, icon(it, p.avatar)],
        ['div', { class: 't-name' }, t(it.nameKey)],
        ['div', { class: 't-price' }, equipped ? t('shop.equipped') : owned ? t('shop.equip') : `🍌 ${it.price}`]];
      })]],
      ['div', { class: 'card card-row', style: 'display:flex;align-items:center;gap:12px' },
        ['div', { style: 'font-size:34px' }, '❄️'],
        ['div', { style: 'flex:1' }, ['b', {}, t('shop.freeze')], ` (${p.streak.freezes})`,
          ['div', { style: 'font-size:calc(13px * var(--text-scale));color:var(--ink-soft)' }, t('shop.freeze_desc')]],
        button('buy-freeze', 'soft', 'freeze', `🍌 ${BALANCE.streakFreezePrice}`)],
    ];
  }, {
    close: onClose,
    tab(id) { cur = id; audio.sfx('click'); },
    freeze() {
      if (!spendBananas(p, BALANCE.streakFreezePrice)) return tooDear();
      p.streak.freezes++;
      persist();
      audio.sfx('chest');
      onChanged?.();
    },
    item(it) {
      const { slot } = TABS[cur];
      if (p.owned[cur].includes(it.id)) {
        equip(p, slot, p.avatar[slot] === it.id && slot === 'hat' ? null : it.id);
        audio.sfx('pick');
      } else if (spendBananas(p, it.price)) {
        ownItem(p, cur, it.id);
        equip(p, slot, it.id);
        audio.sfx('chest');
      } else return tooDear();
      onChanged?.();
    },
  });
}

// ---------- pets ----------

export function showPets({ onClose, onChanged, onHatch }) {
  const p = activeProfile();
  open(() => {
    const ready = p.egg.points >= p.egg.goal;
    return [
      closeButton(),
      heading(`🐾 ${t('pets.title')}`),
      ['div', { class: 'card', style: 'display:flex;align-items:center;gap:14px' },
        ['div', { class: ready ? 'pet-egg ready' : 'pet-egg', innerHTML: eggArt(ready ? 1 : 0) }],
        ['div', { style: 'flex:1' },
          ['div', { style: 'font-weight:800' }, t(ready ? 'egg.ready' : 'egg.progress')],
          ['div', { id: 'egg-bar', style: 'width:100%;margin-top:6px' },
            ['div', { id: 'egg-fill', style: `width:${Math.min(100, p.egg.points / p.egg.goal * 100)}%` }]]],
        ready && button('hatch-now', 'green', 'hatch', t('egg.hatch'))],
      ['div', { class: 'card' },
        ['div', { style: 'font-size:calc(14px * var(--text-scale));color:var(--ink-soft);font-weight:700;margin-bottom:8px' }, t('pets.choose')],
        ['div', { class: 'tile-grid' }, PET_CREATURES.filter(c => c.id !== p.avatar.creature).map(c => {
          const owned = p.pets.includes(c.id);
          const equipped = p.avatar.pet === c.id;
          return ['div', {
            'data-pet': c.id, on: { click: { action: 'pet', with: c.id } },
            class: `tile pressable ${owned ? 'owned' : 'locked'} ${equipped ? 'equipped' : ''}`,
          },
          ['div', { class: 't-rarity' }, c.companion ? '💛' : RARITY_STARS[c.rarity]],
          ['div', { class: 't-icon' }, picture(c.id) ? shown(picture(c.id)) : owned ? PET_EMOJI[c.id] || '🐾' : '❓'],
          ['div', { class: 't-name' }, t(owned ? c.nameKey : 'rarity.' + c.rarity)],
          equipped && ['div', { class: 't-price' }, t('pets.follow')]];
        })]],
    ];
  }, {
    close: onClose, hatch: onHatch,
    pet(id) {
      if (!p.pets.includes(id)) return audio.sfx('boop');
      equip(p, 'pet', p.avatar.pet === id ? null : id);
      audio.sfx('pick');
      onChanged?.();
    },
  });
}

export function showHatch(pet, onDone) {
  let taps = 0;
  open(() => {
    const hatched = taps > 2;
    return [
      ['div', { style: 'flex:1' }],
      ['div', { class: hatched ? 'chest-spot opened' : 'chest-spot' },
        ['span', { class: 'chest-light', 'aria-hidden': 'true' }],
        ['button', { type: 'button', id: 'hatch-egg', class: hatched ? 'hatched' : taps ? 'cracking' : null, 'aria-labelledby': 'hatch-label', on: { click: 'tap' },
          innerHTML: eggArt(taps, pet?.id) }],
        ['span', { class: 'chest-sparks', 'aria-hidden': 'true', innerHTML: hatched ? sparks : '' }]],
      ['div', { class: 'tagline', id: 'hatch-label', role: 'status' }, !hatched ? t('egg.hatch')
        : pet ? `${t('egg.hatched', { pet: t(pet.nameKey) })} ${RARITY_STARS[pet.rarity]}` : t('egg.all_pets')],
      ['div', { style: 'flex:2' }],
    ];
  }, {
    tap() {
      if (taps > 2) return; // extra taps must not schedule extra onDone calls
      taps++;
      audio.sfx('egg', { pitch: 1 + taps * 0.15 });
      if (taps < 3) return;
      audio.sfx('hatch');
      setTimeout(onDone, 2800);
    },
  }, { className: 'result-screen hatch-screen' });
}

// ---------- island restoration (Mimi's worktable) ----------

// status: islandStatus() rows — built ✓, unlocked (fund button), locked (?).
export function showIsland({ profile, status, onClose, onFund, onAltar = null, bloom = null }) {
  const built = status.filter((b) => b.state === 'built').length;
  const row = (b, title, sub, right) => ['div', { class: 'skill-row build-row ' + b.state },
    shown(building(b.id), 'build-figure'),
    ['div', { style: 'flex:1' }, ['b', {}, title],
      ['div', { style: 'font-size:calc(13px * var(--text-scale));color:var(--ink-soft);line-height:1.3' }, sub]],
    right];
  open(() => [
    closeButton(),
    heading(`🛠️ ${t('island.title')}`),
    ['div', { class: 'tagline', style: 'margin-bottom:8px' }, t('island.sub')],
    ['div', { class: 'menu-row', style: 'margin-bottom:10px' },
      chip('🔨', t('island.progress', { n: built, total: status.length })),
      chip('🍌', profile.bananas),
      bloom && chip('☯️', t('story.balance.value', { n: bloom.linesDrawn })),
      onAltar && button('island-altar', 'soft', 'altar', t('altar.open'))],
    ['div', { class: 'card' }, status.map(b => b.state === 'locked'
      ? row(b, t('island.locked_name'), t('island.locked_hint'))
      : row(b, t('build.' + b.id), t(`build.${b.id}_desc`), b.state === 'built'
        ? ['div', { style: 'font-size:calc(22px * var(--text-scale))' }, '✅']
        : button(undefined, profile.bananas >= b.playerCost ? 'green' : 'soft', { action: 'fund', with: b },
          `🍌 ${b.playerCost}`, { 'data-fund': b.id })))],
  ], {
    close: onClose,
    altar() { audio.sfx('click'); onAltar(); },
    fund(b) {
      if (profile.bananas < b.playerCost) return tooDear();
      audio.sfx('click');
      onFund(b.id);
    },
  });
}
