import { pick, write } from '../items.js';
import { build } from './standards.js';

export const sea = {
  title: 'Das Meer auf dem Dachboden',
  hook: 'Der Hafen ist leer. Oben bittet jemand um ein größeres Handtuch.',
  gates: ['Dots Fähre oder der Uhrturm', 'Der Wald oder deine Inselmelodie'],
  pages: [
    {
      text: 'Dot hält einen Eimer unter den nassen Fleck an der Decke. Pling. Ein Tropfen. Plong. Ein Fisch. Platsch! Ein ganzer Schwarm Heringe fällt in den Flur. Der kleinste trägt Schwimmflügel. Draußen steht die Fähre mitten im Sand.',
      tasks: [
        write('spell', 'Viele Fische, ein …', 'Fisch', 'Welche drei Buchstaben machen den letzten Laut?', 'Das sch bleibt in Fisch und Fische gleich.'),
        pick('read', 'Was stimmt mit dem Hafen nicht?', 'Das Wasser fehlt.', 'Es gibt keine Fähre.', 'Es liegt Schnee.', 'Worauf steht die Fähre?', 'Die Fähre steht im Sand, statt im Wasser zu schwimmen.'),
        pick('class', '„Der kleinste Hering trägt Schwimmflügel.“ Welche Form steht vor Hering?', 'Ein gesteigertes Adjektiv', 'Ein Pronomen', 'Ein Verb', 'Vergleiche klein, kleiner, am kleinsten.', 'Kleinste beschreibt den Hering in der höchsten Steigerungsstufe.'),
        write('spell', 'Setze das oder dass ein. Das Wasser, … hier tropft, ist salzig.', 'das', 'Kannst du welches einsetzen?', 'Das Relativpronomen bezieht sich auf Wasser.'),
        pick('read', 'Was bewirkt die Reihe Pling, Plong, Platsch?', 'Sie lässt uns die wachsende Wassermenge hören.', 'Sie erklärt die Ursache.', 'Sie beschreibt Stille.', 'Achte darauf, was nach jedem Laut fällt.', 'Die Lautmalerei steigert sich vom Tropfen bis zum ganzen Schwarm.'),
      ],
      reveal: '„Im Flur wird nicht gerannt!“, ruft es oben. Eine Welle schleicht auf Zehenspitzen vorbei.',
    },
    {
      text: 'Zwischen den Dachbalken klemmt ein Wal mit gelber Badekappe. BRUMM steht darauf. Er reicht dir einen Zettel. „Liest du vor? Meine Brille liegt auf dem Meeresgrund. Wo auch immer der jetzt ist.“ Auf dem Zettel steht „Bei Hochwasser Wertsachen nach oben bringen!“',
      tasks: [
        pick('read', 'Warum sollst du vorlesen?', 'Brumm fehlt die Brille.', 'Dot schläft.', 'Der Zettel ist leer.', 'Suche den Gegenstand auf dem Meeresgrund.', 'Ohne Brille kann Brumm die Nachricht schwer lesen.'),
        write('spell', 'Ein Dach, viele …', 'Dächer', 'Denke an das a von Dach. Es wird zum Umlaut.', 'Dächer schreibt man mit ä, denn es gehört zur Wortfamilie von Dach.'),
        pick('meaning', 'Was sind Wertsachen?', 'Dinge, die jemandem viel bedeuten', 'Nur Dinge aus Holz', 'Alle nassen Sachen', 'Achte auf den ersten Teil des Wortes.', 'Wert benennt hier, wie kostbar die Sachen für jemanden sind.'),
        pick('edit', 'Wie wird aus der Anweisung eine eindeutige Bitte an Brumm?', 'Brumm, bring bei Hochwasser deine Wertsachen nach oben.', 'Bring das dahin.', 'Es gibt Wasser.', 'Nenne den Namen, den Anlass und das Ziel.', 'Die Bitte sagt genau, wer wann was wohin bringen soll.'),
        write('verb', 'Konjunktiv I von liegen. Brumm erklärt, seine Brille … auf dem Meeresgrund.', 'liege', 'Nutze den Stamm lieg mit e.', 'Liege markiert hier die indirekte Rede.'),
      ],
      reveal: 'Brumm hat das Wertvollste gerettet, das er kennt. Das ganze Meer. „Und jetzt drückt mir eine Insel in den Rücken.“',
    },
    {
      text: '„Wer hat denn Hochwasser gemeldet?“, fragt Dot. Aus Brumms Ohr schippert der Leuchtturmwärter in einer Nussschale. „Ich habe die Glocke auch gehört!“ Durch ein Loch im Boden hängt ein Seil. Mit jedem Glockenschlag hüpft unten ein gelber Stiefel.',
      tasks: [
        pick('syntax', '„Ein gelber Stiefel hüpft.“ Wer oder was hüpft?', 'Ein gelber Stiefel', 'gelber', 'hüpft', 'Nimm alle Wörter für das hüpfende Ding mit.', 'Das ganze Subjekt besteht aus Artikel, Adjektiv und Nomen.'),
        write('verb', 'Setze hören ins Perfekt. Der Wärter hat die Glocke …', 'gehört', 'Du brauchst die Form mit ge am Anfang.', 'Hat gehört bildet das Perfekt von hören.'),
        pick('marks', 'Wo stehen die Zeichen richtig?', '„Wer war das?“, fragt Dot.', '„Wer war das?“ fragt Dot.', '„Wer war das“, fragt Dot?', 'Der Begleitsatz folgt der Frage.', 'Nach dem Fragezeichen und dem Schlusszeichen steht ein Komma.'),
        pick('read', 'Was legt der hüpfende Stiefel nahe?', 'Zwischen ihm und der Glocke gibt es eine Verbindung.', 'Der Wärter trägt ihn.', 'Der Wal hat ihn gefressen.', 'Achte auf die Gleichzeitigkeit.', 'Jeder Schlag fällt mit einem Hüpfer zusammen. Das ist eine Spur für die Suche.'),
        pick('source', 'Brumm und der Wärter hörten das Läuten. Was stützen beide Berichte?', 'Ein Glockenton war zu hören.', 'Wasser stand über der Warnlinie.', 'Der Wärter zog am Seil.', 'Unterscheide das Signal vom Anlass.', 'Die Zeugen bestätigen den Klang. Was ihn auslöste, ist noch offen.'),
      ],
      reveal: 'Der Stiefel ist nur so groß wie ein Fingerhut. Aus dem Schaft ragt eine winzige Schere. Sie hält das Seil fest.',
    },
    {
      text: 'Auf Dots Tafel steht „Mittags ist Ebbe“. Auf der Glocke steht „Nur bei Wasser über dem roten Strich läuten“. Es ist Mittag. Der Strich ist staubtrocken. Im Stiefel sitzt eine Krabbe, das Seil um den Fuß. Bei jedem Befreiungsversuch macht es BONG.',
      tasks: [
        pick('source', 'Was ist laut Tafel am Mittag?', 'Ebbe', 'Ein Fest', 'Schulschluss', 'Lies die erste Nachricht.', 'Bei Ebbe zieht sich das Wasser zurück.'),
        pick('meaning', 'Was bedeutet staubtrocken?', 'Ganz trocken', 'Ein bisschen feucht', 'Voller Meerwasser', 'Was passiert mit Staub, wenn er nass wird?', 'Staub verstärkt in diesem Wort die Bedeutung von trocken.'),
        pick('source', 'Welcher Befund spricht direkt gegen ein nötiges Läuten?', 'Der rote Strich ist trocken.', 'Es ist Mittag.', 'Der Stiefel ist gelb.', 'Vergleiche den tatsächlichen Wasserstand mit der Anweisung.', 'Die Regel verlangt Wasser über dem Strich, der noch trocken ist.'),
        write('verb', 'Vorgangspassiv im Präteritum. Die Glocke … versehentlich geläutet.', 'wurde', 'Suche die Vergangenheit von wird.', 'Wurde geläutet schildert den Vorgang in der Vergangenheit.'),
        pick('syntax', '„Die Glocke läutet, weil die Krabbe zappelt.“ Welche Funktion hat der weil-Satz?', 'Kausalsatz', 'Relativsatz', 'Subjektsatz', 'Er beantwortet die Frage Warum.', 'Der Nebensatz benennt die tatsächliche Ursache des Läutens.'),
      ],
      reveal: 'Du löst den Knoten. Der letzte Glockenton wird zu einem leisen Ticken. Achtmal. Brumm sieht auf die Treppe. „Rückwärts kann ich nicht. Da werde ich seekrank.“',
    },
    {
      text: 'Eine Luftblase öffnet sich wie ein Buch. Darin schwimmt eine Anleitung für den Rücktransport von Meeren. Eine hungrige Muschel hat sie in Streifen geknabbert.',
      tasks: [
        build(['Öffne', 'das große', 'Fenster!'], 'Beginne mit dem Auftrag.', 'Öffne fordert dich zu einer Handlung auf.'),
        build(['Zuerst', 'rollt', 'die Welle los.'], 'Beginne mit der Reihenfolge.', 'Nach Zuerst steht das gebeugte Verb rollt.'),
        build(['Jetzt', 'kann', 'Brumm abtauchen.'], 'Das Wort für die Zeit steht vorn.', 'Kann und abtauchen bilden die Satzklammer.'),
        build(['Warte,', 'bis', 'der Hafen', 'voll ist.'], 'Die Anweisung steht vor dem Komma.', 'Die Konjunktion bis leitet den Nebensatz mit ist am Ende ein.'),
        build(['Damit niemand nass wird,', 'sollten', 'alle zurücktreten.'], 'Beginne mit dem Zweck.', 'Der Finalsatz besetzt die erste Stelle. Danach folgt sollten.'),
      ],
      reveal: 'Auf der Rückseite ist ein Zimmer mit drei Haustüren gezeichnet. Eine davon hat eine Wurzel als Klinke.',
    },
  ],
  endings: [
    { label: 'Eine Wasserrutsche bauen', text: 'Dot bohnert die Treppe. Brumm saust auf dem Bauch hinunter. Das Meer hinterher. Der letzte Hering wartet noch oben, bis ihn jemand anschubst.', gift: 'Brumm rutscht heran und bringt einen winzigen gelben Stiefel mit.' },
    { label: 'Einen Mondstrahl ausleihen', text: 'Brumm beißt in den Strahl. Der Mond angelt ihn durchs Fenster hinaus. Am Schwanz hängt eine silberne Schleppe aus Meer, lang genug für eine Hochzeit zwischen zwei Kontinenten.', gift: 'Brumm bringt einen Becher mit einem Tropfen Mondlicht.' },
    { label: 'Das Meer nach Hause summen', text: 'Dein tiefster Ton faltet das Meer zu einer blauen Perle zusammen. Brumm niest sie in den Hafen. Das ganze Dorf bekommt eine kostenlose Fensterwäsche.', gift: 'Brumm bringt eine blaue Perle, die im Takt rollt.' },
  ],
  tell: 'Schreibe als Dot einen Eintrag ins Bordbuch. Nenne das Geräusch, den wahren Grund und eine bessere Regel für den nächsten Alarm.',
};
