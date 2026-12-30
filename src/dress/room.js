import { t, explorerName } from '../i18n.js';
import { say as s } from '../atlas/paper.js';
import { render, closeScreen } from '../screens/core.js';
import { roomy } from '../screens/roomy.js';
import { trailArt } from '../screens/figures.js';
import { TRAILS } from '../models.js';
import { audio } from '../audio.js';
import { activeProfile, canSpend, persistNow } from '../state.js';
import { base, change, rack, fits, outfits, item } from './catalog.js';
import { encodeLook, decodeLook, wearing, quote, wear, favourites, toggleHeart, limit, shuffle } from './look.js';
import { mirror } from './mirror.js';
import './room.css';

const sections = [
  ['✨', 'Looks', 'Looks', 'looks', 'saved'],
  ['🐵', 'Dier', 'Body', 'creature', 'fur'],
  ['🎩', 'Hoofd', 'Hats', 'hat'],
  ['😎', 'Bril', 'Face', 'face', 'paint'],
  ['👕', 'Kleren', 'Wear', 'coat', 'scarf'],
  ['🦋', 'Extra', 'Extra', 'back', 'trail'],
];
const names = {
  looks: ['Stijlen', 'Styles'], saved: ['Favorieten', 'Favourites'],
  creature: ['Dieren', 'Animals'], fur: ['Vacht', 'Fur'], hat: ['Op je hoofd', 'Headwear'],
  face: ['Gezicht', 'Face'], paint: ['Schmink', 'Paint'], coat: ['Kleding', 'Clothes'],
  scarf: ['Sjaal', 'Scarf'], back: ['Op je rug', 'On your back'], trail: ['Spoor', 'Trail'],
};
const caption = it => it.label ? s(...it.label) : t(it.nameKey);
const icon = (id, sign, label) => `<button id="${id}" aria-label="${label}" title="${label}">${sign}</button>`;

function room() {
  return render(`<section class="dr-stage">
    <header>${icon('atlas-close', '‹', s('Terug zonder kopen', 'Back without buying'))}
      <h2>${s('Aankleden', 'Dress up')}</h2><strong id="dr-purse"></strong></header>
    <div class="dr-scene">
      <div id="dr-spin"></div>
      <aside>${icon('dr-left', '↶', s('Draai links', 'Turn left'))}
        ${icon('dr-dice', '🎲', s('Verras me gratis', 'Free surprise'))}</aside>
      <aside>${icon('dr-right', '↷', s('Draai rechts', 'Turn right'))}
        ${icon('dr-heart', '♡', s('Favoriet', 'Favourite'))}</aside>
    </div>
    <div role="status" id="dr-title"></div>
  </section>
  <section class="dr-shelf">
    <nav>${sections.map(([sign, nl, en, key]) =>
    `<button id="tab-${key}"><span>${sign}</span>${s(nl, en)}</button>`).join('')}</nav>
    <div class="dr-tools"></div>
    <div class="dr-cards"></div>
    <footer>${icon('dr-undo', '↩', s('Stap terug', 'Undo'))}
      <button id="wear"></button>
      <button id="dr-free" hidden>${t('quest.free')}</button>
    </footer>
  </section>`, 'dress');
}

function choices(p, slot, look) {
  if (slot === 'looks') return outfits.map(({ name, look }) => ({ name: s(...name), look }));
  if (slot === 'saved') return favourites(p).map((text, i) => ({
    name: '♥ ' + (i + 1), look: decodeLook(text),
  }));
  return rack[slot].filter(it => fits(look.creature, slot, it)).map(it => ({
    name: caption(it), id: it.id,
    look: change({ ...base, creature: look.creature }, slot, it.id),
  }));
}

function shelf(root, p, slot, look, show) {
  const section = sections.find(row => row.includes(slot));
  for (const b of root.querySelectorAll('nav button')) b.ariaPressed = b.id === 'tab-' + section[3];
  const options = section.slice(3).filter(k => k !== 'fur' || fits(look.creature, k, rack.fur[1]));
  const tools = options.map(k => `<button id="part-${k}" aria-pressed="${k === slot}">${s(...names[k])}</button>`);
  const list = choices(p, slot, look);
  if (list.length > 3) tools.push(icon('dr-more', '↓', s('Meer zien', 'Show more')));
  if (slot !== 'creature') tools.push(`<button id="dr-clear">${slot === 'looks' || slot === 'saved'
    ? s('Alles uit', 'Clear') : s('Uit', 'Off')}</button>`);
  root.querySelector('.dr-tools').innerHTML = tools.join('');
  const el = root.querySelector('.dr-cards');
  el.innerHTML = list.map((row, i) => {
    const { total } = quote(p, row.look);
    const art = slot === 'trail' ? `<span class="dr-trail">${trailArt(TRAILS.find(it => it.id === row.id))}</span>` : '<canvas width="128" height="128"></canvas>';
    return `<button id="${slot}-${i}" data-index="${i}">${art}<b>${row.name}</b>
      ${total ? `<small>🍌${total}</small>` : ''}</button>`;
  }).join('') || `<p>${s('Tik op het hartje bij je dier om je outfit hier te bewaren.',
    'Tap the heart next to your animal to save an outfit here.')}</p>`;
  el.scrollTop = 0;
  const more = root.querySelector('#dr-more');
  el.onscroll = more ? () => {
    const end = el.scrollHeight - el.scrollTop - el.clientHeight < 2;
    more.textContent = end ? '↑' : '↓';
    more.ariaLabel = more.title = end ? s('Naar boven', 'Back to top') : s('Meer zien', 'Show more');
  } : null;
  if (more) {
    more.style.display = el.scrollHeight <= el.clientHeight ? 'none' : '';
    more.onclick = () => {
      const row = el.children[3].offsetTop - el.children[0].offsetTop;
      el.scrollTop = el.scrollHeight - el.scrollTop - el.clientHeight < 2 ? 0 : el.scrollTop + row;
    };
  }
  show.shelf([...el.querySelectorAll('canvas')].map((canvas, i) => ({
    canvas, look: list[i].look, rear: slot === 'back',
  })));
  return list;
}

function status(root, p, draft, list, slot, history, note) {
  const key = encodeLook(draft), { total } = quote(p, draft);
  const title = outfits.find(o => encodeLook(o.look) === key);
  const saved = favourites(p).includes(key);
  const get = selector => root.querySelector(selector);
  get('#dr-title').textContent = note || (title ? s(...title.name) : caption(item('creature', draft.creature)));
  get('#dr-heart').ariaPressed = saved;
  get('#dr-heart').textContent = saved ? '♥' : '♡';
  get('#dr-undo').disabled = history.length === 0;
  get('#dr-purse').textContent = '🍌 ' + p.bananas;
  const btn = get('#wear');
  const short = total - p.bananas;
  btn.disabled = !canSpend(p, total);
  btn.textContent = short > 0 ? s(`Nog 🍌${short} nodig`, 'Need 🍌{0} more', short) :
    total ? s('Koop & draag', 'Buy & wear') + '  🍌' + total : s('Op pad!', 'Go explore!') + '  ›';
  btn.classList.toggle('dr-buy', !!total);
  list.forEach((row, i) => {
    const selected = row.id ? row.id === draft[slot] : encodeLook(row.look) === key;
    get(`[data-index="${i}"]`).ariaPressed = selected;
  });
  return total;
}

// `start` is set for a new explorer: this is their last step before the game begins.
export function wardrobe(g, back, start) {
  const p = g.profile;
  const root = room();
  const history = [];
  const cards = root.querySelector('.dr-cards');
  const observer = new ResizeObserver(() => {
    const more = root.querySelector('#dr-more');
    if (more) {
      more.style.display = cards.scrollHeight <= cards.clientHeight ? 'none' : '';
      cards.onscroll?.();
    }
  });
  observer.observe(cards);
  // With large letters on a small screen one whole row of clothes stays in view.
  const fit = () => roomy(root, () => cards.clientHeight >= cards.firstElementChild.offsetHeight + 8);
  const size = () => root.clientWidth + '×' + root.clientHeight;
  let before = size();
  const turned = new ResizeObserver(() => {
    if (before === size()) return;
    before = size();
    open(slot);
  });
  turned.observe(root);
  const show = mirror(g, root.querySelector('#dr-spin'), () => { observer.disconnect(); turned.disconnect(); });
  let slot = start ? 'creature' : 'looks', draft = wearing(p), list, price;
  const message = (note = '') => {
    price = status(root, p, draft, list, slot, history, note);
    // Nobody is stuck with something too expensive: play for it, or take it off again.
    const short = !!start && price > p.bananas;
    root.querySelector('#dr-undo').classList.toggle('dr-way', short);
    root.querySelector('#dr-free').hidden = !short;
    if (short && !note) root.querySelector('#dr-title').textContent = s('Bananen verdien je door te spelen!', 'You earn bananas by playing!');
  };
  const failed = () => message(s('Opslaan lukt niet. Open het spel opnieuw.', 'Could not save. Reopen the game.'));
  function open(k) {
    slot = k;
    list = shelf(root, p, slot, draft, show);
    fit();
    message();
  }
  function preview(next, undo = false, forceFront = false) {
    if (!undo && encodeLook(next) !== encodeLook(draft)) {
      if (history.length >= 24) history.shift();
      history.push(draft);
    }
    const changed = next.creature !== draft.creature;
    draft = next;
    show.fit(next, !forceFront && slot === 'back' && next.back);
    if (changed && slot !== 'looks' && slot !== 'saved') {
      open(slot === 'fur' && !fits(next.creature, 'fur', rack.fur[1]) ? 'creature' : slot);
    } else message();
  }
  function leave(next) {
    show.dispose();
    next();
  }
  function heart() {
    if (price) return message(s('Koop eerst wat je aanhebt.', 'Buy these pieces to save this look.'));
    const saved = favourites(p);
    const removing = saved.includes(encodeLook(draft));
    if (saved.length >= limit && !removing) return message(s('Haal eerst een hartje weg.', 'Remove a heart first.'));
    if (!toggleHeart(p, draft, persistNow)) return failed();
    if (slot === 'saved') open(slot);
    message(removing ? s('Hartje weg', 'Heart removed') : s('Bewaard! ♥', 'Saved! ♥'));
    audio.sfx('sparkle');
  }
  function finish() {
    if (!wear(p, draft, price, persistNow)) return failed();
    audio.sfx(price ? 'chest' : 'sparkle');
    if (start) return leave(start);
    g.refreshHudCounts();
    g.avatar.refreshAvatar();
    leave(closeScreen);
  }
  root.onclick = e => {
    const b = e.target.closest('button');
    if (!b || b.disabled || !root.isConnected) return;
    if (b.id === 'atlas-close') return leave(back);
    if (activeProfile() !== p || p !== g.profile) return failed();
    if (b.id === 'wear') return finish();
    if (b.id === 'dr-free' && start) {
      preview({ ...base, creature: draft.creature }, false, true);
      return finish();
    }
    if (b.id === 'dr-heart') return heart();
    audio.sfx(b.id === 'dr-dice' ? 'sparkle' : 'click');
    if (b.id === 'dr-left' || b.id === 'dr-right') return show.twirl(b.id === 'dr-left' ? -Math.PI / 2 : Math.PI / 2);
    if (b.id === 'dr-undo') return preview(history.pop(), true);
    if (b.id === 'dr-dice') return preview(shuffle(p), false, true);
    if (b.id === 'dr-clear') return preview(slot === 'looks' || slot === 'saved'
      ? { ...base, creature: draft.creature } : change(draft, slot, base[slot]));
    if (b.id.startsWith('tab-') || b.id.startsWith('part-')) return open(b.id.split('-')[1]);
    const row = list[b.dataset.index];
    if (row) return preview(row.id ? change(draft, slot,
      draft[slot] === row.id && slot !== 'creature' ? base[slot] : row.id) : row.look);
  };
  show.fit(draft);
  open(slot);
  if (start) message(s(`Hoi ${explorerName(p)}! Welk dier ben jij?`, 'Hi {0}! Which animal are you?', explorerName(p)));
}
