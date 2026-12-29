// @vitest-environment happy-dom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createProfile } from '../src/state.js';
import { closeScreen } from '../src/screens/core.js';
import { chapters, kites, stall, stamp, roof, juice, baskets, bill, press, loft, unlocked } from '../src/atlas/kite-cases.js';
import { contract } from '../src/atlas/credit.js';
import { kiteShop } from '../src/atlas/kites.js';
import { estate } from '../src/atlas/estate.js';
import { gardenPrize } from '../src/atlas/grove.js';
import { budget } from '../src/atlas/rainy-plan.js';

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '<div id="hud"></div><div id="screens"></div>';
});
afterEach(() => { closeScreen(); localStorage.clear(); vi.useRealTimers(); });

test('one gift out of four kites reconciles supplies, sales, cash, profit and next batch', () => {
  const sheets = 4, gift = 1, sold = sheets - gift, cost = 4, sales = sold * 3;
  const start = 6, after = start - cost, profit = sales - cost, cash = after + sales;
  assert.equal(cash, start + profit);
  assert.deepEqual(kites.cases.map(row => row[3]), ['scissors', String(sheets), String(sold), 'scissors']);
  assert.deepEqual(stall.cases.map(row => row[3]), [after, sales, profit, cash, cash - cost].map(String));
});

test('one slow fair delays payback, the second leaves the reserve intact and the shelter funded', () => {
  const reserve = 4, free = 11 - reserve, cost = 4, net = 2, expected = 3, rain = 1, later = 2;
  const after = free - cost, recovered = rain * net, final = after + recovered + later * net;
  assert(recovered < cost && final > free);
  assert.deepEqual(stamp.cases.map(row => row[3]), [
    after, cost / net, expected * net - cost, cost - recovered, final,
  ].map(String));
  const tax = 2, collected = 4 * tax, left = collected - 5 - 2, bench = 3;
  assert.deepEqual(roof.cases.map(row => row[3]), [final - tax, collected, left, bench - left, 'all'].map(String));
  assert.equal(final - tax + reserve, 11);
});

test('a shared juice press permits independent prices and a discount shifts only the fee', () => {
  const alone = 5, shared = 3, discount = 2, paid = shared - discount;
  const household = 10, town = 4;
  assert.deepEqual(juice.cases.map(row => row[3]), [
    alone - shared, 'no', 'apart', 'open', paid, household - paid, town + paid, 'less',
  ].map(String));
  assert.equal((household - paid) - (household - shared), discount);
  assert.equal((town + shared) - (town + paid), discount);
  for (const fee of [shared,paid]) assert.equal(household - fee + town + fee,14);
});

test('a bulk discount can exceed a budget or waste food despite saving per item', () => {
  const budget = 10, pair = 6, six = 12, rolls = [6, 8];
  assert(pair <= budget && budget < six);
  assert(pair / 2 > six / 6 && 3 * pair > six);
  assert(rolls[0] / 2 > rolls[1] / 4 && rolls[0] < rolls[1]);
  assert.deepEqual(baskets.cases.map(row => row[3]), [
    'small', budget - pair, 6 - 2, pair / 2, six / 6, 'big', 3 * pair - six, 'two',
  ].map(String));
});

test('the same bill can be right or wrong depending on the bag, and the change includes the refund', () => {
  const apple = 2, roll = 3, charged = apple + roll + apple;
  const juice = 4, banana = 1, paid = 12;
  const firstChange = paid - (juice + banana + juice);
  assert.equal(charged, 7);
  assert.equal(firstChange + juice, paid - juice - banana);
  assert.deepEqual(bill.cases.map(row => row[3]), [
    'apple', String(apple + roll), String(charged - apple - roll),
    charged === 2 * apple + roll ? 'yes' : 'no', String(juice), String(firstChange + juice),
  ]);
});

test('the printer discount and interest use different bases and the deposit counts once', () => {
  const list = 40, discount = list * .25, price = list - discount, down = 10;
  const loan = contract(price, down, (price - down) * .1, 2);
  assert.deepEqual(loan.payments,[11,11]);
  assert.deepEqual(press.cases.map(row => row[3]), [
    discount, price, loan.borrowed, loan.interest, loan.total, loan.cost, loan.payments[0] - 9, 'wait', 'check',
  ].map(String));
});

test('the workshop compares the same loan, principal, equity and a fall in value', () => {
  const short = contract(20,8,2,2), long = contract(20,8,4,4);
  assert.deepEqual(short.payments,[7,7]);
  assert.deepEqual(long.payments,[4,4,4,4]);
  assert.equal(short.borrowed,long.borrowed);
  assert(short.cost < long.cost && short.payments[0] > 5 && long.payments[0] <= 5);
  const repaid = long.payments[0] - long.interest / long.months;
  const debt = long.borrowed - repaid;
  assert.deepEqual(loft.cases.map(row => row[3]), [
    long.borrowed, 'short', 'long', repaid, debt, long.price - debt, 17 - debt, 'shop',
  ].map(String));
});

test('each case remembers its first response, with atomic recovery and no cross-story rewards', () => {
  vi.useFakeTimers();
  const fares = { equal: { first:'match', answer:'alone', helped:true } };
  const p = { flags: { fares }, bananas: 10 };
  const pay = vi.fn(gardenPrize);
  for (const [n,[lesson]] of chapters.entries()) {
    if (lesson === press) {
      assert(!unlocked(p,n));
      p.curriculum = { groep:8 };
      assert(!unlocked(p,n));
      p.flags.trailer = { route:'save', storm:false, helped:false };
    }
    if (lesson === loft) {
      assert(!unlocked(p,n));
      p.flags.mortgage = { borrow:true, slow:true, helped:false };
      assert(!unlocked(p,n));
      p.flags.mortgage = { borrow:false, slow:true, helped:true };
    }
    assert(unlocked(p,n));
    assert.equal(unlocked(p,n+1),lesson === roof || lesson === juice || lesson === baskets || lesson === bill || lesson === loft);
    const { id, cases, start, answer } = lesson;
    assert.equal(start(p).index, 0);
    for (const [i,[key,a,b,right]] of cases.entries()) {
      const wrong = a === right ? b : a;
      const game = start(p);
      const old = structuredClone(p);
      assert(!answer(p, game, key, 'bad', () => true, pay));
      assert(!answer(p, game, key, 'hint', () => false, pay));
      assert.deepEqual(p, old);
      assert(answer(p, game, key, i % 2 ? wrong : 'hint', () => true, pay));
      assert.equal(start(p).hint, true);
      const prev = structuredClone(p);
      assert(!answer(p, game, key, right, () => false, () => null));
      assert.deepEqual(p, prev);
      assert(answer(p, start(p), key, right, () => true, pay));
      assert.deepEqual(p.flags[id][key], { first:i % 2 ? wrong : right, helped:true, answer:right });
      assert(!answer(p, game, key, right, () => true, pay));
    }
    assert.equal(pay.mock.calls.length, n + 1);
    const saved = structuredClone(p);
    for (const day of ['2031-02-26','2026-02-23']) {
      vi.setSystemTime(new Date(day));
      const game = start(p);
      for (const [key,,,right] of cases) assert(answer(p, game, key, right, () => false, pay));
      assert.deepEqual(p, saved);
    }
    assert.equal(p.flags.fares, fares);
  }
  assert.equal(p.bananas, 10 + 2 * chapters.length);
});

const tap = (...ids) => ids.forEach(id => document.getElementById(id).click());
const chapter = target => chapters.findIndex(([lesson]) => lesson === target);

test('herbs record a first answer and make the sprig available only to the gardener who finished', () => {
  const p = createProfile('Explorer'), before = p.bananas;
  const g = { profile:p, refreshHudCounts:vi.fn() };
  estate(g, 'home', closeScreen);
  tap('herbs', 'kt-label-cinnamon', 'kt-label-mint', 'kt-bark-wood', 'kt-custom-use', 'kt-study-unsure', 'kt-share-ask');
  assert(!p.groveLand?.peppermint);
  tap('kt-wild-leave');
  assert.equal(p.flags.herbs.label.first, 'cinnamon');
  assert.equal(p.groveLand.peppermint, true);
  assert.equal(p.bananas, before + 2);
  assert.equal(p.groveLand.water, 1);
  const sibling = createProfile('Sibling');
  tap('kt-again');
  assert(!sibling.flags.herbs && !sibling.groveLand?.peppermint);
});

test('a new explorer can tap the pictured baskets without a credit or juice prerequisite', () => {
  const p = createProfile('Explorer');
  estate({ profile:p }, 'home', closeScreen);
  tap('baskets');
  document.querySelector('#kt-pair-small svg').dispatchEvent(new MouseEvent('click', { bubbles:true }));
  assert.equal(p.flags.baskets.pair.answer,'small');
  const sibling = createProfile('Sibling');
  tap('kt-left-4');
  assert(!sibling.flags.baskets && !p.flags.baskets.left);
  assert(!p.flags.juice && !unlocked(p,chapter(press)));
});

test('juice day needs no placement, separates sibling responses and does not unlock credit', () => {
  const p = createProfile('Explorer'), before = p.bananas;
  const g = { profile:p, refreshHudCounts:vi.fn() };
  estate(g, 'home', closeScreen);
  tap('juice','kt-saving-2','kt-pact-yes');
  const other = createProfile('Sibling');
  tap('kt-pact-no');
  assert(!other.flags.juice && !p.flags.juice.pact.answer);
  assert.equal(p.flags.juice.pact.first,'yes');
  assert.equal(p.bananas,before);
  assert(!unlocked(p,chapter(press)));
  assert(!document.querySelector('.at-card'));
});

test('the workshop is independent of the printer and rechecks school and explorer', () => {
  const p = createProfile('Explorer'), before = p.bananas;
  const g = { profile:p, refreshHudCounts:vi.fn() };
  p.curriculum = { groep:8 };
  p.flags.trailer = { route:'save', storm:false, helped:true };
  p.flags.mortgage = { borrow:true, slow:false };
  estate(g, 'home', closeScreen);
  assert(!document.getElementById('kite-loft'));
  p.flags.mortgage.helped = false;
  estate(g, 'home', closeScreen);
  tap('kite-loft','kt-start-12');
  p.curriculum = { groep:3 };
  tap('kt-term-short');
  assert(!document.querySelector('.at-card'));
  assert(!p.flags.loft.term);
  p.curriculum = { groep:7 };
  kiteShop(g, closeScreen, chapter(loft));
  const other = createProfile('Sibling');
  tap('kt-term-short');
  assert(!other.flags.loft && !p.flags.loft.term && !p.flags.press);
  assert.equal(p.bananas,before);
});

test('the printer requires an older stage and completed trailer even after a screen opens', () => {
  const p = createProfile('Explorer'), before = p.bananas;
  const g = { profile:p, refreshHudCounts:vi.fn() };
  p.curriculum = { groep:8 };
  p.flags.trailer = { route:'short', storm:true, helped:false };
  kiteShop(g, closeScreen, chapter(press));
  assert(!document.querySelector('.at-card'));
  p.flags.trailer = { route:'save', storm:false, helped:true };
  estate(g, 'home', closeScreen);
  tap('kite-press','kt-discount-10');
  p.curriculum = { groep:4 };
  tap('kt-price-30');
  assert(!document.querySelector('.at-card'));
  assert.equal(p.bananas,before);
  assert(!p.flags.press.price);
  estate(g, 'home', closeScreen);
  assert(!document.getElementById('kite-press'));
  p.curriculum = { groep:8 };
  kiteShop(g, closeScreen, chapter(press));
  const other = createProfile('Sibling');
  tap('kt-price-30');
  assert(!other.flags.press && !p.flags.press.price);
  assert(!document.querySelector('.at-card'));
});

test('a child without school placement can finish the making story and leave the stall for later', () => {
  const p = createProfile('Explorer'), before = p.bananas;
  const g = { profile:p, refreshHudCounts:vi.fn() };
  kiteShop(g, closeScreen, 1);
  assert(!document.querySelector('.at-card'));
  estate(g, 'home', closeScreen);
  assert(!document.getElementById('kite-stall'));
  tap('kites','kt-tools-scissors','kt-make-4','kt-give-3','kt-keep-scissors','kt-exit');
  assert.equal(p.bananas, before + 2);
  assert(!p.flags.stall);
  tap('kite-stall','kt-spend-2','kt-sales-9','kt-profit-5','kt-cash-11');
  const sibling = createProfile('Sibling'), other = sibling.bananas;
  tap('kt-reserve-7');
  assert.equal(p.bananas, before + 2);
  assert.equal(sibling.bananas, other);
  assert(!sibling.flags.stall && !p.flags.stall.reserve);
  assert(!document.querySelector('.at-card'));
});

test('every split conserves the allowance and pays the repair only from spare coins', () => {
  for (const [key,drum,total,need,goal,repair] of [
    ['pack',false,12,3,4,4], ['pack',true,12,3,5,4], ['trip',false,10,4,3,3],
  ]) {
    for (let now = 0; now <= total; now++) for (let later = 0; later <= total - now; later++) {
      const b = budget(key,{ now,later,drum });
      assert.deepEqual(b.amounts,[now,later,total - now - later]);
      assert.equal(b.total,total);
      assert.equal(b.fits,now >= need && later >= goal && total - now - later >= repair);
    }
    for (const now of [-1,0.5,NaN,'4',total,null]) {
      assert.deepEqual(budget(key,{ now,later:1 }).amounts,[0,0,total]);
    }
  }
});

test('a full collection earns one Starflower, even after changing goals and trying again', () => {
  const p = createProfile('Explorer'), before = p.bananas;
  p.groveLand = { seedTypes:255, starSeeds:2, water:4 };
  const g = { profile:p, refreshHudCounts:vi.fn() };
  estate(g, 'home', closeScreen);
  const split = (now,later) => tap(...Array(now).fill('kt-needUp'),...Array(later).fill('kt-goalUp'),'kt-check');
  tap('rainy','kt-needDown','kt-drum');
  split(3,4);
  assert(!p.flags.rainy.pack.answer);
  tap('kt-kite','kt-check','kt-next','kt-hint');
  split(4,3);
  assert.deepEqual(p.flags.rainy.pack.firstPlan,{ now:3,later:4,drum:true });
  assert.equal(p.flags.rainy.pack.plan.drum,false);
  assert(p.flags.rainy.trip.helped);
  assert.equal(p.groveLand.starSeeds,3);
  assert.equal(p.groveLand.water,5);
  assert.equal(p.bananas,before + 2);
  assert.match(document.querySelectorAll('.at-receipt')[1].textContent,/🌱\s\+1/);
  const saved = structuredClone(p.flags.rainy);
  tap('kt-again','kt-drum');
  split(3,5);
  tap('kt-next');
  split(4,3);
  assert.deepEqual(p.flags.rainy,saved);
  assert.equal(g.refreshHudCounts.mock.calls.length,1);
  assert.equal(p.groveLand.starSeeds,3);
  assert.equal(p.bananas,before + 2);
});

test('a stale budget cannot pay a sibling and editing alone awards nothing', () => {
  const p = createProfile('Explorer'), g = { profile:p };
  estate(g,'home',closeScreen);
  tap('rainy','kt-goalUp','kt-needUp');
  assert(!p.flags.rainy);
  const other = createProfile('Sibling');
  tap('kt-check');
  assert(!other.flags.rainy && !p.flags.rainy);
  assert(!document.querySelector('.at-card'));
});
