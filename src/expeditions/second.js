// Return trips use different stories, operations and representations.
// The child has to transfer a strategy, rather than memorise a number.
function architect({ g, s, t, pick, goal, plan, step, why, play }) {
  const edge = (g - 5) * pick(3, 5, 6, 4), faces = s ? 5 : 6;
  return play('measure', [
    t(`Pip vouwt een lampion in de vorm van een kubus. Elke ribbe is ${edge} cm.`, 'Pip folds a cube lantern. Each edge is {0} cm.', edge),
    s ? t('De bovenkant blijft open.', 'Leave the top open.') : t('Alle vlakken zijn van papier.', 'All faces are paper.'),
  ], t('Hoeveel cm² papier zonder plakrandjes?', 'How many cm² of paper without tabs?'), [
    goal(t('Papier aan de buitenkant', 'Paper on the outside'), t('Inhoud van de lampion', 'Volume inside')),
    plan(t('Welke bouwplaat past?', 'Which net fits?'), s ? 'B' : 'A', s ? 'A' : 'B', t('Vouw de vier zijden omhoog. Tel bodem en eventueel deksel mee.', 'Fold up four sides. Count the base and any lid.')),
    step(t('Eén vierkant', 'One square'), `${edge} × ${edge}`, edge ** 2, 'cm²', t('Lengte maal breedte.', 'Length times width.')),
    step(t('Alle papier', 'Total paper'), `${faces} × ${edge ** 2}`, faces * edge ** 2, 'cm²', t('Tel de vierkanten van je bouwplaat.', 'Count the squares in your net.')),
    why(t('Twee keer zo lange ribben?', 'Double each edge?'), t('Vier keer zoveel papier', 'Four times the paper'), t('Acht keer zoveel papier', 'Eight times the paper'), t('Elk vierkant wordt langer én breder.', 'Each square grows in two directions.')),
  ], t('Het licht schijnt door het papier.', 'Light shines through the paper.'), { type: 'nets' });
}

function trade({ g, s, t, n, pick, goal, plan, step, why, play }) {
  const packs = g === 6 ? 3 : g === 7 ? 6 : 12;
  const price = pick(2, 4, 7, 5) * packs + (s ? packs / 3 * 2 : packs / 3);
  const per = price / packs;
  return play('ratio', [
    t(`${packs} schepen delen €${price} havengeld. Het scherm van Rin toont ${n(Math.floor(per * 1000) / 1000)}… per schip.`,
      '{0} ships share €{1} in port fees. Rin’s display shows {2}… per ship.', packs, price, n(Math.floor(per * 1000) / 1000)),
  ], t('Hoe verdeel je het bedrag zo eerlijk mogelijk in centen?', 'How do you split the fee as fairly as possible in cents?'), [
    goal(t('Samen precies de rekening', 'Exactly the bill in total'), t('Alleen een schatting', 'An estimate only')),
    plan(t('Welke deelsom?', 'Which division?'), `${price} ÷ ${packs}`, `${packs} ÷ ${price}`, t('Verdeel het geld over alle schepen.', 'Share the money among the ships.')),
    step(t('Per schip in euro’s, afgerond op centen', 'Euros per ship rounded to cents'), `${price} ÷ ${packs}`, Math.round(per * 100) / 100, '€', t('Kijk naar het derde cijfer na de komma.', 'Look at the third decimal place.')),
    step(t('Eerst iedereen de lagere prijs. Hoeveel cent ontbreekt?', 'Charge everyone the lower price first. How many cents are missing?'),
      `${price * 100} − ${packs} × ${Math.floor(per * 100)}`, price * 100 - packs * Math.floor(per * 100), 'ct', t('Rond nu iedereen naar beneden af.', 'This time round every share down.')),
    why(t('Wat doe je met het verschil?', 'What about the gap?'), t('Enkele schepen betalen 1 cent meer.', 'Some ships pay one cent more.'), t('Alle schepen betalen 1 cent meer.', 'Every ship pays one cent more.'), t('Tel hoeveel losse centen ontbreken.', 'Count how many single cents you need.')),
  ], t('De havenmeester geeft de touwen los.', 'The harbour master casts off.'));
}

function hotel({ g, s, t, pick, goal, plan, step, why, play }) {
  const total = (g - 4) * pick(16, 24, 32, 40), parts = s ? 3 : 2;
  const count = total * parts / 8;
  return play('data', [
    t(`${total} hotelgasten kiezen een uitstapje. Het diagram heeft acht gelijke vakken.`,
      '{0} guests choose a trip. The chart has eight equal sectors.', total),
    t('Het gestreepte deel gaat naar het strand. In een taxi passen 6 gasten.', 'The striped group visits the beach. A taxi holds 6 guests.'),
  ], t('Hoeveel taxi’s rijden naar het strand?', 'How many taxis go to the beach?'), [
    goal(t('Taxi’s voor het strand', 'Beach taxis'), t('Alle reizigers', 'All travellers')),
    plan(t('Deel naar het strand', 'Share going to the beach'), parts + '/8', (8 - parts) + '/8', t('Tel alleen de gestreepte vakken.', 'Count only striped sectors.')),
    step(t('Strandgasten', 'Beach visitors'), `${total} ÷ 8 × ${parts}`, count, t('gasten', 'guests'), t('Neem eerst een achtste van alle gasten.', 'Find one eighth of the guests first.')),
    step(t('Taxi’s', 'Taxis'), `${count} ÷ 6 ↑`, Math.ceil(count / 6), t('taxi’s', 'taxis'), t('Laat niemand achter.', 'Leave nobody behind.')),
    why(t('Zelfde diagram bij een groter hotel?', 'Same chart at a larger hotel?'), t('Dezelfde breuk kan meer gasten zijn.', 'The same fraction can mean more guests.'), t('Altijd evenveel strandgasten.', 'Always the same headcount.'), t('Een cirkel staat voor alle gasten.', 'A circle represents all the guests.')),
  ], t('De laatste taxi zwaait naar Pip.', 'The last taxi waves to Pip.'), { type: 'pie', parts });
}

function restaurant({ g, s, t, n, pick, goal, plan, step, why, play }) {
  const litres = (g - 5) * pick(2, 4, 6, 8), part = s ? '3/4' : '1/2', take = litres * (s ? .75 : .5);
  const left = take + .25;
  return play('number', [
    t(`Olli neemt ${part} van ${litres} liter sap. Er is nog een halve liter in de kan.`, 'Olli takes {0} of {1} litres of juice. The jug already holds half a litre.', part, litres),
    t('Dot drinkt een kwart liter. Een beker bevat 1/4 liter.', 'Dot drinks a quarter litre. A cup holds 1/4 litre.'),
  ], t('Hoeveel bekers kun je nu nog vullen?', 'How many cups can you still fill?'), [
    goal(t('Bekers na Dots slok', 'Cups after Dot’s drink'), t('Alleen het nieuwe sap', 'Only the new juice')),
    plan(t('Wat blijft van de halve liter?', 'What remains of the half litre?'), '1/4 L', '1/6 L', t('Eén half is twee kwarten.', 'One half is two quarters.')),
    step(t('Nieuw sap', 'New juice'), `${part} × ${litres}`, take, 'L', t('Vermenigvuldig met de breuk.', 'Multiply by the fraction.')),
    step(t('Samen in de kan', 'Total in the jug'), `${n(take)} + 1/4`, left, 'L', t('Schrijf het antwoord met decimalen.', 'Use a decimal answer.')),
    step(t('Volle bekers', 'Full cups'), `${n(left)} ÷ 1/4`, left * 4, t('bekers', 'cups'), t('Hoeveel kwarten passen in één liter?', 'How many quarters in one litre?')),
    why(t('Waarom meer bekers dan liters?', 'Why more cups than litres?'), t('In een liter passen vier bekers.', 'A litre fills four cups.'), t('Delen maakt altijd kleiner.', 'Division always makes smaller.'), t('Een beker is kleiner dan een liter.', 'A cup is smaller than a litre.')),
  ], t('Proost op de feestboot!', 'A toast to the festival boat!'));
}

function weather({ g, s, t, pick, goal, plan, step, why, play }) {
  const speed = 4 * (g - 4) * pick(2, 3, 4, 5), minutes = s ? 45 : 30;
  const distance = speed * minutes / 60, gap = pick(3, 5, 2, 7);
  return play('measure', [
    t(`Een bui beweegt met ${speed} km/u naar de haven. De boot vaart over ${minutes} minuten uit.`,
      'A shower moves towards the harbour at {0} km/h. The boat leaves in {1} minutes.', speed, minutes),
    t(`De bui is nog ${distance + gap} km weg.`, 'The shower is {0} km away.', distance + gap),
  ], t('Hoe ver is de bui bij vertrek nog van de haven?', 'How far from the harbour is the shower at departure?'), [
    goal(t('Afstand die overblijft', 'Remaining distance'), t('Afgelegde afstand', 'Distance covered')),
    plan(t('Deel van een uur', 'Part of an hour'), s ? '3/4' : '1/2', s ? '45/100' : '30/100', t('Denk aan de minuten op een klok.', 'Think of minutes on a clock.')),
    step(t('Afgelegde afstand', 'Distance covered'), `${speed} × ${minutes} ÷ 60`, distance, 'km', t('Gebruik de afstand per uur.', 'Use the distance per hour.')),
    step(t('Afstand bij vertrek', 'Distance at departure'), `${distance + gap} − ${distance}`, gap, 'km', t('Trek af wat de bui aflegde.', 'Subtract the distance covered.')),
    why(t('Wat neem je aan?', 'What do you assume?'), t('Snelheid en richting blijven gelijk.', 'Constant speed and direction.'), t('Het blijft droog.', 'It stays dry.'), t('Denk aan de wind.', 'Think of the wind.')),
  ], t('Dot zet de luifel klaar.', 'Dot unfolds the awning.'));
}

function detective({ g, s, t, pick, goal, plan, step, why, play }) {
  const small = (g - 4) * pick(18, 19, 21, 22), diff = s ? 17 : 9, large = small + diff, total = large + small;
  return play('number', [
    t(`Pip en Dot vinden samen ${total} veren. Dot heeft er ${diff} meer dan Pip.`,
      'Pip and Dot find {0} feathers together. Dot has {1} more than Pip.', total, diff),
    t('Er liggen ook 8 steentjes.', 'There are also 8 stones.'),
  ], t('Hoeveel veren heeft Pip?', 'How many feathers does Pip have?'), [
    goal(t('De kleinste verzameling', 'The smaller collection'), t('Het verschil', 'The difference')),
    plan(t('Hoe maak je twee gelijke stapels?', 'How can you make two equal piles?'), `${total} − ${diff}`, `${total} − 8`, t('Leg de extra veren van Dot apart.', 'Set Dot’s extra feathers aside.')),
    step(t('Veren van Pip', 'Pip’s feathers'), `(${total} − ${diff}) ÷ 2`, small, t('veren', 'feathers'), t('Verdeel wat over is eerlijk.', 'Share what remains equally.')),
    step(t('Controle met Dot', 'Check Dot’s collection'), `${small} + ${diff}`, large, t('veren', 'feathers'), t('Dot heeft er meer.', 'Dot has more.')),
    why(t('Welke controle klopt?', 'Which check works?'), `${small} + ${large} = ${total}`, `${small} + ${large} + 8 = ${total}`, t('Steentjes zijn geen veren.', 'Stones are not feathers.')),
  ], t('De veren wijzen naar een verborgen nest!', 'The feathers lead to a hidden nest!'));
}

function bridge({ g, s, t, pick, goal, plan, step, why, play }) {
  const count = (g - 5) * pick(19, 21, 18, 22), price = s ? 51 : 49;
  const estimate = (g - 5) * 1000;
  return play('number', [
    t(`Tuk bestelt ${count} balken voor €${price} per stuk. De bezorging is gratis.`,
      'Tuk orders {0} beams at €{1} each. Delivery is free.', count, price),
    t(`Op de rekenmachine staat ${count * price * 10}.`, 'The calculator shows {0}.', count * price * 10),
  ], t('Kan dat kloppen? Wat kost het echt?', 'Can that be right? What is the real cost?'), [
    goal(t('Kosten van alle balken', 'Cost of all beams'), t('Kosten per balk', 'Cost per beam')),
    plan(t('Beste schatting', 'Closest estimate'), '€' + estimate, '€' + estimate * 10, t('Rond af op tientallen.', 'Round to tens.'), '€' + estimate / 10),
    step(t('Eerst met €50', 'Start at €50'), `${count} × 50`, count * 50, '€', t('Neem de helft van honderd keer zoveel.', 'Halve a hundred times the amount.')),
    step(t('Exacte kosten', 'Exact cost'), `${count * 50} ${s ? '+' : '−'} ${count}`, count * price, '€', t('Corrigeer voor elke balk één euro.', 'Adjust by one euro for each beam.')),
    why(t('Wat ging er mis?', 'What went wrong?'), t('Tien keer te groot', 'Ten times too large'), t('Tien euro te veel', 'Ten euros too much'), t('Kijk naar de nullen.', 'Look at the zeros.')),
  ], t('Tuk stuurt de rekening terug!', 'Tuk sends the bill back!'));
}

export const second = { architect, trade, hotel, restaurant, weather, detective, bridge };
