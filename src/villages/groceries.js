import { Rng } from '../rng.js';
import { spread } from '../math/spread.js';
import { dealRound } from '../math/trail.js';

export const goods = ['🍎', '🥛', '🍞'];
const line = (en, nl) => ({ en, nl });
export const grocerLines = {
  runShop: line('Run the supermarket', 'Run de supermarkt'),
  chooseStock: line('Help Rin! Pick what to sell today. Each buyer wants one. Give extras to the village.', 'Help Rin! Wat verkoop je vandaag? Elke klant wil er één. Geef de rest aan het dorp.'),
  buyers: line('Buyers: {n} × {price}', 'Klanten: {n} × {price}'),
  loss: line('Loss', 'Verlies'),
  compareBuy: line('Buy {n} instead → {cash} in the till', 'Koop er {n} → {cash} in de kas'),
  stockHelp: line('Compare stock and buyers. Pick the smaller number or the one they share.', 'Vergelijk voorraad en klanten. Kies het kleinste getal of het getal dat gelijk is.'),
  stockCount: line('{shop} · {item}. How many will you buy?', '{shop} · {item}. Hoeveel koop je in?'),
  tradeCount: line('Sold {sold} · Gave away {gift}', 'Verkocht {sold} · Weggegeven {gift}'),
  howSold: line('How many can you sell?', 'Hoeveel kun je verkopen?'),
  howSales: line('How much do buyers pay in all?', 'Hoeveel betalen de klanten samen?'),
  howTill: line('How much is in the till now?', 'Hoeveel zit er nu in de kassa?'),
  shops: line('Shops', 'Winkels'),
  shopStreet: line('Shop with Rin, bake bread or make pizza with Olli?', 'Boodschappen doen met Rin, brood bakken of pizza maken met Olli?'),
  supermarket: line('Supermarket', 'Supermarkt'),
  till: line('Till', 'Kassa'),
  receipt: line('Receipt', 'Bonnetje'),
  good0: line('apple', 'appel'),
  good1: line('milk', 'melk'),
  good2: line('bread', 'brood'),
  packList: line('For the picnic, get {list}. Tap an item for each one you need.', 'Haal voor de picknick {list}. Tik voor elk stuk één keer.'),
  bagCount: line('{item} in your basket, {n}', '{item} in je mandje, {n}'),
  bagMore: line('Look on the list. Add one more {item}.', 'Kijk op het lijstje. Pak nog één keer {item}.'),
  bagLess: line('Too much {item}. Use Undo to take the last item out.', 'Te veel {item}. Met Terug haal je het laatste eruit.'),
  bagReady: line('The basket matches! Go to the till.', 'Het klopt! Ga naar de kassa.'),
  tillTotal: line('Rin scans your basket. How much does it cost altogether?', 'Rin scant je boodschappen. Hoeveel kost alles samen?'),
  tillBack: line('It costs {cost}. You give Rin {paid}. How much change do you get?', 'Het kost {cost}. Je geeft Rin {paid}. Hoeveel krijg je terug?'),
  tillPlus: line('Start with {part}. Add {more}.', 'Begin met {part}. Tel er {more} bij.'),
  tillUp: line('Count up from {cost} to {paid}. Count the cents first.', 'Tel van {cost} naar {paid}. Tel eerst de centen.'),
  picnicPaid: line('Paid {cost}. Dot has packed the picnic!', 'Je betaalde {cost}. Dot heeft de picknick ingepakt!'),
  picnicBack: line('You gave {paid}. Rin returns {back}. Time for the picnic!', 'Je gaf {paid}. Rin geeft {back} terug. Tijd voor de picknick!'),
};

// Unordered lists of two different goods. Prices, tender and change are
// integer cents. The till never touches an explorer's or a shop's coins.
export function shoppingRound(profile, base) {
  return dealRound(profile, 'groceries', 0, base, (level, turn) => {
    const rng = new Rng(`groceries:${level}:${turn}`);
    const unit = [100, 50, 25][level];
    const prices = rng.shuffle(level === 0 ? [100, 200, 300] : level === 1 ? [100, 150, 250] : [75, 125, 225]);
    const need = rng.shuffle([0, rng.int(1, 2), rng.int(1, 3)]);
    const cost = need.reduce((sum, n, i) => sum + n * prices[i], 0);
    const paid = level === 2 ? [500, 1000, 2000].find(n => n > cost) : cost;
    const answer = level === 2 ? paid - cost : cost;
    const options = spread(rng, answer, { step: unit, least: 1 });
    return { level, prices, need, cost, paid, answer, options, bag: [], count: [0, 0, 0] };
  }, b => [b.need, b.prices.map((n, i) => b.need[i] * n), b.paid]);
}

export function adjustment(b) {
  const extra = b.count.findIndex((n, i) => n > b.need[i]);
  if (extra >= 0) return { action: 'undo', i: extra };
  const i = b.count.findIndex((n, j) => n < b.need[j]);
  return { action: i < 0 ? 'check' : 'pick' + i, i };
}

export function pack(b, action) {
  if (action === 'undo' && b.bag.length) b.count[b.bag.pop()]--;
  if (/^pick[012]$/.test(action)) {
    const i = Number(action.at(-1));
    if (b.count[i] < 3) { b.bag.push(i); b.count[i]++; }
  }
}
