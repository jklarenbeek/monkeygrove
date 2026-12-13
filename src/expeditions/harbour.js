export function hotel({ g, s, t, n, pick, goal, plan, step, why, play }) {
  const x = pick(1, 3, 5, 2, 4, 6);
  if (g === 7) {
    const start = 35 + x, trip = s ? 124 : 40, walk = s ? 17 : 10;
    const available = (s ? 180 : 90) - start;
    const early = available >= trip + walk;
    return play('measure', [
      t(`Inchecken kan tot ${s ? '18:00' : '16:30'}. Van de haven is het ${walk} minuten lopen.`,
        'Check-in closes at {0}. It takes {1} minutes to walk from the port.', s ? '18:00' : '16:30', walk),
      t(`De boot vertrekt om 15:${start}. De reis duurt ${trip} minuten.`,
        'The boat leaves at 15:{0}. The trip takes {1} minutes.', start, trip),
    ], t('Hoeveel minuten te vroeg of te laat is Dot?', 'How many minutes early or late is Dot?'), [
      goal(t('Verschil met sluitingstijd', 'Gap to closing time'), t('Reistijd op de boot', 'Time on the boat')),
      plan(t('Tijd tot 16:00', 'Time until 16:00'), `60 − ${start}`, `100 − ${start}`, t('Een uur heeft 60 minuten.', 'An hour has 60 minutes.')),
      step(t('Tijd tot sluiting', 'Time until closing'), `60 − ${start} + ${s ? 120 : 30}`, available, 'min', t('Reken vanaf 16:00 verder.', 'Count on from 16:00.')),
      step(t('Van vertrek tot hotel', 'From departure to hotel'), `${trip} + ${walk}`, trip + walk, 'min', t('Tel het lopen erbij.', 'Include the walk.')),
      step(t('Verschil', 'Difference'), `${Math.max(available, trip + walk)} − ${Math.min(available, trip + walk)}`,
        Math.abs(available - trip - walk), 'min', t('Grootste min kleinste.', 'Larger minus smaller.')),
      why(t('Moet Dot eerder vertrekken?', 'Must Dot leave earlier?'), early ? t('Nee, op tijd.', 'No, in time.') : t('Ja, te laat.', 'Yes, too late.'),
        early ? t('Ja, te laat.', 'Yes, too late.') : t('Nee, op tijd.', 'No, in time.'), t('Past de reis in de beschikbare tijd?', 'Does the journey fit?')),
    ], early ? t('De sleutel ligt klaar!', 'The key is ready!') : t('Dot neemt de eerdere boot.', 'Dot takes the earlier boat.'));
  }
  const rooms = t('kamers', 'rooms');
  const labels = t(['Ma', 'Di', 'Wo'], ['Mon', 'Tue', 'Wed']);
  if (g === 6) {
    const total = s ? 40 : 20, base = total / 2;
    const values = [base - x, base + x, base + x + 2], free = total - values[1], need = base - 3;
    const fits = free >= need;
    return play('data', [
      t(`Het hotel heeft ${total} kamers. De tabel toont bezette kamers.`, 'The hotel has {0} rooms. The table shows occupied rooms.', total),
      t(`Op dinsdag wil een koor nog ${need} kamers boeken.`, 'On Tuesday a choir wants another {0} rooms.', need),
    ], t('Past het koor? Hoeveel kamers zijn er dan gevraagd?', 'Can the choir fit? How many rooms would be requested?'), [
      goal(t('Bezet na de boeking', 'Bookings after the request'), t('Vrij op woensdag', 'Free on Wednesday')),
      plan(t('Vrij op dinsdag', 'Free on Tuesday'), `${total} − ${values[1]}`, `${total} − ${values[2]}`, t('Lees de middelste dag.', 'Read the middle day.')),
      step(t('Aangevraagde kamers in totaal', 'Total rooms requested'), `${values[1]} + ${need}`, values[1] + need, rooms, t('Tel het koor bij de reserveringen op.', 'Add the choir to existing bookings.')),
      ...(s ? [step(t('Vraag als % van alle kamers', 'Demand as % of all rooms'), `${values[1] + need} ÷ 40 × 100`, (values[1] + need) * 2.5, '%', t('40 kamers is 100%. Meer kan ook.', '40 rooms is 100%. Demand can be higher.'))] : []),
      why(t('Kan iedereen blijven?', 'Can everyone stay?'), fits ? t('Ja, genoeg kamers.', 'Yes, enough rooms.') : t('Nee, te weinig.', 'No, too few.'),
        fits ? t('Nee, te weinig.', 'No, too few.') : t('Ja, genoeg kamers.', 'Yes, enough rooms.'), t('Vergelijk de vraag met alle kamers.', 'Compare demand with capacity.')),
    ], fits ? t('Het koor komt zingen!', 'The choir will sing!') : t('De buren helpen met extra bedden!', 'Neighbours offer extra beds!'), { type: 'table', labels, values, unit: rooms });
  }
  const values = [14 + x, 18 + x, 16 + x];
  const target = 17 + x, required = 4 * target - (48 + 3 * x);
  const capacity = s ? 25 : 30;
  return play('data', [
    t(`Elke nacht zijn er ${capacity} kamers. De tabel toont de bezetting.`, 'There are {0} rooms each night. The table shows bookings.', capacity),
    t(`Pip wil over vier nachten gemiddeld ${target} kamers per nacht verhuren.`, 'Pip wants to rent an average of {0} rooms per night over four nights.', target),
  ], t('Hoeveel zijn er donderdag nodig? Lukt dat?', 'How many are needed on Thursday? Is it possible?'), [
    goal(t('Ontbrekende vierde nacht', 'Missing fourth night'), t('Alleen het gemiddelde', 'Just the average')),
    plan(t('Doel voor vier nachten', 'Four-night target'), `4 × ${target}`, `3 × ${target}`, t('Donderdag telt ook mee.', 'Include Thursday.')),
    step(t('Eerste drie samen', 'First three together'), values.join(' + '), 48 + 3 * x, rooms, t('Tel de tabel op.', 'Add all three entries.')),
    step(t('Nodig op donderdag', 'Needed on Thursday'), `${4 * target} − ${48 + 3 * x}`, required, rooms, t('Vul aan tot het doel.', 'Find the gap to the target.')),
    ...(s ? [step(t('Hoogst haalbare gemiddelde', 'Highest possible average'), `(${48 + 3 * x} + 25) ÷ 4`, (73 + 3 * x) / 4, rooms, t('Vul alle kamers op donderdag.', 'Fill every room on Thursday.'))] : []),
    why(t('Kan Pip het doel halen?', 'Can Pip reach the target?'), required <= capacity ? t('Ja, het past.', 'Yes, it fits.') : t('Nee, te weinig kamers.', 'No, too few rooms.'),
      required <= capacity ? t('Nee, te weinig kamers.', 'No, too few rooms.') : t('Ja, het past.', 'Yes, it fits.'), t('Kijk naar het aantal kamers per nacht.', 'Check the nightly capacity.')),
  ], t(`Pip plant de schoonmaak voor ${n(Math.min(required, capacity))} kamers.`, 'Pip schedules cleaning for {0} rooms.', Math.min(required, capacity)),
  { type: 'table', labels, values, unit: rooms });
}

export function weather({ g, s, t, n, pick, goal, plan, step, why, play }) {
  const x = pick(4, 7, 3, 8, 6, 5);
  if (g === 7) {
    const low = -(x + (s ? 0.5 : 0)), high = x + (s ? 2.75 : 3), fall = s ? 4.25 : 4;
    return play('number', [
      t(`Om 6 uur is het ${n(low)} °C. Om 12 uur is het ${n(high)} °C.`, 'At 6 am it is {0} °C. At noon it is {1} °C.', n(low), n(high)),
      t(`Daarna daalt de temperatuur ${n(fall)} graden.`, 'It then drops {0} degrees.', n(fall)),
    ], t('Hoeveel warmer is het nu dan om 6 uur?', 'How much warmer is it now than at 6 am?'), [
      goal(t('Toename sinds 6 uur', 'Increase since 6 am'), t('Temperatuur nu', 'Temperature now')),
      plan(t('Van onder nul tot boven nul', 'From below zero to above'), `${n(-low)} + ${n(high)}`, `${n(high)} − ${n(-low)}`, t('Ga eerst naar nul. Ga dan verder omhoog.', 'Go to zero first, then continue up.')),
      step(t('Stijging tot de middag', 'Rise by noon'), `${n(-low)} + ${n(high)}`, high - low, '°C', t('Tel beide stukken op.', 'Add both parts.')),
      step(t('Stijging na de daling', 'Net rise after the drop'), `${n(high - low)} − ${n(fall)}`, high - low - fall, '°C', t('Trek de daling van de stijging af.', 'Subtract the fall from the rise.')),
      why(t('Waarom via nul?', 'Why go via zero?'), t('De metingen liggen aan twee kanten.', 'Readings are on opposite sides.'), t('Onder nul telt niet.', 'Below zero does not count.'), t('Volg de thermometer omhoog.', 'Follow the thermometer upwards.')),
    ], t('Het dooit weer. De pont kan varen!', 'The ice is thawing. The ferry can sail!'));
  }
  const day = t(['Ma', 'Di', 'Wo'], ['Mon', 'Tue', 'Wed']);
  const values = [x, x + 2, x + 1], sum = x * 3 + 3;
  const target = s ? x + 3 : x + 2, missing = 4 * target - sum;
  const rain = t('Regen in mm', 'Rain in mm');
  if (g === 6) return play('data', [
    t('Dot meet drie dagen regen. Lees de balken in mm.', 'Dot records three days of rain. Read the bars in mm.'),
    s ? t('Een andere meter toont 1 cm in totaal.', 'Another gauge reports 1 cm in total.') : t('De ton loopt bij meer dan 20 mm over.', 'The tank spills above 20 mm.'),
  ], s ? t('Hoeveel mm verschillen de meters?', 'How many mm apart are the readings?') : t('Hoeveel regen viel er? Loopt de ton over?', 'How much rain fell? Will the tank spill?'), [
    goal(t('Drie dagen samen', 'Three days together'), t('Alleen de natste dag', 'Just the wettest day')),
    plan(t('Welke dag was het natst?', 'Which day was wettest?'), day[1], day[0], t('Zoek de langste balk.', 'Look for the longest bar.'), day[2]),
    step(rain, values.join(' + '), sum, 'mm', t('Tel alle balken bij elkaar.', 'Add all three bars.')),
    ...(s ? [step(t('Verschil', 'Difference'), `${sum} − 10`, sum - 10, 'mm', t('1 cm is 10 mm.', '1 cm is 10 mm.'))] : []),
    s ? why(t('Bewijst dit dat een meter stuk is?', 'Does this prove a gauge is broken?'), t('Nee, de plek kan verschillen.', 'No, locations may differ.'), t('Ja, het regent overal evenveel.', 'Yes, rain is the same everywhere.'), t('Denk aan een andere plek.', 'Think of another location.'))
      : why(t('Overstroming?', 'Overflow?'), sum > 20 ? t('Ja, meer dan 20.', 'Yes, over 20.') : t('Nee, hoogstens 20.', 'No, at most 20.'),
        sum > 20 ? t('Nee, hoogstens 20.', 'No, at most 20.') : t('Ja, meer dan 20.', 'Yes, over 20.'), t('Vergelijk met 20 mm.', 'Compare with 20 mm.')),
  ], t('Het weerbericht kan de lucht in!', 'The forecast is on air!'), { type: 'bars', labels: day, values, unit: 'mm' });
  return play('data', [
    t(`Over vier dagen viel gemiddeld ${target} mm per dag. Eén balk ontbreekt.`, 'Average rain was {0} mm per day for four days. One bar is missing.', target),
    s ? t('Per mm valt 1 liter op elke m² van een dak van 12 m².', 'Each mm gives 1 litre per m² on a 12 m² roof.') : t('De vierde dag is donderdag.', 'The fourth day is Thursday.'),
  ], s ? t('Hoeveel liter viel er donderdag op het dak?', 'How many litres fell on the roof on Thursday?') : t('Hoe hoog moet de vierde balk zijn?', 'How high should the fourth bar be?'), [
    goal(s ? t('Liters op donderdag', 'Litres on Thursday') : t('Millimeters op donderdag', 'Millimetres on Thursday'), t('De natste van de eerste drie dagen', 'Wettest of the first three days')),
    plan(t('Regen over vier dagen', 'Four-day rainfall'), `4 × ${target}`, `4 ÷ ${target}`, t('Denk aan vier gelijke balken.', 'Imagine four equal bars.')),
    step(t('Eerste drie dagen', 'First three days'), values.join(' + '), sum, 'mm', t('Tel de bekende waarden op.', 'Add the known amounts.')),
    { ...step(t('Maak de vierde balk', 'Draw the fourth bar'), `${4 * target} − ${sum}`, missing, 'mm', t('Vul aan tot het totaal.', 'Find the gap to the total.')), plot: true },
    ...(s ? [step(t('Water op het dak', 'Water on the roof'), `${missing} × 12`, missing * 12, 'L', t('Eén liter per mm per m².', 'One litre per mm per m².'))] : []),
    why(t('Morgen zeker weer zo veel?', 'Same again tomorrow for sure?'), t('Nee, dit zijn metingen.', 'No, these are observations.'), t('Ja, dit is een vast patroon.', 'Yes, it is a fixed pattern.'), t('Kun je de toekomst meten?', 'Can you measure the future?')),
  ], t('De regenmeter is weer compleet!', 'The rain chart is whole again!'), { type: 'bars', labels: [...day, t('Do', 'Thu')], values, unit: 'mm' });
}
