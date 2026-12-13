// Every prompt names the operation the player can actually perform.
// Dutch and English share the generated quantities.
export function question(s, q) {
  const { level, a, b, size, taken, extra, bpm, seconds } = q;
  switch (q.id) {
    case 0: return s('Welke kikker zingt verder? Tik het einde van het liedje.', 'Which frog sings next? Tap the end of the song.');
    case 1:
      if (!level) return s('Maak de brug vier tellen lang.', 'Make a bridge four beats long.');
      if (level === 1) return s(`Maak vier tellen met precies ${q.count} noten.`, 'Make four beats with exactly {0} notes.', q.count);
      if (q.count === 3) return s('Maak vier tellen met drie noten en één rust.', 'Make four beats with three notes and one rest.');
      return s('Maak vier tellen met vier noten en één rust.', 'Make four beats with four notes and one rest.');
    case 2: return s(`De trom klinkt elke ${a} tellen. De bel elke ${b}. Tik de eerste tel waarop ze samen klinken.`,
      'The drum plays every {0} beats. The bell rings every {1}. Tap the first beat when both sound.', a, b);
    case 3: return s(`De pizza heeft ${size} stukken. Dot eet er ${taken}. ${extra ? 'Pip eet een kwart van de hele pizza. ' : ''}Tik voor elk overgebleven stuk één vakje aan.`,
      'The pizza has {0} slices. Dot eats {1}. {2}Tap one space for each slice left.', size, taken, extra ? s('Pip eet een kwart van de hele pizza. ', 'Pip eats a quarter of the whole pizza. ') : '');
    case 4: return q.mirror ? s('Spiegel de toetsen om 3. Van 1 maak je 5. Wat wordt de rest?',
      'Mirror the keys around 3. Change 1 to 5. What about the others?') :
      s('Speel de sterren achterstevoren. Begin bij de laatste ster.', 'Play the stars backwards. Start with the last star.');
    case 5: return level ? s(`De trein tikt ${bpm} keer per minuut. Hij rijdt ${seconds} seconden door een tunnel. Hoeveel tikken hoor je in de tunnel?`,
      'The train ticks {0} times a minute. It spends {1} seconds in a tunnel. How many ticks do you hear inside?', bpm, seconds) :
      s(`De trein tikt één keer per seconde. Hoeveel tikken hoor je in ${seconds} seconden?`,
        'The train ticks once per second. How many ticks do you hear in {0} seconds?', seconds);
    case 6: return s('Tik op een noot om hem hoger te maken. Na la komt een rust. Maak zo jouw eilandlied!',
      'Tap a note to raise it. After la comes a rest. Make your island song!');
  }
}

export function guide(s, q) {
  switch (q.id) {
    case 0: return s('Luister nog eens. Welk getal komt na het laatste getal dat je ziet?',
      'Listen again. Which number follows the last number you see?');
    case 1: return s('Een halve noot duurt twee tellen. Twee achtste noten duren samen één tel.',
      'A half note lasts two beats. Two eighth notes together last one beat.');
    case 2: return s('Zoek van links naar rechts het eerste vakje met twee stippen.',
      'Find the first space with two dots. Read from left to right.');
    case 3: return s(`Streep eerst ${q.taken} van de ${q.size} weg.`, 'Cross out {0} of the {1} first.', q.taken, q.size) +
      (q.extra ? s(' Een kwart van acht is nog twee.', ' A quarter of eight is another two.') : '');
    case 4: return q.mirror ? s('1 hoort bij 5, 2 bij 4. Wat hoort bij 3?', '1 goes with 5, 2 with 4. What goes with 3?') :
      s('Lees de bovenste rij van rechts naar links.', 'Read the top row from right to left.');
    case 5: return !q.level ? s('Tel vanaf 1. Zet voor elke seconde één stap.', 'Count from 1. Take a step every second.') :
      s(`Een minuut heeft 60 seconden. Probeer ${q.bpm} × ${q.seconds} ÷ 60.`,
      'A minute lasts 60 seconds. Try {0} × {1} ÷ 60.', q.bpm, q.seconds);
    case 6: return s('Kies minstens één noot. Je kunt je lied altijd veranderen.', 'Choose at least one note. You can always change your tune.');
  }
}
