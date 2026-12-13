// The site plan is also the picture on the workbench.
export function architect({ g, s, t, pick, goal, plan, step, why, play }) {
  const a = pick(8, 10, 12, 14, 16, 18), b = g === 6 ? 6 : 8;
  const k = g === 7 ? s ? 5 : 2 : 1;
  const w = a * k, h = b * k;
  const cut = s && g === 6 ? 3 : 0;
  const factor = g === 8 && s ? 3 : 2;
  const surface = w * h - cut * 2;
  const fence = 2 * (w + h);
  const area = t('Oppervlakte', 'Area');
  const top = g === 7 ? t(`Op de kaart is het plein ${a} bij ${b} cm. De schaal is 1 op ${k * 100}.`,
    'The square on the map is {0} by {1} cm. The scale is 1 to {2}.', a, b, k * 100)
    : t(`Het plein is ${a} m lang en ${b} m breed.`, 'The plaza is {0} m long and {1} m wide.', a, b);
  const lines = [top];
  const stages = [];
  let question, result;
  if (g === 6) {
    lines.push(s ? t('In een hoek ligt een vijver van 3 bij 2 m. Daar komen geen tegels.', 'There is a 3 by 2 m pond in one corner. No tiles go there.')
      : t('Tuk legt gras op het hele plein.', 'Tuk covers the whole plaza with grass.'));
    lines.push(t('Rond de buitenrand komt een hek met een opening van 2 m.', 'The outside fence has a 2 m gap.'));
    question = t('Hoeveel m² bedekt Tuk en hoeveel meter hek koopt hij?', 'How many m² will Tuk cover and how much fence does he buy?');
    stages.push(goal(t('Vlak én buitenrand', 'Surface and outside edge'), t('Alleen de rand', 'Only the edge')),
      plan(area + '?', s ? `${w} × ${h} − 3 × 2` : `${w} × ${h}`, `2 × (${w} + ${h})`,
        t('Tel rijen vierkante tegels. Sla water over.', 'Count rows of square tiles. Skip any water.')),
      step(area, s ? `${w} × ${h} − 6` : `${w} × ${h}`, surface, 'm²', t('Tel per rij.', 'Count each row.')),
      step(t('Hek zonder opening', 'Fence excluding the opening'), `2 × (${w} + ${h}) − 2`, fence - 2, 'm',
        t('Loop langs alle vier de kanten. Laat 2 m vrij.', 'Walk all four sides. Leave 2 m open.')),
      why(t('Waarom staat er m² bij het vlak?', 'Why is the surface in m²?'),
        t('Je telt vierkanten.', 'You count squares.'), t('Je telt zijden.', 'You count edges.'), t('Kijk naar één tegel.', 'Look at one tile.')));
    result = t(`Het feestplein krijgt ${surface} m² vloer en ${fence - 2} m hek.`, 'The festival plaza gets {0} m² of ground cover and {1} m of fence.', surface, fence - 2);
  } else if (g === 7) {
    const cost = s ? 7 : 3;
    lines.push(t(`Een meter hek kost €${cost}. De hele rand krijgt een hek.`, 'Fencing costs €{0} per metre, all the way around.', cost));
    question = t('Wat kost het hek in het echt?', 'How much will the real fence cost?');
    stages.push(goal(t('Prijs in euro’s', 'Price in euros'), t('Lengte op papier', 'Length on paper')),
      plan(t('1 cm op de kaart is…', '1 cm on the map means…'), k + ' m', k * 100 + ' m',
        t('100 cm is één meter.', '100 cm makes a metre.'), k * 10 + ' m'),
      step(t('Omtrek in het echt', 'Real perimeter'), `2 × (${a} + ${b}) × ${k}`, fence, 'm',
        t('Meet de vier kanten. Reken dan om.', 'Measure the four sides, then convert.')),
      step(t('Kosten', 'Cost'), `${fence} × ${cost}`, fence * cost, '€', t('Elke meter heeft dezelfde prijs.', 'Each metre costs the same.')),
      why(t('Kaart twee keer zo groot. Wat gebeurt er met de prijs?', 'Double the drawing. What happens to the price?'),
        t('Die blijft gelijk.', 'It stays the same.'), t('Die verdubbelt.', 'It doubles.'), t('Het echte plein blijft staan.', 'The real plaza stays put.')));
    result = t(`Tuk bestelt ${fence} m hek voor €${fence * cost}.`, 'Tuk orders {0} m of fencing for €{1}.', fence, fence * cost);
  } else {
    lines.push(t(`Pip maakt elke zijde ${factor} keer zo lang. Een m² gras kost €4.`, 'Pip makes every side {0} times as long. Grass costs €4 per m².', factor));
    const extra = surface * (factor ** 2 - 1);
    question = t('Wat kost alleen het extra gras?', 'How much will just the extra grass cost?');
    stages.push(goal(t('Kosten nieuwe deel', 'Cost of the added part'), t('Prijs hele plein', 'Price of the whole plaza')),
      plan(t('Hoeveel keer zo groot wordt het vlak?', 'How many times as large is the area?'), `${factor} × ${factor}`, `${factor}`,
        t('Zowel lengte als breedte groeit.', 'Both length and width grow.')),
      step(area + ' +', `${w} × ${h} × (${factor ** 2} − 1)`, extra, 'm²', t('Trek het oude vlak van het nieuwe af.', 'Subtract the original area.')),
      step(t('Extra gras', 'Extra grass'), `${extra} × 4`, extra * 4, '€', t('Vier euro per vierkante meter.', 'Four euros for each square metre.')),
      why(t('En de omtrek?', 'And the perimeter?'), `× ${factor}`, `× ${factor ** 2}`,
        t('De rand is een lengte.', 'The edge measures length.')));
    result = t(`Voor €${extra * 4} kan het nieuwe podium erbij!`, 'For €{0} the new stage fits too!', extra * 4);
  }
  return play('measure', lines, question, stages, result, { type: 'plot', a, b, cut, unit: k === 1 ? 'm' : 'cm' });
}

export function bridge({ g, s, t, n, pick, goal, plan, step, why, play }) {
  if (g === 6) {
    const m = pick(9, 15, 21, 12, 18, 24), width = s ? 75 : 50, boards = m * 100 / width, spare = s ? 4 : 2;
    return play('measure', [
      t(`De brug is ${m} m lang. Eén plank bedekt ${width} cm van de lengte.`, 'The bridge is {0} m long. One plank covers {1} cm of its length.', m, width),
      t(`Er liggen al ${spare} planken.`, '{0} planks are already in place.', spare),
    ], t('Hoeveel planken missen we?', 'How many planks are missing?'), [
      goal(t('Nog te leggen', 'Still needed'), t('Alle planken', 'All planks')),
      plan(t('Van meter naar cm', 'Metres to cm'), `${m} × 100`, `${m} ÷ 100`, t('Een meter bevat 100 centimeter.', 'There are 100 centimetres in a metre.')),
      step(t('Hele brug', 'Whole bridge'), `${m * 100} ÷ ${width}`, boards, t('planken', 'planks'), t('Hoe vaak past één plank?', 'How many times does a plank fit?')),
      step(t('Nog nodig', 'Still needed'), `${boards} − ${spare}`, boards - spare, t('planken', 'planks'), t('Er ligt al een stuk.', 'Some are already there.')),
      why(t('Waarom eerst naar cm?', 'Why use cm first?'), t('Dan zijn de maten gelijk.', 'The units must match.'), t('Dan wordt de brug langer.', 'It makes the bridge longer.'), t('De brug zelf verandert niet.', 'The bridge stays the same.')),
    ], t(`Met ${boards - spare} extra planken is de brug klaar!`, '{0} more planks complete the bridge!', boards - spare));
  }
  if (g === 7) {
    const a = pick(4, 6, 8, 5, 7, 9), h = s ? 25 : 20, v = a * 2 * h / 10;
    return play('measure', [
      t(`Elke brugpijler is een balk van ${a} dm bij 2 dm, ${h} cm hoog.`, 'Each bridge pier is a block {0} dm by 2 dm and {1} cm high.', a, h),
      t('Pip giet drie pijlers.', 'Pip casts three piers.'),
    ], t('Hoeveel liter beton past erin?', 'How many litres of concrete fill them?'), [
      goal(t('Inhoud van drie balken', 'Volume of three blocks'), t('Bovenkant van één balk', 'Top of one block')),
      plan(t('Hoogte in dm', 'Height in dm'), n(h / 10), n(h / 100), t('10 cm is 1 dm.', '10 cm is 1 dm.'), n(h * 10)),
      step(t('Eén pijler', 'One pier'), `${a} × 2 × ${n(h / 10)}`, v, 'dm³', t('Grondvlak keer hoogte.', 'Base area times height.')),
      step(t('Beton voor drie', 'Concrete for three'), `3 × ${v}`, 3 * v, 'L', t('1 dm³ is 1 liter.', '1 dm³ is one litre.')),
      why(t('Waarom keer de hoogte?', 'Why multiply by height?'), t('Je stapelt laagjes.', 'You stack layers.'), t('Je telt de ribben.', 'You count the edges.'), t('Denk aan blokjes van 1 dm³.', 'Picture blocks of 1 dm³.')),
    ], t(`${3 * v} liter beton houdt de brug stevig.`, '{0} litres of concrete keep the bridge steady.', 3 * v));
  }
  const a = pick(3, 5, 6, 4, 7, 8), b = s ? 5 : 2, k = s ? 25 : 10, length = (a + b) * k;
  return play('measure', [
    t(`Van A (1, 1) naar B (${a + 1}, ${1 + b}). Ga eerst oost, dan noord.`, 'Go from A (1, 1) to B ({0}, {1}). Go east, then north.', a + 1, 1 + b),
    t(`Eén stap is ${k} m. Een brugdeel is 20 m en mag korter.`, 'Each step is {0} m. Each span is 20 m and can be cut.', k),
  ], t('Hoeveel brugdelen koop je als je reststukken hergebruikt?', 'How many spans must you buy if you reuse offcuts?'), [
    goal(t('Hele delen kopen', 'Whole spans to buy'), t('Aantal roosterpunten', 'Number of grid points')),
    plan(t('Aantal stappen', 'Number of steps'), `${a} + ${b}`, `${a + 1} + ${b + 1}`, t('Trek de startwaarden af.', 'Subtract the starting coordinates.')),
    step(t('Lengte met bocht', 'Length including the turn'), `${a + b} × ${k}`, length, 'm', t('Iedere stap is even lang.', 'Each step has the same length.')),
    step(t('Bestel hele delen', 'Order whole spans'), `${length} ÷ 20 ↑`, Math.ceil(length / 20), t('delen', 'spans'), t('Rond een rest naar boven af.', 'Round up for a remainder.')),
    why(t('Ook langs het noorden beginnen?', 'Could you go north first?'), t('Ja, evenveel stappen.', 'Yes, just as many steps.'), t('Nee, altijd langer.', 'No, always longer.'), t('Verwissel de twee afstanden.', 'Swap the two distances.')),
  ], t(`De oversteek van ${length} meter is open!`, 'The {0} metre crossing is open!', length), { type: 'grid', a, b });
}
