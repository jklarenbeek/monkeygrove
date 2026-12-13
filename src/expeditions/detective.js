export function detective({ g, s, t, n, pick, goal, plan, step, why, play }) {
  const x = pick(4, 6, 8, 10, 5, 7);
  const ignore = t('Welk getal heb je niet nodig?', 'Which number can you ignore?');
  if (g === 6) {
    const boxes = x + 12, size = s ? 24 : 12, missing = s ? 17 : 9;
    const total = boxes * size, found = total - missing;
    return play('number', [
      t(`In loods 3 staan ${boxes} dozen. Elke doos hoort ${size} munten te bevatten.`,
        'Shed 3 holds {0} boxes. Each should have {1} coins.', boxes, size),
      t(`Dot telt in totaal ${found} munten. Pip zegt dat er één hele doos ontbreekt en verder niets.`,
        'Dot counts {0} coins in all. Pip says exactly one full box is missing.', found),
    ], t('Heeft Pip gelijk? Hoeveel munten ontbreken?', 'Is Pip right? How many coins are missing?'), [
      goal(t('Ontbrekende munten', 'Missing coins'), t('Getelde munten', 'Counted coins')),
      plan(ignore, '3', String(boxes), t('Het nummer van het gebouw is een naam.', 'The building number is a name.'), String(found)),
      step(t('Verwacht aantal', 'Expected total'), `${boxes} × ${size}`, total, t('munten', 'coins'), t('Vermenigvuldig het aantal dozen met de inhoud per doos.', 'Multiply boxes by coins per box.')),
      step(t('Tekort', 'Shortage'), `${total} − ${found}`, missing, t('munten', 'coins'), t('Vergelijk de telling met de verwachting.', 'Compare the count with the expected total.')),
      why(t('Eén hele doos?', 'A whole box?'), t('Nee, het tekort is kleiner.', 'No, fewer coins are missing.'), t('Ja, precies één doos.', 'Yes, exactly one box.'), t('Vergelijk met één volle doos.', 'Compare with one full box.')),
    ], t('Een scheurtje! De munten liggen onder de kast.', 'A tear in a box! The coins are under the cupboard.'));
  }
  if (g === 7) {
    const first = x + 5, change = s ? 7 : 4;
    const times = [first, first + change, first + 2 * change];
    const index = s ? 12 : 5, trueCount = first + (index - 1) * change, report = trueCount + (x % 3 === 1 ? 0 : change);
    return play('data', [
      t('Het baken geeft elke ronde evenveel flitsen méér. Bekijk de eerste drie rondes.', 'The beacon adds the same number of flashes each round. Look at the first three.'),
      t(`In het logboek staat bij ronde ${index} het getal ${report}.`, 'The log says {0} for round {1}.', report, index),
    ], t('Klopt het logboek?', 'Is the log correct?'), [
      goal(t('Aantal in de laatste ronde', 'Count in the last round'), t('Totaal van alle rondes', 'Sum of all rounds')),
      plan(t('Toename per ronde', 'Increase per round'), String(change), String(first), t('Neem twee opeenvolgende waarden.', 'Compare neighbours.'), String(2 * change)),
      step(t('Aantal sprongen vanaf ronde 1', 'Jumps from round 1'), `${index} − 1`, index - 1, t('keer', 'jumps'), t('Voor ronde 1 zijn er nog nul sprongen.', 'Round 1 begins with zero jumps.')),
      step(t('Verwachte aantal', 'Expected count'), `${first} + ${index - 1} × ${change}`, trueCount, t('flitsen', 'flashes'), t('Beginwaarde plus alle sprongen.', 'Add all jumps to the first number.')),
      why(t('Wat schrijf je op?', 'What do you write?'), report === trueCount ? t('Het klopt al.', 'Already correct.') : t('Eén sprong te veel.', 'One jump too many.'),
        report === trueCount ? t('Eén sprong te veel.', 'One jump too many.') : t('Het klopt al.', 'Already correct.'), t('Vergelijk met je uitkomst.', 'Compare with your result.')),
    ], t('Het sein is ontcijferd!', 'Signal decoded!'), { type: 'table', labels: ['1', '2', '3'], values: times, unit: t('flitsen', 'flashes') });
  }
  const total = x * 40, rate = s ? 12.5 : 25, red = total * rate / 100;
  const small = total / (s ? 5 : 2), blue = small / 2;
  return play('ratio', [
    t(`Op dag 9 stemt ${n(rate)}% van ${total} vogels voor rood. Van ${small} apen kiest de helft blauw.`,
      'On day 9, {0}% of {1} birds vote red. Half of {2} monkeys vote blue.', n(rate), total, small),
    t('Pip denkt dat blauw zeker meer stemmen kreeg, want 50% is groter.', 'Pip thinks blue must have more votes because 50% is bigger.'),
  ], t('Heeft Pip gelijk over deze twee groepen?', 'Is Pip right about these two groups?'), [
    goal(t('Aantallen stemmen', 'Numbers of votes'), t('Verschil in procentpunten', 'Difference in percentage points')),
    plan(ignore, '9', String(total), t('Op welke dag ze stemmen maakt niet uit.', 'The day does not affect the votes.'), String(small)),
    step(t('Rode stemmen', 'Red votes'), `${total} ÷ ${s ? 8 : 4}`, red, t('rood', 'red'), s ? t('12,5% is een achtste.', '12.5% is one eighth.') : t('25% is een kwart.', '25% is a quarter.')),
    step(t('Blauwe stemmen', 'Blue votes'), `${small} ÷ 2`, blue, t('blauw', 'blue'), t('Neem de helft van de apen.', 'Halve the monkey count.')),
    why(t('Wat laat de telling zien?', 'What does the count show?'), s ? t('Meer rood', 'More red') : t('Evenveel', 'Equal'), t('Meer blauw', 'More blue'), t('Vergelijk de aantallen.', 'Compare the totals.'), s ? t('Evenveel', 'Equal') : t('Meer rood', 'More red')),
    why(t('Waarom werkt Pips truc niet?', 'Why does Pip’s trick fail?'), t('De groepen zijn niet even groot.', 'The groups have different sizes.'), t('50% betekent altijd 50 stemmen.', '50% always means 50 votes.'), t('Van welk geheel neem je een deel?', 'What whole do you take a part of?')),
  ], s ? t('De rode vlag mag uit!', 'Raise the red flag!') : t('Gelijkspel! Er komen twee vlaggen.', 'A tie! Fly both flags.'));
}
