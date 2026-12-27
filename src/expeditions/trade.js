export function trade({ g, s, t, n, euro, amount, pick, goal, plan, step, why, play }) {
  const shells = t('schelpen', 'shells');
  if (g === 6) {
    const rate = s ? 3 : 4, cash = pick(8, 12, 16, 20, 24, 28), coins = cash * rate / 2;
    const price = s ? 5 : 3;
    return play('ratio', [
      t(`Rin ruilt elke €2 voor ${rate} schelpen. Je hebt €${cash}.`, 'Rin trades every €2 for {0} shells. You have €{1}.', rate, cash),
      t(`Eén zeil kost ${price} schelpen.`, 'One sail costs {0} shells.', price),
    ], t('Hoeveel hele zeilen kun je kopen?', 'How many whole sails can you afford?'), [
      goal(t('Aantal zeilen', 'Number of sails'), t('Waarde in euro’s', 'Value in euros')),
      plan(t('Eerst omwisselen', 'First exchange'), `${cash} ÷ 2 × ${rate}`, `${cash} × 2 ÷ ${rate}`, t('Maak groepjes van twee euro.', 'Make pairs of euros.')),
      step(t('Na de ruil', 'After the trade'), `${cash / 2} × ${rate}`, coins, shells, t('Elk groepje levert evenveel op.', 'Each group brings the same amount.')),
      step(t('Hele zeilen', 'Whole sails'), `${coins} ÷ ${price} ↓`, Math.floor(coins / price), t('zeilen', 'sails'), t('Rond nooit naar boven. Je mag geen geld lenen.', 'Round down. You cannot borrow.')),
      why(t('Verdubbel het geld. Wat verdubbelt zeker?', 'Double your money. What always doubles?'), shells, t('Hele zeilen', 'Whole sails'), t('Je kunt schelpen overhouden.', 'There may be shells left.')),
    ], t('De vloot kiest het ruime sop!', 'The fleet sets sail!'));
  }
  if (g === 7) {
    const bag = pick(40, 80, 120, 160, 200, 240), pct = s ? 15 : 10, fee = s ? 350 : 200;
    const discount = bag * pct / 100, cost = (bag - discount) * 100 + fee;
    return play('ratio', [
      t(`Een kist fruit kost €${bag}. Rin krijgt ${pct}% korting op de kist.`, 'A fruit crate costs €{0}. Rin gets {1}% off the crate.', bag, pct),
      t(`Vervoer kost apart ${euro(fee)}. Rin verkoopt de kist voor €${bag + 8}.`, 'Delivery adds {0}. Rin sells it for €{1}.', euro(fee), bag + 8),
    ], t('Hoeveel winst maakt Rin?', 'How much profit does Rin make?'), [
      goal(t('Wat overblijft', 'Money left over'), t('Alleen de korting', 'Just the discount')),
      plan(t('Waarover gaat de korting?', 'What gets discounted?'), '€' + bag, euro(bag * 100 + fee), t('Let op het woord ‘apart’.', 'Notice that delivery is extra.')),
      step(t('Korting', 'Discount'), `${bag} × ${pct} ÷ 100`, discount, '€', t('Reken eerst 10% uit. De helft daarvan is 5%.', 'Find 10% first. Half of that is 5%.')),
      step(t('Totale kosten', 'Total cost'), `${bag} − ${discount} + ${n(fee / 100)}`, cost / 100, '€', t('Vergeet de boot niet.', 'Remember the boat.')),
      step(t('Winst', 'Profit'), `${bag + 8} − ${n(cost / 100)}`, bag + 8 - cost / 100, '€', t('Opbrengst min alle kosten.', 'Sales minus all costs.')),
      why(t('Als vervoer €1 meer kost…', 'If delivery costs €1 more…'), t('€1 minder winst', '€1 less profit'), t('€1 meer winst', '€1 more profit'), t('De verkoopprijs blijft gelijk.', 'The sale price stays the same.')),
    ], t('Met de winst koopt Rin fruit voor het feest.', 'Rin buys fruit for the festival with the profit.'));
  }
  const old = pick(80, 120, 160, 240, 280, 320), pct = s ? 25 : 10;
  const raised = old * (100 + pct) / 100, end = raised * (100 - pct) / 100;
  return play('ratio', [
    t(`Na ${pct}% prijsstijging kost een mast €${raised}.`, 'After a {0}% rise a mast costs €{1}.', pct, raised),
    t(`Vandaag gaat er ${pct}% van de nieuwe prijs af.`, 'Today the new price drops by {0}%.', pct),
  ], t('Wat betaal je vergeleken met de allereerste prijs?', 'What do you pay compared with the very first price?'), [
    goal(t('Verschil met de start', 'Difference from the start'), t('Alleen de korting', 'Discount alone')),
    plan(t('Nieuwe prijs in % van de start', 'Raised price as % of the start'), 100 + pct + '%', 100 - pct + '%', t('De oude prijs is 100%.', 'The original is 100%.')),
    step(t('Eerste prijs', 'Original price'), `${raised} ÷ ${100 + pct} × 100`, old, '€', t('Ga via 1%.', 'Work back via 1%.')),
    step(t('Prijs vandaag', 'Today’s price'), `${raised} × ${100 - pct} ÷ 100`, end, '€', t('Gebruik de hogere prijs voor de korting.', 'Discount the higher price.')),
    why(t('Waarom goedkoper?', 'Why is it cheaper?'), t('De korting gaat over meer geld.', 'The discount uses a larger base.'), t('De twee percentages vallen weg.', 'The two percentages cancel.'), t('Vergelijk de bedragen bij 100%.', 'Compare the two amounts used as 100%.')),
  ], t(`Je bespaart €${amount(old - end)}. De mast kan mee!`, 'You save €{0}. Take the mast aboard!', amount(old - end)));
}

export function restaurant({ g, s, t, n, amount, pick, goal, plan, step, why, play }) {
  const pizza = t('pizza’s', 'pizzas');
  if (g === 6) {
    const packs = pick(4, 6, 8, 10, 12, 14), grams = packs * (s ? 875 : 750);
    const part = s ? '3/8' : '1/4', extra = s ? 375 : 250;
    return play('number', [
      t(`Voor één bakronde gebruikt Olli 1/2 kg meel voor brood en ${part} kg voor pizza.`, 'One batch uses 1/2 kg of flour for bread and {0} kg for pizza.', part),
      t(`Er zijn ${packs} bakrondes. Een zak bevat 1 kg.`, 'There are {0} batches. A bag holds 1 kg.', packs),
    ], t('Hoeveel gram blijft er na aankoop van precies genoeg hele zakken over?', 'Buy just enough whole bags. How many grams are left?'), [
      goal(t('Meel dat overblijft', 'Unused flour'), t('Al het meel in het deeg', 'All flour in the dough')),
      plan(part + ' kg = ?', extra + ' g', (s ? 300 : 400) + ' g', t('Deel 1000 door de noemer en neem het juiste aantal delen.', 'Divide 1000 by the denominator and count the parts.')),
      step(t('Eén bakronde', 'One batch'), `500 + ${extra}`, 500 + extra, 'g', t('Een halve kilo is 500 gram.', 'Half a kilo is 500 grams.')),
      step(t('Totaal nodig', 'Total needed'), `${packs} × ${500 + extra}`, grams, 'g', t('Gebruik alle bakrondes.', 'Include every batch.')),
      step(t('Over', 'Flour left'), `${Math.ceil(grams / 1000) * 1000} − ${grams}`, Math.ceil(grams / 1000) * 1000 - grams, 'g', t('Vul aan tot een hele kilo. Precies genoeg? Vul 0 in.', 'Count up to whole kilos. Exactly enough? Enter 0.')),
      why(t('Waarom eerst naar gram?', 'Why convert to grams?'), t('Dan tel ik gelijke eenheden op.', 'Then I add equal units.'), t('Dan tel ik de noemers op.', 'Then I add denominators.'), t('Eén gram is steeds even zwaar.', 'A gram always has the same mass.')),
    ], t('De voorraad klopt. De oven kan aan!', 'Stock checked. Fire up the oven!'));
  }
  if (g === 7) {
    const diners = pick(15, 21, 33, 39, 27, 45), unit = s ? 45 : 50, tin = s ? 350 : 250, sauce = diners * unit;
    return play('ratio', [
      t(`Voor 4 gasten is ${4 * unit} ml saus nodig. Er komen ${diners} gasten.`, '4 guests need {0} ml of sauce. {1} guests are coming.', 4 * unit, diners),
      t(`In één blik zit ${tin} ml. Er is nog 100 ml over.`, 'A tin holds {0} ml. There are 100 ml left in the kitchen.', tin),
    ], t('Hoeveel blikken moet Olli openen?', 'How many tins should Olli open?'), [
      goal(t('Extra blikken', 'Extra tins'), t('Saus per gast', 'Sauce per guest')),
      plan(t('Eén gast', 'One guest'), `${4 * unit} ÷ 4`, `${4 * unit} × 4`, t('Vier gasten delen de saus.', 'Four guests share the sauce.')),
      step(t('Saus voor iedereen', 'Sauce for everyone'), `${diners} × ${unit}`, sauce, 'ml', t('Gebruik de hoeveelheid per persoon.', 'Use the amount per guest.')),
      step(t('Nog nodig', 'Still needed'), `${sauce} − 100`, sauce - 100, 'ml', t('Gebruik de voorraad eerst.', 'Use the supply first.')),
      step(t('Blikken', 'Tins'), `${sauce - 100} ÷ ${tin} ↑`, Math.ceil((sauce - 100) / tin), t('blikken', 'tins'), t('Een rest vraagt om een extra blik.', 'Any remainder needs another tin.')),
      why(t('Dubbel zoveel gasten. Wat verdubbelt zeker?', 'Twice as many guests. What always doubles?'), t('Totale saus', 'Total sauce'), t('Nieuwe blikken', 'New tins'), t('De voorraad blijft 100 ml.', 'The supply stays at 100 ml.')),
    ], t('Iedere gast krijgt genoeg saus!', 'Enough sauce for everyone!'));
  }
  const guests = pick(120, 104, 136, 152, 88, 168);
  const diners = guests * 3 / 4, slices = diners * 3, pies = Math.ceil(slices / 8);
  const cost = pies * 4.5, budget = 160, fixed = s ? 18 : 0;
  const lines = [
    t(`Van de ${guests} gasten eet 75% pizza. Elk van hen krijgt 3 punten.`, '75% of {0} guests eat pizza. Each of them gets 3 slices.', guests),
    t('Eén pizza kost €4,50 en heeft 8 punten.', 'One pizza costs €4.50 and has 8 slices.'),
    s ? t('De kraam kost €18. Een verkochte punt brengt €1 op.', 'The stall costs €18. A slice sells for €1.')
      : t('Het budget is €160.', 'The budget is €160.'),
  ];
  const fits = cost <= budget;
  return play('number', lines, s ? t('Hoeveel punten moet Olli minstens verkopen om alle kosten te dekken?', 'How many slices must Olli sell to cover all costs?')
    : t('Is er genoeg geld? Hoeveel is er over of tekort?', 'Is there enough money? How much is left or missing?'), [
    goal(s ? t('Minimale verkoop', 'Minimum sales') : t('Verschil in euro’s', 'Difference in euros'), t('Alleen het aantal eters', 'Only the diners')),
    plan(t('Aantal pizza-eters', 'Pizza eaters'), `${guests} ÷ 4 × 3`, `${guests} ÷ 3 × 4`, t('75% is driekwart.', '75% is three quarters.')),
    step(t('Hoeveel eters?', 'How many diners?'), `${guests} × 0${t(',', '.')}75`, diners, t('eters', 'diners'), t('Neem 3 van de 4 gelijke delen.', 'Take 3 of 4 equal groups.')),
    step(t('Punten nodig', 'Slices needed'), `${diners} × 3`, slices, t('punten', 'slices'), t('Elke eter krijgt er drie.', 'Three per diner.')),
    step(t('Hele pizza’s', 'Whole pizzas'), `${slices} ÷ 8 ↑`, pies, pizza, t('Ook voor de laatste punten heb je een hele pizza nodig.', 'Round up for the last slices.')),
    step(t('Alle kosten', 'Total costs'), `${pies} × ${n(4.5)}${s ? ' + 18' : ''}`, cost + fixed, '€', t('Reken eerst de pizza’s uit.', 'Start with the pizzas.')),
    s ? step(t('Minimale verkoop', 'Minimum sales'), `${n(cost + fixed)} ÷ 1 ↑`, Math.ceil(cost + fixed), t('punten', 'slices'), t('Verkoop hele punten voor €1 per stuk.', 'Sell whole slices at €1 each.'))
      : step(t('Verschil', 'Difference'), `${n(Math.max(cost, budget))} − ${n(Math.min(cost, budget))}`, Math.abs(budget - cost), '€', t('Grootste bedrag min kleinste.', 'Larger amount minus smaller.')),
    why(s ? t('Waarom telt de kraam mee?', 'Why include the stall?') : t('Past het in het budget?', 'Within budget?'),
      s ? t('Ook die moet betaald worden.', 'It must be paid for too.') : fits ? t('Ja, er blijft geld over.', 'Yes, money left.') : t('Nee, geld tekort.', 'No, money short.'),
      s ? t('Je betaalt per gast voor de kraam.', 'The stall price is per guest.') : fits ? t('Nee, geld tekort.', 'No, money short.') : t('Ja, er blijft geld over.', 'Yes, money left.'),
      t('Vergelijk alle kosten met wat je hebt.', 'Compare all costs with the money available.')),
  ], s ? t(`Vanaf ${Math.ceil(cost + fixed)} punten is alles betaald!`, 'Selling {0} slices covers everything!', Math.ceil(cost + fixed))
    : t(`${pies} pizza’s. €${amount(Math.abs(budget - cost))} ${fits ? 'over' : 'tekort'}.`, '{0} pizzas. €{1} {2}.', pies, amount(Math.abs(budget - cost)), fits ? t('over', 'remaining') : t('tekort', 'short')));
}
