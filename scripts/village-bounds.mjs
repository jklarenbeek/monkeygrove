import { shoppingRound } from '../src/villages/groceries.js';
import { counterRound } from '../src/villages/counter.js';

// These helpers run inside the Vite test page.
export function checkShops(v, check) {
  v.show('shops');
  check('shops');
  for (const level of [0, 1, 2]) {
    const { value, attempt } = counterRound({}, level);
    v.basket = value;
    v.attempt = attempt;
    v.show('counter');
    check('counter');
    v.act('help');
    check('counter help');
    v.act('source1');
    check('counter purchase');
    v.act('stock3');
    check('counter till ' + level);
    v.missed = true;
    v.refresh();
    check('counter retry ' + level);
    showPrize(v, 'receipt');
    check('counter receipt');
    v.basket = shoppingRound({}, level).value;
    for (const mode of ['basket', 'till', 'receipt']) {
      if (mode === 'receipt') showPrize(v, mode);
      else v.show(mode);
      check(mode + level);
      v.help = true;
      v.refresh();
      check(mode + level + ' help');
    }
  }
}

export function checkBounds(v, label, errors) {
  const el = v.root;
  const buttons = [...el.querySelectorAll('button')];
  function fail(reason) { errors.push([v.lang, label, reason].join(' ')); }
  for (const button of buttons) {
    const r = button.getBoundingClientRect();
    if (r.width < 47.99 || r.height < 47.99 || r.left < 0 || r.top < 0 ||
      r.bottom > innerHeight || r.right > innerWidth || button.scrollWidth > button.clientWidth + 1) {
      fail(button.dataset.do + ' bounds ' + [r.x, r.y, r.width, r.height].map(Math.round));
    }
    if (!button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) fail(button.dataset.do + ' covered');
    if (!button.getAttribute('aria-label')) fail(button.dataset.do + ' missing label');
  }
  const rect = (sel) => el.querySelector(sel)?.getBoundingClientRect();
  const header = rect('header'), bottom = rect('footer');
  const cue = rect('.v-cue');
  for (const button of cue ? el.querySelectorAll('nav button') : []) {
    const r = button.getBoundingClientRect();
    if (r.right > cue.left + 1 && r.left < cue.right - 1 && r.bottom > cue.top + 1 && r.top < cue.bottom - 1) fail(button.dataset.do + ' under the question');
  }
  for (const sel of ['.v-bars', '.v-sky > div', '.v-tag', '.v-ring', '.v-beacon', '.v-chart', '.v-clock']) {
    const r = rect(sel);
    if (r && (r.top < header.bottom - 1 || (r.right > bottom.left && r.bottom > bottom.top + 1))) fail(sel + ' overlap');
  }
  // Two buttons in one row never lie on top of each other.
  const row = [...el.querySelectorAll('footer button')].map(b => [b.dataset.do, b.getBoundingClientRect()]);
  for (const [i, [one, r]] of row.entries()) for (const [two, q] of row.slice(i + 1)) {
    if (r.right > q.left + 1 && r.left < q.right - 1 && r.bottom > q.top + 1 && r.top < q.bottom - 1) fail(one + ' on ' + two);
  }
  if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) fail('scroll');
}

export function showPrize(v, mode) {
  v.prize = { bananas: 2, seed: 8, water: 1 };
  v.show(mode);
}

export function checkTownGame(v, town, check) {
  v.start('game');
  v.act('help');
  check(town.id + ' help');
  v.result = v.say('matched');
  v.first = true;
  v.pendingPost = v.post;
  v.show('won');
  check(town.id + ' reward retry');
  v.pendingPost = null;
  showPrize(v, 'won');
  check(town.id + ' won');
}

export function checkMoon(v, mission, signals, check) {
  v.show('moon');
  check('bay');
  for (const id of signals) for (const base of [0, 1, 2]) {
    const seen = new Set();
    for (let i = 0; i < 10; i++) {
      const b = mission({ trail: { [id]: { level: base, round: i, recent: [] } } }, id, base).value;
      if (seen.has(b.size)) continue;
      seen.add(b.size);
      v.activity = id;
      v.signal = b;
      v.show('signal');
      for (const help of [false, true]) {
        v.help = help;
        v.refresh();
        check(id + base + '-' + b.size + '-' + help);
      }
    }
  }
  showPrize(v, 'discovery');
  check('discovery');
  v.show('map');
  v.town = null;
}

export function checkDaily(v, dailyRound, invitation, check) {
  const saved = v.game.clock.today;
  try {
    for (const season of ['spring', 'summer', 'autumn', 'winter']) {
      const now = { ...saved, season, phase: 'dusk' };
      v.game.clock.today = now;
      v.show('today');
      for (let chapter = 0; chapter < 3; chapter++) {
        v.visit.chapter = chapter;
        v.refresh();
        check(season + chapter);
      }
      for (const level of [0, 1, 2]) {
        const { value, attempt } = dailyRound({}, invitation({}, now), level);
        v.task = value;
        v.attempt = attempt;
        v.show('task');
        check(season + '-play-' + level);
        v.act('help');
        check(season + '-help-' + level);
      }
      v.newStar = true;
      showPrize(v, 'gift');
      check(season + '-guest');
      v.newStar = false;
      v.prize = { bananas: 2, seed: null, water: 0 };
      v.refresh();
      check(season + '-repeat');
    }
  } finally {
    v.game.clock.today = saved;
    v.show('map');
  }
}
