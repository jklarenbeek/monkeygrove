import { pick } from '../items.js';
import { align } from './standards.js';

const papers = [
  [
    ['A · Pips Notiz', 'Um acht war der Hof frisch verschneit. Um neun sah ich eine Spur. Sie führte vom Tor bis zum Fenster. Ein Tier habe ich nicht gesehen.'],
    ['B · Dorfblatt', 'Ein Fuchs kam um neun durch das Tor! Unser Bote Pip hat uns von der Spur im Schnee erzählt.'],
  ], [
    ['A · Dots Heft', 'Ich war von vier bis fünf am Brunnen. Er sang dreimal. Bei jedem Lied wehte der Wind. Einmal wehte Wind und der Brunnen blieb still.'],
    ['B · Plakat', 'Unser Wunderbrunnen singt bei jedem Windstoß. Kommt und hört selbst! Heute gibt es hier auch heißen Apfelsaft.'],
  ],
];

const ask = (...args) => pick('source', ...args);
const report = (q, tell) => ({ ...q, tell });

const cases = [
  [
    ask('Wo begann die Spur laut Pip?', 'Am Tor', 'Im Brunnen', 'Im Wald', 'Suche das Wort vom.', 'Pip schreibt vom Tor bis zum Fenster.'),
    ask('Wer hat die Spur gesehen?', 'Pip', 'Dot', 'Uhu', 'Wer hat A geschrieben?', 'Pip berichtet selbst von seinem Fund.'),
    report(ask('Welches Tier nennt das Dorfblatt?', 'Einen Fuchs', 'Einen Hasen', 'Einen Hund', 'Schau in Text B.', 'Das Dorfblatt nennt einen Fuchs. Pip hat das Tier nicht gesehen.'),
      'Schreibe einen Satz über die Spur. Benutze Tor und Fenster.'),
    ask('Wie oft hörte Dot den Brunnen?', 'Dreimal', 'Einmal', 'Fünfmal', 'Lies in A das Wort nach sang.', 'Dot hat drei Lieder gezählt.'),
    ask('Was kann man am Brunnen trinken?', 'Apfelsaft', 'Milch', 'Kakao', 'Lies den letzten Satz von B.', 'Das Plakat bietet heißen Apfelsaft an.'),
    report(ask('Wer war um halb fünf am Brunnen?', 'Dot', 'Pip', 'Der Fuchs', 'Die Zeit liegt zwischen vier und fünf.', 'Dot war die ganze Stunde am Brunnen.'),
      'Lade jemanden zum Brunnen ein. Nenne das Getränk.'),
  ], [
    ask('Welche Uhrzeit für die Entdeckung findest du in A?', 'Neun Uhr', 'Acht Uhr', 'Zehn Uhr', 'Wann sah Pip die Spur?', 'Um acht beschreibt Pip den Schnee, um neun die Spur.'),
    ask('Was taucht in beiden Texten auf?', 'Eine Spur im Schnee', 'Ein rotes Fell', 'Ein offenes Fenster', 'Suche den Fund, von dem Pip erzählt.', 'Beide Texte nennen die Spur, nur B legt die Tierart fest.'),
    report(ask('Wen nennt B als Quelle?', 'Den Boten Pip', 'Eine Gärtnerin', 'Den Fuchs selbst', 'Wer hat dem Dorfblatt davon erzählt?', 'Das Blatt stützt sich ausdrücklich auf Pip.'),
      'Schreibe zwei Sätze. Was sah Pip, und was fügt das Dorfblatt hinzu?'),
    ask('Wovon handeln beide Texte?', 'Von einem singenden Brunnen', 'Von einer Mühle', 'Von einem Chor im Wald', 'Suche ein gemeinsames Wort in den Überschriften oder Texten.', 'Beide Texte beschreiben den Brunnen und seine Lieder.'),
    ask('Was zählt nur Dot?', 'Die Lieder', 'Die Besucher', 'Die Becher', 'Suche eine genaue Zahl in A.', 'Dot nennt drei Lieder. B nennt keine Anzahl.'),
    report(ask('Welcher Text lädt dich ausdrücklich ein?', 'Das Plakat', 'Dots Heft', 'Beide', 'Suche eine Aufforderung.', 'Kommt und hört selbst richtet sich an Gäste.'),
      'Schreibe mit Dots Zahl einen Satz für ein neues Plakat.'),
  ], [
    ask('Welche Aussage über das Fenster steht in A?', 'Dort endet die Spur.', 'Es ist zerbrochen.', 'Es steht offen.', 'Beachte die Ortsangabe mit bis.', 'Pip beschreibt den Verlauf der Spur, nicht den Zustand des Fensters.'),
    ask('Welche Behauptung in B hat Pip nicht durch eine Sichtung belegt?', 'Ein Fuchs war da.', 'Es gab eine Spur.', 'Pip sah die Spur.', 'Lies den letzten Satz der Notiz.', 'Pip hat kein Tier selbst gesehen.'),
    report(ask('Welche Überschrift hält sich an Pips Beobachtung?', 'Spur am Fenster entdeckt', 'Fuchs stiehlt Frühstück', 'Pip fängt Fuchs', 'Streiche unbelegte Einzelheiten.', 'Nur die Spur und ihr Ziel sind durch die Notiz belegt.'),
      'Formuliere eine kurze Meldung für die Schülerzeitung und nenne deine Quelle.'),
    ask('Welchen Zeitraum deckt das Heft ab?', 'Eine Stunde', 'Einen Tag', 'Die ganze Woche', 'Ziehe Anfang und Ende heran.', 'Dot war von vier bis fünf dort.'),
    ask('Was lässt sich in Dots Heft nachprüfen?', 'Ob bei den Liedern Wind wehte', 'Wie viel der Saft kostete', 'Wer das Plakat schrieb', 'Suche Angaben zum Wetter.', 'Dot vermerkt den Wind bei allen drei Liedern.'),
    report(ask('Welchem Zweck dient Text B am ehesten?', 'Gäste anlocken', 'Messwerte festhalten', 'Einen Schaden melden', 'Achte auf die Einladung und den Saft.', 'Das Plakat wirbt um Besucher.'),
      'Schreibe eine freundliche Einladung, die kein Lied garantiert.'),
  ], [
    ask('Was bedeutet neun Uhr in A und in B?', 'Fundzeit in A, Ankunftszeit in B', 'Ankunftszeit in beiden', 'Beginn des Schneefalls in beiden', 'Vergleiche sah mit kam.', 'Eine Entdeckung kann später erfolgen als das Ereignis.'),
    ask('Welche zusätzliche Beobachtung würde der Tierbestimmung am meisten helfen?', 'Ein scharfes Foto der Abdrücke', 'Die Farbe des Tores', 'Die Zahl der Fenster', 'Welche Merkmale können Tiere unterscheiden?', 'Die Form der Abdrücke lässt sich mit bekannten Tierspuren vergleichen.'),
    report(ask('Warum ist ein anderes Tier möglich?', 'Es wurde nur eine Spur gesehen.', 'Um neun liegt nie Schnee.', 'Pip sah zwei Tiere.', 'Was hat Pip ausdrücklich nicht gesehen?', 'Ohne Sichtung oder Bestimmung der Abdrücke bleibt die Art offen.'),
      'Schreibe eine mögliche Erklärung mit könnte. Trenne sie von einer Beobachtung.'),
    ask('Welche Beobachtung passt nicht zu jedem Windstoß in B?', 'Wind ohne Lied', 'Drei Lieder mit Wind', 'Heißer Saft', 'Suche eine Ausnahme in A.', 'Einmal blieb der Brunnen trotz Wind still.'),
    ask('Welche vorsichtige Aussage zu den drei Liedern ist belegt?', 'Bei allen drei wehte Wind.', 'Alle drei waren gleich laut.', 'Alle drei begannen um vier.', 'Begrenze dich auf Dots Angaben.', 'Dot beschreibt für jedes Lied Wind, aber keine Lautstärke oder genaue Anfangszeit.'),
    report(ask('Wie prüfst du den Zusammenhang weiter?', 'Wind und Lieder auch an weiteren Tagen notieren', 'Nur die Saftbecher zählen', 'Nur laute Lieder aufschreiben', 'Erfasse auch die stillen Zeiten.', 'Fortlaufende Notizen erfassen sowohl Treffer als auch Ausnahmen.'),
      'Entwirf eine Tabelle mit Uhrzeit, Wind und Lied. Trage einen möglichen Gegenfall ein.'),
  ], [
    ask('Warum zählen A und B nicht als zwei unabhängige Beobachtungen?', 'B beruft sich auf Pip.', 'Beide Texte sind gleich lang.', 'Beide wurden gedruckt.', 'Verfolge die Herkunft der Meldung.', 'Die einzige genannte Beobachtung stammt von Pip selbst.'),
    ask('Welche zwei Details stellt B ohne ausreichenden Beleg als sicher dar?', 'Tierart und Zeitpunkt des Durchgangs', 'Tor und Schnee', 'Name und Beruf des Boten', 'Vergleiche das Ereignis mit seiner Entdeckung.', 'Die Spur verrät hier weder sicher die Tierart noch die genaue Uhrzeit des Durchgangs.'),
    report(ask('Was würde beide strittigen Details am besten klären?', 'Eine durchgehende Aufnahme des Tores mit Uhrzeit', 'Ein Foto des leeren Hofs um zehn', 'Ein zweiter Abdruck des Dorfblatts', 'Gesucht sind Tier und Zeitpunkt zugleich.', 'Eine Aufnahme könnte zeigen, wer die Spur wann hinterließ.'),
      'Verfasse eine Berichtigung. Gib Pips Aussage indirekt wieder und benenne beide Unsicherheiten.'),
    ask('Wo vertauscht das Plakat die Richtung des Zusammenhangs?', 'Aus Wind bei jedem Lied wird ein Lied bei jedem Windstoß.', 'Es nennt keine Uhrzeit.', 'Es lädt zum Zuhören ein.', 'Was folgt laut B zwingend auf den Wind?', 'Bei jedem Lied wehte Wind. Umgekehrt gab es aber Wind ohne Lied.'),
    ask('Weshalb ist die Ursache des Gesangs ungeklärt?', 'Gleichzeitigkeit allein beweist keine Ursache.', 'Dot hat nie Wind bemerkt.', 'Das Plakat erwähnt keinen Wind.', 'Könnte noch etwas anderes mitwirken?', 'Andere Einflüsse wie der Wasserstand wurden nicht untersucht.'),
    report(ask('Welche Zusammenfassung passt zu beiden Texten?', 'Das Plakat verspricht mehr, als Dots Beobachtung stützt.', 'Dot bestätigt jedes Versprechen.', 'Das Heft widerlegt jeden Zusammenhang.', 'Beachte die Ausnahme, ohne alle drei Lieder zu vergessen.', 'Die Ausnahme widerlegt die Garantie. Ein Zusammenhang bleibt möglich.'),
      'Schreibe dem Veranstalter. Zitiere die entscheidende Stelle aus dem Plakat und begründe mit Dots Gegenbeispiel eine Änderung.'),
  ],
];

export const harbour = cases.flatMap((questions, tier) => questions.map((item, step) => {
  const caseIndex = Math.floor(step / 3);
  return { ...align(item, 3 + tier), step, total: questions.length, id: 800 + tier * 10 + step,
    difficulty: 495 + 105 * tier, caseIndex, sources: papers[caseIndex] };
}));
