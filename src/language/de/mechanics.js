import { pick, write } from '../items.js';

const spell = (...args) => write('spell', ...args);
const verb = (...args) => write('verb', ...args);
const mark = (...args) => pick('marks', ...args);
const speech = (prompt, right, wrong, other, hint, why) =>
  mark('Welche Fassung stimmt? ' + prompt, right, wrong, other, hint, why);

export const mechanics = [
  [
    spell('Viele Hunde, ein …', 'Hund', 'Sprich die Mehrzahl langsam.', 'Bei Hunde hörst du das d. Es bleibt auch am Ende von Hund.'),
    spell('Viele Körbe, ein …', 'Korb', 'Hör auf den Beginn der zweiten Silbe von Körbe.', 'Körbe verrät das b. Aus ö wird in der Einzahl o.'),
    spell('Schreibe das ganze Wort mit m oder mm. Die Tro…el klingt.', 'Trommel', 'Sprich Trom-mel in zwei Silben.', 'Nach dem kurzen o steht hier ein doppeltes m.'),
    spell('Schreibe das ganze Wort mit t oder tt. Ein O…er taucht.', 'Otter', 'Klatsche die Silben Ot-ter.', 'Der kurze Laut vor dem t hilft dir beim Verdoppeln.'),
    verb('Setze lachen ein. Du … so laut!', 'lachst', 'Bei du hörst du am Ende st.', 'An den Stamm lach kommt die Endung st.'),
    verb('Setze tanzen ein. Wir … im Sand.', 'tanzen', 'Sprich das Verb mit wir.', 'Bei wir bleibt die Form hier wie die Grundform.'),
    verb('Setze fliegen ein. Ihr … zum Mond.', 'fliegt', 'Welche Endung passt zu ihr?', 'Bei ihr hängt ein t am Stamm flieg.'),
    verb('Setze lesen ein. Pip … ein Schild.', 'liest', 'Das e verwandelt sich in ie.', 'Es heißt ich lese, aber er liest.'),
    mark('Was gehört ans Ende der Frage „Wo schläft der Fuchs“?', '?', '.', ',', 'Pip möchte etwas wissen.', 'Eine direkte Frage endet mit einem Fragezeichen.'),
    mark('Wie endet ein besonders lauter Warnruf „Vorsicht“?', '!', '?', ',', 'Das soll jeder hören!', 'Das Ausrufezeichen hebt den Warnruf hervor.'),
    mark('Welches Zeichen beendet den Aussagesatz „Der Kahn ist blau“?', '.', '?', ',', 'Der Satz erzählt etwas.', 'Ein einfacher Aussagesatz endet mit einem Punkt.'),
    mark('Was fehlt zwischen den ersten beiden Dingen? Im Korb liegen Brot … Käse und Birnen.', ',', '.', '?', 'Zähle die Dinge einzeln auf.', 'Das Komma trennt Brot und Käse. Vor und brauchst du hier keines.'),
  ], [
    spell('Ein Baum, drei …', 'Bäume', 'In Baum hörst du au. Die Mehrzahl hat einen Umlaut.', 'Bäume gehört zu Baum. Aus au wird äu.'),
    spell('Bilde aus kalt das Nomen mit der Endung e. Die … beißt.', 'Kälte', 'Sprich kalt und prüfe den Umlaut.', 'Kälte kommt von kalt. Den Umlaut schreibst du mit ä.'),
    spell('Setze ss oder ß ein. Schreibe das ganze Wort. Ein Flo… treibt vorbei.', 'Floß', 'Sprich das o lang.', 'Nach dem langen o steht für den scharfen s-Laut hier ß.'),
    spell('Schreibe das ganze Wort mit ss oder ß. Das Ki…en schnarcht.', 'Kissen', 'Sprich das i kurz.', 'Nach dem kurzen i schreibst du in Kissen ss.'),
    verb('Setze gehen ins Präteritum. Der Mond … auf.', 'ging', 'Erzähle in der einfachen Vergangenheit.', 'Gehen wird im Präteritum zu ging.'),
    verb('Ergänze das Perfekt von schwimmen. Sie ist ans Ufer …', 'geschwommen', 'Denke an die Form mit ge und der Endung en.', 'Das Partizip geschwommen hat ein o.'),
    verb('Wie lautet das Präteritum von rufen? Wir … nach Pip.', 'riefen', 'Bei ich heißt es rief.', 'Bei wir endet die Vergangenheitsform auf en.'),
    verb('Setze tragen ins Präsens. Du … die Laterne.', 'trägst', 'Aus a wird hier ä.', 'Bei du ändert sich der Vokal und es kommt st hinzu.'),
    speech('Pip stellt eine Frage.', 'Pip fragt: „Wer klopft?“', 'Pip fragt „Wer klopft?“', 'Pip fragt: „Wer klopft“?', 'Das Fragezeichen gehört zu Pips Worten.', 'Vor der Rede steht ein Doppelpunkt. Die Frage endet vor dem Schlusszeichen.'),
    speech('Dot ruft.', 'Dot ruft: „Land!“', 'Dot ruft: Land!“', 'Dot ruft: „Land“!', 'Umschließe den ganzen Ruf.', 'Der Ausruf samt Ausrufezeichen steht zwischen den Anführungszeichen.'),
    speech('Der Begleitsatz steht vorn.', 'Uhu sagt: „Ich bleibe.“', 'Uhu sagt, „Ich bleibe.“', 'Uhu sagt: „ich bleibe.“', 'Achte auf den Anfang des gesprochenen Satzes.', 'Nach dem Doppelpunkt beginnt der ganze gesprochene Satz groß.'),
    speech('Tilda erzählt.', 'Tilda erzählt: „Es war Nacht.“', 'Tilda erzählt „Es war Nacht.“', 'Tilda erzählt: „Es war Nacht“.', 'Wo endet Tildas Satz?', 'Der Punkt gehört hier vor das schließende Anführungszeichen.'),
  ], [
    spell('Mache aus dunkel und der Endung heit ein Nomen.', 'Dunkelheit', 'Das Wort beginnt mit einem großen D.', 'Wörter mit der Endung -heit sind Nomen. Man schreibt sie groß.'),
    spell('Bilde mit freundlich und der Endung keit ein Nomen.', 'Freundlichkeit', 'Beginne groß und behalte das ch.', 'Die Endung -keit macht aus freundlich ein Nomen.'),
    spell('Bilde mit wandern und der Endung ung ein Nomen.', 'Wanderung', 'Nimm den Stamm wander.', 'Bei Wanderung tritt -ung an den Stamm. Das Nomen beginnt groß.'),
    spell('Verbinde Schiff und Fahrt zu einem einzigen Wort.', 'Schifffahrt', 'Zähle alle f der beiden Wörter.', 'Schiff endet mit zwei f. Fahrt bringt ein drittes mit.'),
    verb('Setze schreiben ins Präteritum. Die Eule … einen Brief.', 'schrieb', 'Aus ei wird ie.', 'Schrieb erzählt in der einfachen Vergangenheit.'),
    verb('Setze das Hilfsverb fürs Perfekt ein. Ihr … schon angekommen.', 'seid', 'Ankommen bildet das Perfekt mit sein.', 'Zu ihr gehört seid. Seit mit t nennt einen Zeitpunkt oder Zeitraum.'),
    verb('Setze nehmen ins Präsens. Du … den letzten Apfel.', 'nimmst', 'Bei du ändern sich der Vokal und die Schreibweise des Stamms.', 'Aus nehmen wird du nimmst. Nach dem kurzen i stehen zwei m.'),
    verb('Ergänze das Perfekt von bringen. Wir haben die Karten zum Steg …', 'gebracht', 'Suche die Form mit ge am Anfang und t am Ende.', 'Bei gebracht ändert sich der Stamm von bring zu brach.'),
    speech('Der Begleitsatz folgt der Frage.', '„Wer da?“, fragt Pip.', '„Wer da?“ fragt Pip.', '„Wer da“, fragt Pip?', 'Die Frage endet in der Rede. Danach folgt noch ein Komma.', 'Das Fragezeichen bleibt stehen. Das Komma trennt den Begleitsatz ab.'),
    speech('Der Begleitsatz folgt der Aussage.', '„Es zieht“, sagt Dot.', '„Es zieht.“ sagt Dot.', '„Es zieht,“ sagt Dot.', 'Suche das Komma nach der Rede.', 'Der Punkt der Aussage entfällt bei nachgestelltem Begleitsatz.'),
    speech('Zähle drei Dinge auf.', 'Ich sehe Sand, Salz und Eis.', 'Ich sehe Sand Salz und Eis.', 'Ich sehe Sand, Salz, und Eis.', 'Wo ersetzt und das Komma?', 'Das erste Paar braucht ein Komma, das zweite verbindet und.'),
    speech('Zähle drei Tätigkeiten auf.', 'Sie liest, lacht und winkt.', 'Sie liest lacht und winkt.', 'Sie liest, lacht, und winkt.', 'Auch Tätigkeiten kannst du aufzählen.', 'Liest und lacht stehen ohne Bindewort nebeneinander und brauchen ein Komma.'),
  ], [
    spell('Setze das oder dass ein. Ich hoffe, … es schneit.', 'dass', 'Lässt sich die Lücke durch dieses ersetzen?', 'Das Bindewort dass leitet den Inhalt der Hoffnung ein.'),
    spell('Setze das oder dass ein. Das Segel, … du nähst, glänzt.', 'das', 'Probiere welches aus.', 'Das bezieht sich auf Segel. Als Relativpronomen hat es nur ein s.'),
    spell('Schreibe lachen passend. Beim … wackelt sein Hut.', 'Lachen', 'Beim bedeutet bei dem.', 'Nach dem versteckten Artikel wird lachen hier als Nomen gebraucht.'),
    spell('Setze neu mit der richtigen Endung ein. Wir entdecken etwas …', 'Neues', 'Hinter etwas wird das Adjektiv hier zum Nomen.', 'Etwas Neues schreibt man groß, weil Neues selbstständig wie ein Nomen steht.'),
    verb('Bilde das Vorgangspassiv im Präsens. Pip öffnet das Tor. Das Tor … geöffnet.', 'wird', 'Verwende werden im Singular.', 'Wird geöffnet beschreibt den Vorgang, ist geöffnet den Zustand.'),
    verb('Bilde das Futur I. Morgen … ich das Rätsel lösen.', 'werde', 'Gesucht ist eine Form von werden.', 'Werde und die Grundform lösen bilden zusammen das Futur I.'),
    verb('Ergänze im Plusquamperfekt. Als der Bus kam, … wir die Karten schon gekauft.', 'hatten', 'Der Kauf lag vor einer anderen Handlung in der Vergangenheit.', 'Hatten gekauft liegt zeitlich vor kam.'),
    verb('Aktiv im Präteritum. Der Brief wurde von Dot gelesen. Dot … den Brief.', 'las', 'Wie heißt lesen in der einfachen Vergangenheit?', 'Im Aktiv wird Dot zum Subjekt. Die Zeitform bleibt gleich.'),
    speech('Der Grund folgt.', 'Er rennt, weil es eilt.', 'Er rennt weil es eilt.', 'Er rennt weil, es eilt.', 'Suche das einleitende Bindewort.', 'Das Komma steht vor dem Nebensatz mit weil.'),
    speech('Die Bedingung steht vorn.', 'Wenn es taut, fahren wir.', 'Wenn es taut fahren wir.', 'Wenn, es taut fahren wir.', 'Finde das Ende des wenn-Satzes.', 'Taut steht am Ende des Nebensatzes. Danach folgt ein Komma.'),
    speech('Eine Zeitangabe schiebt sich ein.', 'Dot winkt, bevor sie geht, noch einmal.', 'Dot winkt bevor sie geht, noch einmal.', 'Dot winkt, bevor sie geht noch einmal.', 'Lass den bevor-Satz probeweise weg.', 'Der eingeschobene Nebensatz braucht links und rechts ein Komma.'),
    speech('Ein Wunsch folgt.', 'Pip will, dass wir bleiben.', 'Pip will dass wir bleiben.', 'Pip will dass, wir bleiben.', 'Der zweite Satzteil beginnt mit dass.', 'Der dass-Satz ist ein Nebensatz. Das Komma steht davor.'),
  ], [
    spell('Schreibe das Fremdwort richtig. Tilda probt im Teater.', 'Theater', 'Auf das T folgt ein stummer Buchstabe.', 'Das griechische Wort beginnt im Deutschen mit Th.'),
    spell('Korrigiere das eine Fremdwort. Wir machen ein Eksperiment.', 'Experiment', 'Welcher Buchstabe steht für ks?', 'In Experiment schreibt man den Laut ks mit x.'),
    spell('Korrigiere das Fremdwort. Dot spielt das Instrument im Orkester.', 'Orchester', 'Der k-Laut wird hier mit zwei Buchstaben geschrieben.', 'Orchester hat in der Mitte ein ch, das hier wie k klingt.'),
    spell('Korrigiere das Fremdwort. Wir proben den Dialog im Musäum.', 'Museum', 'Gesucht ist das Gebäude. Es endet auf eum.', 'Museum schreibt man mit e und u. Die beiden Vokale werden einzeln gesprochen.'),
    verb('Konjunktiv I von sein. Uhu sagt, er … wach.', 'sei', 'Gib Uhus Behauptung wieder.', 'Sei kennzeichnet die indirekte Rede, ohne Uhus Aussage zu bewerten.'),
    verb('Konjunktiv I von haben. Pip behauptet, er … Zeit.', 'habe', 'Nutze den Stamm hab und die Endung e.', 'Die Form habe unterscheidet sich hier vom Indikativ hat.'),
    verb('Konjunktiv I von können. Dot meint, sie … fliegen.', 'könne', 'Nimm die Grundform ohne das letzte n.', 'Könne gibt Dots Aussage indirekt wieder.'),
    verb('Futur II von finden. Bis morgen wird Pip den Schlüssel … haben.', 'gefunden', 'Zwischen wird und haben steht das Partizip II.', 'Wird gefunden haben beschreibt, was zu einem künftigen Zeitpunkt schon abgeschlossen sein wird.'),
    speech('Das Ziel folgt.', 'Sie taucht, um ihn zu retten.', 'Sie taucht um ihn zu retten.', 'Sie taucht um, ihn zu retten.', 'Wo beginnt die Gruppe mit um?', 'Die mit um eingeleitete Infinitivgruppe wird durch ein Komma abgetrennt.'),
    speech('Die Zusatzinformation steht in der Mitte.', 'Pip, der Bote, schläft.', 'Pip der Bote, schläft.', 'Pip, der Bote schläft.', 'Lass die nähere Beschreibung ganz weg.', 'Die nachgestellte Erläuterung der Bote steht zwischen zwei Kommas.'),
    speech('Der Infinitiv steht vorn.', 'Ohne zu zögern, springt Dot.', 'Ohne zu zögern springt Dot.', 'Ohne, zu zögern springt Dot.', 'Die Gruppe beginnt mit ohne.', 'Eine durch ohne eingeleitete Infinitivgruppe grenzt man mit Komma ab.'),
    speech('Der Relativsatz ist eingeschoben.', 'Das Rad, das hakt, steht still.', 'Das Rad das hakt, steht still.', 'Das Rad, das hakt steht still.', 'Im Hauptsatz steht nur Das Rad steht still.', 'Ein eingeschobener Relativsatz braucht zwei Kommas.'),
  ],
];
