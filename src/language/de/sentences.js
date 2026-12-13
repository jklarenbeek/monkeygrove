import { pick } from '../items.js';
import { build } from './standards.js';

const kind = (...args) => pick('class', ...args);
const find = (...args) => pick('syntax', ...args);
const word = (sentence, type, right, wrong, other, hint, why) =>
  kind(`${sentence} Welches Wort ist ${type}?`, right, wrong, other, hint, why);
const part = (sentence, question, right, wrong, other, hint, why) =>
  find(sentence + ' ' + question, right, wrong, other, hint, why);

export const sentences = [
  [
    word('Eine Wolke tanzt.', 'ein Nomen', 'Wolke', 'Eine', 'tanzt', 'Was kannst du am Himmel sehen?', 'Eine ist der Artikel zum Nomen Wolke.'),
    word('Der rote Hut fliegt.', 'ein Adjektiv', 'rote', 'Hut', 'fliegt', 'Wie sieht der Hut aus?', 'Rote beschreibt die Farbe des Hutes.'),
    word('Das Segel flattert.', 'ein Verb', 'flattert', 'Das', 'Segel', 'Was tut das Segel?', 'Flattert bezeichnet eine Tätigkeit. Die Grundform heißt flattern.'),
    word('Kleine Frösche singen.', 'ein Adjektiv', 'Kleine', 'Frösche', 'singen', 'Auch ein Adjektiv kann am Satzanfang stehen.', 'Kleine beschreibt die Frösche und ist am Satzanfang großgeschrieben.'),
    part('Im Gras raschelt ein Igel.', 'Wer raschelt?', 'ein Igel', 'Im Gras', 'raschelt', 'Suche ein Tier.', 'Ein Igel ist das Subjekt. Es steht hier ganz hinten.'),
    part('Die Krabbe winkt am Kai.', 'Was tut die Krabbe?', 'winkt', 'Die Krabbe', 'am Kai', 'Mach die Bewegung nach.', 'Winkt sagt dir, was geschieht. Es ist das Prädikat.'),
    part('Den Brief trägt der Wind.', 'Wer trägt den Brief?', 'der Wind', 'Den Brief', 'trägt', 'Frage nach dem Träger.', 'Der Wind ist das Subjekt, auch wenn der Brief zuerst genannt wird.'),
    part('Die vielen Fische hüpfen.', 'Welcher ganze Teil antwortet auf die Frage „Wer hüpft?“', 'Die vielen Fische', 'vielen', 'hüpfen', 'Nimm die Begleiter mit.', 'Alle drei Wörter bilden zusammen das Subjekt.'),
    build(['Der', 'Dachs', 'schnarcht.'], 'Beginne mit dem Artikel.', 'Der und Dachs gehören zusammen. Schnarcht sagt, was der Dachs tut.'),
    build(['Ein kleiner', 'Wal', 'niest.'], 'Vorne steht die Beschreibung.', 'Ein kleiner Wal ist das Subjekt.'),
    build(['Heute', 'regnet', 'es.'], 'Beginne mit der Zeit.', 'Nach Heute folgt im Aussagesatz das Verb regnet.'),
    build(['Wo', 'wohnt', 'Pip?'], 'Suche zuerst das Fragewort.', 'In dieser Frage folgt das Verb direkt auf Wo.'),
  ], [
    word('Sie öffnet den Korb.', 'ein Pronomen', 'Sie', 'öffnet', 'den', 'Wer könnte gemeint sein?', 'Sie ersetzt hier den Namen einer Person.'),
    word('Am Ufer liegt eine Feder.', 'ein unbestimmter Artikel', 'eine', 'liegt', 'Feder', 'Die Feder ist noch unbekannt.', 'Eine begleitet Feder, ohne eine bestimmte Feder zu nennen.'),
    word('Wir danken dem Fischer.', 'ein bestimmter Artikel', 'dem', 'Wir', 'Fischer', 'Suche den Begleiter von Fischer.', 'Dem ist eine Form des bestimmten Artikels der.'),
    word('Der Fischer grüßt uns.', 'ein Personalpronomen', 'uns', 'Der', 'grüßt', 'Suche ein Wort für mehrere Personen.', 'Uns steht für die Sprechergruppe.'),
    part('Nachts schläft der Hafen.', 'Welcher Teil gibt die Zeit an?', 'Nachts', 'schläft', 'der Hafen', 'Frage mit Wann.', 'Nachts antwortet auf die Frage nach der Zeit.'),
    part('Unter der Brücke wartet Dot.', 'Wo wartet Dot?', 'Unter der Brücke', 'der Brücke', 'wartet', 'Nimm das Wort für die Lage mit.', 'Unter der Brücke lässt sich als Ganzes verschieben.'),
    part('Pip hat lange geschlafen.', 'Welche Wörter bilden das Prädikat?', 'hat geschlafen', 'lange geschlafen', 'Pip hat', 'Suche beide Verbteile.', 'Das Hilfsverb hat und das Partizip geschlafen bilden zusammen das Prädikat.'),
    part('Einen goldenen Ring findet Uhu.', 'Was findet Uhu?', 'Einen goldenen Ring', 'goldenen', 'Uhu', 'Suche die ganze Wortgruppe.', 'Das Objekt kannst du als Ganzes hinter Uhu stellen.'),
    build(['Am Abend', 'kommt', 'der Zug.'], 'Die Zeitangabe steht vorn.', 'Am Abend ist ein Satzglied. Das Verb folgt an zweiter Stelle.'),
    build(['Hinter dem Haus', 'blühen', 'Rosen.'], 'Beginne mit der Ortsangabe.', 'Das Verb folgt auf die ganze Ortsangabe.'),
    build(['Hast', 'du', 'gewonnen?'], 'Diese Frage beginnt mit dem Hilfsverb.', 'Das Partizip steht am Ende der Entscheidungsfrage.'),
    build(['Der Fährmann', 'legt', 'ab.'], 'Lege den Teil ab ganz nach hinten.', 'Das Verb ablegen wird hier getrennt.'),
  ], [
    word('Das mutige Kind taucht.', 'ein Adjektiv', 'mutige', 'Kind', 'taucht', 'Suche eine Eigenschaft.', 'Mutige kannst du steigern, etwa zu mutigere.'),
    word('Ihre Flasche schwimmt.', 'ein Possessivartikel', 'Ihre', 'Flasche', 'schwimmt', 'Wer besitzt die Flasche?', 'Ihre begleitet das Nomen und drückt Zugehörigkeit aus.'),
    word('Die Eule gibt ihm Brot.', 'ein Personalpronomen', 'ihm', 'Eule', 'gibt', 'Frage nach dem Empfänger.', 'Ihm ersetzt den Namen eines Empfängers im Dativ.'),
    word('Das Warten dauert lange.', 'das gebeugte Verb', 'dauert', 'Warten', 'lange', 'Verändere die Zeitform.', 'Aus dauert wird dauerte. Warten ist hier als Nomen gebraucht.'),
    part('Tilda leiht dem Käfer eine Lupe.', 'Was ist das Dativobjekt?', 'dem Käfer', 'eine Lupe', 'Tilda', 'Frage mit Wem.', 'Dem Käfer antwortet auf die Frage nach dem Empfänger.'),
    part('Dem Koch bringt Pip den Löffel.', 'Was ist das Akkusativobjekt?', 'den Löffel', 'Dem Koch', 'Pip', 'Wen oder was bringt Pip?', 'Den Löffel steht im vierten Fall. Dem Koch steht im dritten.'),
    part('Jeden Abend übt Uhu im Turm.', 'Welche Angabe nennt die Zeit?', 'Jeden Abend', 'im Turm', 'übt', 'Wann übt Uhu?', 'Jeden Abend nennt den Zeitpunkt und ist trotz Akkusativ kein Objekt.'),
    part('Der Vogel fliegt am Freitag nach Passau.', 'Was gibt die Richtung an?', 'nach Passau', 'am Freitag', 'Der Vogel', 'Frage mit Wohin.', 'Die Ortsangabe nach Passau beschreibt hier das Ziel.'),
    build(['Nach der Pause', 'räumt', 'Pip alles auf.'], 'Wo beginnt die Klammer von aufräumen?', 'Räumt und auf umschließen den Rest des Satzes nach der Zeitangabe.'),
    build(['Unsere Fähre', 'hat', 'gerade angelegt.'], 'Suche zuerst das Subjekt.', 'Hat und angelegt bilden die Satzklammer im Perfekt.'),
    build(['Warum', 'hat', 'die Uhr geschwiegen?'], 'Setze das Hilfsverb direkt hinter das Fragewort.', 'Die Frage endet mit dem Partizip geschwiegen.'),
    build(['Mit etwas Glück', 'können', 'wir starten.'], 'Beginne mit der Angabe zum Glück.', 'Das Modalverb steht an zweiter Stelle. Starten schließt die Klammer.'),
  ], [
    word('Während der Fahrt schläft Pip.', 'eine Präposition', 'Während', 'der', 'schläft', 'Suche das Wort vor der Nomengruppe.', 'Während steht hier vor der Fahrt und bezeichnet ein zeitliches Verhältnis.'),
    word('Dot bleibt, obwohl es regnet.', 'eine Konjunktion', 'obwohl', 'bleibt', 'es', 'Suche das Bindewort am Anfang des Nebensatzes.', 'Obwohl leitet einen Nebensatz ein, der einen Gegengrund nennt.'),
    word('Wir gehen durch den Wald.', 'eine Präposition', 'durch', 'Wir', 'den', 'Welches Wort verlangt hier den Akkusativ?', 'Durch steht vor den Wald und gibt den Weg an.'),
    word('Pip liest, während Tilda schläft.', 'eine Konjunktion', 'während', 'liest', 'Tilda', 'Hier verbindet ein Wort zwei Teilsätze.', 'Während leitet hier einen Nebensatz mit einem eigenen Verb ein.'),
    part('Dot wartet auf den Bus.', 'Welcher Teil ist ein Präpositionalobjekt?', 'auf den Bus', 'Dot', 'wartet', 'Worauf wartet Dot?', 'Warten auf verbindet das Verb fest mit der Präposition auf.'),
    part('Wir bleiben, weil der Weg vereist ist.', 'Welcher Teil nennt den Grund?', 'weil der Weg vereist ist', 'Wir bleiben', 'der Weg', 'Frage mit Warum.', 'Der weil-Satz erklärt die Ursache für das Bleiben.'),
    part('Uhu hofft, dass du kommst.', 'Welcher Teil antwortet auf „Was hofft Uhu?“', 'dass du kommst', 'Uhu', 'du', 'Suche den vollständigen Inhalt der Hoffnung.', 'Der ganze Nebensatz übernimmt die Rolle des Objekts.'),
    part('Vor dem Haus wird ein Zelt aufgebaut.', 'Was ist das Subjekt im Passiv?', 'ein Zelt', 'Vor dem Haus', 'wird aufgebaut', 'Was wird aufgebaut?', 'Ein Zelt steht im Nominativ. Wer das Zelt aufbaut, bleibt offen.'),
    build(['Dot winkt,', 'weil', 'sie uns', 'sieht.'], 'Der Grund steht hinten.', 'Im weil-Satz steht sieht am Ende.'),
    build(['Bevor es dunkel wird,', 'kehren', 'wir um.'], 'Setze den ganzen Nebensatz nach vorn.', 'Auf den vorangestellten Nebensatz folgt das gebeugte Verb des Hauptsatzes.'),
    build(['Pip weiß,', 'dass', 'der Wind', 'dreht.'], 'Beginne mit Pip und setze das Bindewort hinter das Komma.', 'Dass schickt dreht ans Ende des Nebensatzes.'),
    build(['Obwohl es schneit,', 'blüht', 'der Klee.'], 'Beginne mit dem Widerspruch.', 'Nach dem ersten Teilsatz folgt sofort blüht.'),
  ], [
    kind('„Das ist meins!“ Welche Aufgabe hat Das?', 'Demonstrativpronomen', 'Relativpronomen', 'Artikel', 'Jemand zeigt auf einen Gegenstand.', 'Das steht selbstständig und weist auf etwas hin.'),
    kind('Das Boot, das glänzt, ist neu. Was ist das zweite das?', 'Relativpronomen', 'Artikel', 'Konjunktion', 'Lässt es sich durch welches ersetzen?', 'Das leitet einen Relativsatz ein und verweist auf Boot.'),
    kind('Dort steht Pip, dessen Tasche singt. Was ist dessen?', 'Relativpronomen im Genitiv', 'Personalpronomen im Dativ', 'Artikel im Nominativ', 'Wessen Tasche singt?', 'Dessen bezieht sich auf Pip und zeigt die Zugehörigkeit im Genitiv.'),
    kind('„Diese hier nehme ich.“ Was ist Diese?', 'Demonstrativpronomen', 'Personalpronomen', 'Relativpronomen', 'Die Sprecherin wählt etwas durch Zeigen aus.', 'Diese steht für ein bestimmtes Ding und hebt es hervor.'),
    part('Dass die Uhr schweigt, wundert mich.', 'Welche Funktion hat der dass-Satz?', 'Subjektsatz', 'Objektsatz', 'Relativsatz', 'Was wundert mich?', 'Der ganze Nebensatz ist das Subjekt von wundert.'),
    part('Ich merke, dass die Uhr schweigt.', 'Welche Funktion hat der dass-Satz?', 'Objektsatz', 'Subjektsatz', 'Temporalsatz', 'Was merke ich?', 'Ich ist bereits das Subjekt. Der Nebensatz nennt den Inhalt der Wahrnehmung.'),
    part('Da der Pegel steigt, legt das Boot ab.', 'Welche Beziehung drückt der Nebensatz aus?', 'Ursache', 'Zweck', 'Bedingung', 'Ersetze Da durch Weil.', 'Der Kausalsatz erklärt den Grund für die Abfahrt.'),
    part('Pip schreibt, damit wir ihn finden.', 'Was drückt der Nebensatz aus?', 'Absicht', 'Ursache', 'Gegensatz', 'Frage mit Wozu.', 'Der Finalsatz nennt das Ziel, das Pip erreichen möchte.'),
    build(['Der Brief,', 'den Tilda trägt,', 'duftet', 'nach Zimt.'], 'Die Beschreibung folgt direkt auf Brief.', 'Der Relativsatz steht zwischen dem Nomen Brief und dem Prädikat duftet.'),
    build(['Wer die Spur findet,', 'darf', 'die Tür öffnen.'], 'Beginne mit dem Subjektsatz.', 'Der wer-Satz besetzt die erste Stelle des Hauptsatzes.'),
    build(['Uhu behauptet,', 'die Zeit', 'sei', 'stehen geblieben.'], 'Setze die Zeit vor sei.', 'Nach dem Komma folgt indirekte Rede mit sei an zweiter Stelle.'),
    build(['Um die Fähre zu erreichen,', 'muss', 'Pip rennen.'], 'Stelle den Zweck voran.', 'Die Infinitivgruppe nimmt die erste Stelle ein. Darauf folgt muss.'),
  ],
];
