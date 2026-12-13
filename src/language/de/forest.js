import { pick, write } from '../items.js';
import { build } from './standards.js';

export const forest = {
  title: 'Der Wald ohne Namen',
  hook: 'Dein Name ist mit der Post verschwunden. Empfänger ist ein Baum.',
  gates: ['Ein Dorfbrief oder Brumm aus dem Meer', 'Der Uhrturm oder deine Inselmelodie'],
  pages: [
    {
      text: 'Auf deinem Ausweis juckt ein Buchstabe. Dann kriegt dein Name sechs Beine und springt in den Briefkasten. Rülps! Ein Maulwurf in Postuniform lüftet die Mütze. „Gestatten? Nur Handwäsche. Steht so in meinem Kragen.“ Sein Namensschild ist leer.',
      tasks: [
        pick('read', 'Woher hat der Bote seinen seltsamen Namen?', 'Aus dem Kragen', 'Vom Briefkasten', 'Vom Ausweis', 'Wo hat er nachgelesen?', 'Er hat die Waschanleitung im Kragen für seinen Namen gehalten.'),
        write('spell', 'Ein Schild, viele …', 'Schilder', 'Verlängere das Wort mit er.', 'Im Plural Schilder hörst du das d von Schild.'),
        pick('syntax', '„Der Bote zeigt dir seinen Kragen.“ Was ist das Dativobjekt?', 'dir', 'seinen Kragen', 'Der Bote', 'Wem zeigt er den Kragen?', 'Dir nennt den Empfänger und steht im dritten Fall.'),
        write('spell', 'Setze das oder dass ein. Ich glaube, … der Bote seinen Namen sucht.', 'dass', 'Lässt sich welches einsetzen?', 'Das Bindewort dass leitet den Inhalt des Gedankens ein.'),
        write('verb', 'Gib die Auskunft indirekt wieder. Der Bote sagt, er … Nur Handwäsche. Nutze heißen im Konjunktiv I.', 'heiße', 'Hänge e an den Stamm heiß.', 'Heiße gibt die sonderbare Behauptung des Boten wieder.'),
      ],
      reveal: 'Der Kasten spuckt eine Quittung aus. „Ziel: letzter Ahorn. Porto: ein Geheimnis.“',
    },
    {
      text: 'Im letzten Ahorn schluchzt jemand nach dem Alphabet. „Aaa! B-b-b! Ceee!“ Der Bote beugt sich zum Briefschlitz. „Mein Geheimnis? Ich fürchte mich vor dem Q. Es zieht immer etwas hinter sich her.“ Hinter der Rinde quietscht ein Rad.',
      tasks: [
        write('verb', 'Setze ziehen ein. Das Q … etwas hinter sich her.', 'zieht', 'Es heißt ich ziehe und es …', 'Die Form zieht endet auf t und behält das h.'),
        pick('marks', 'Wie notierst du das Geräusch als wörtliche Rede?', 'Der Baum ruft: „Aaa!“', 'Der Baum ruft „Aaa!“', 'Der Baum ruft: „Aaa“!', 'Der ganze Ruf steht zwischen den Anführungszeichen.', 'Der Doppelpunkt kündigt die Rede an. Das Ausrufezeichen gehört zum Ruf.'),
        pick('meaning', 'Was macht den Witz mit dem Q möglich?', 'Der Strich am Q sieht wie ein Griff aus.', 'Das Q ist ein Vokal.', 'Q klingt wie ein Rad.', 'Betrachte die Form des Buchstabens.', 'Der kleine Strich bekommt im Wald eine zweite Aufgabe als Griff.'),
        pick('read', 'Warum vertraut der Bote dem Baum ausgerechnet seine Angst an?', 'Das Geheimnis bezahlt das Porto.', 'Er möchte den Baum fällen.', 'Die Post ist geschlossen.', 'Erinnere dich an die Quittung. Das Porto war ein Geheimnis.', 'Seine Beichte löst die Forderung des Briefkastens ein.'),
        pick('syntax', '„Da der Bote Angst hat, flüstert er.“ Was leistet der erste Teilsatz?', 'Er nennt einen Grund.', 'Er nennt ein Ziel.', 'Er beschreibt eine Folge.', 'Ersetze Da durch Weil.', 'Der Kausalsatz erklärt das Flüstern.'),
      ],
      reveal: 'Ein kleines Q rollt heraus. An seinem Schwänzchen hängt ein Leiterwagen voller Gläser. Auf einem steht dein Geburtsdatum.',
    },
    {
      text: 'In einem Glas macht dein Name Kniebeugen. Die Tintenmotte Tilda hält den Deckel fest. „Ich musste alle Namen einsperren. Unter den Wurzeln ruft jemand einen nach dem anderen. Wer antwortet, muss der Stimme folgen.“ Im Dunkeln klackern zwei viel zu große Stiefel.',
      tasks: [
        pick('class', '„Der schwere Deckel wackelt.“ Welches Wort beschreibt den Deckel?', 'schwere', 'Deckel', 'wackelt', 'Frage mit Wie ist der Deckel?', 'Das Adjektiv schwere nennt eine Eigenschaft.'),
        pick('read', 'Wovor will Tilda die Namen schützen?', 'Vor dem Ruf unter den Wurzeln', 'Vor einer Rechenaufgabe', 'Vor der Sonne', 'Was geschieht, wenn jemand antwortet?', 'Tilda fürchtet, dass alle der Stimme folgen müssen.'),
        write('verb', 'Schreibe im Präteritum. Tilda … den Deckel fest. Nutze halten.', 'hielt', 'Das a wird zu ie.', 'Hielt und fest gehören zum trennbaren Verb festhalten.'),
        write('verb', 'Ergänze das Vorgangspassiv im Präsens. Die Namen … von Tilda bewacht.', 'werden', 'Achte auf die Mehrzahl.', 'Werden bewacht beschreibt, was mit den Namen geschieht.'),
        pick('read', 'Was bewirkt das Klackern am Schluss?', 'Wir hören jemanden, bevor wir ihn sehen.', 'Wir erfahren den Namen des Rufers.', 'Die Gefahr ist geklärt.', 'Was weißt du über die Person in den Stiefeln?', 'Das Geräusch kündigt eine unbekannte Gestalt an und lässt ihre Identität offen.'),
      ],
      reveal: 'In den Stiefeln steckt ein winziger Ahorn. „Hat jemand meine Mama gesehen? Ich bin beim Verstecken zu weit gewachsen.“',
    },
    {
      text: 'Auf dem Pflanzenschild steht „Nur meine Familie kennt meinen Kosenamen“. Unter den Wurzeln singt es: „Komm heim, Wackelblatt!“ Der kleine Ahorn lässt das Schild fallen. „Mama!“ Seine Wurzeln sprengen die Stiefel. Ein Schnürsenkel winkt zum Abschied.',
      tasks: [
        pick('meaning', 'Was ist Wackelblatt hier?', 'Ein liebevoller Name', 'Ein Schuh', 'Eine Adresse', 'Wer ruft so nach dem Baum?', 'Ein Kosename zeigt die Zuneigung der Familie.'),
        pick('source', 'Welcher Hinweis auf dem Schild hilft, die Stimme zu erkennen?', 'Nur die Familie kennt den Kosenamen.', 'Der Baum trägt Stiefel.', 'Das Schild fällt zu Boden.', 'Vergleiche das Schild mit dem Ruf.', 'Der Kosename im Ruf passt zum Satz über die Familie.'),
        pick('read', 'Was hat Tilda offenbar missverstanden?', 'Eine Mutter suchte ihr Kind.', 'Der Baum wollte Briefträger werden.', 'Der Bote rief nach Stiefeln.', 'Vergleiche ihre Warnung mit der Antwort Mama.', 'Die Antwort des kleinen Ahorns gibt der unheimlichen Stimme einen fürsorglichen Grund.'),
        pick('class', '„Unter den Wurzeln singt es.“ Was ist Unter hier?', 'Präposition', 'Pronomen', 'Verb', 'Es nennt die Lage und steht vor einer Wortgruppe.', 'Unter verbindet die Ortsangabe mit dem Geschehen.'),
        pick('edit', 'Welcher Bericht gibt nur wieder, was du hören konntest?', 'Eine Stimme rief Wackelblatt, der Ahorn antwortete mit Mama.', 'Die Stimme war sicher ungefährlich.', 'Die Mutter wusste längst alles.', 'Trenne Wortlaut von Deutung.', 'Der Bericht nennt beide hörbaren Äußerungen und vermeidet eine Vermutung über Gedanken.'),
      ],
      reveal: 'Dein Name krabbelt zurück auf den Ausweis. Der Bote liest sein Schild. „Pip. Schade. Nur Handwäsche klang irgendwie vornehmer.“ Die anderen Namen warten noch.',
    },
    {
      text: 'Unter einem Stiefel tickt eine Postkarte. Acht Schläge. Eine winzige Schere hat die letzte Zeile zerschnitten. Am Rand klebt ein Körnchen Meersalz. Kannst du die Nachricht der Krabbe wieder zusammensetzen?',
      tasks: [
        build(['Suche', 'die alte', 'Wurzel!'], 'Beginne mit der Aufforderung.', 'Suche steht als Befehlsform an erster Stelle.'),
        build(['Unter dem Baum', 'liegt', 'mein Schlüssel.'], 'Beginne mit dem Versteck.', 'Die ganze Ortsangabe steht vor dem Verb liegt.'),
        build(['Heute Nacht', 'grabe', 'ich den Schlüssel aus.'], 'Beginne mit der Zeit.', 'Grabe und aus bilden zusammen das Verb ausgraben.'),
        build(['Ich warte,', 'bis', 'die Wurzel', 'leuchtet.'], 'Der bis-Satz nennt das Ende der Wartezeit.', 'Im Nebensatz schließt leuchtet den Satz ab.'),
        build(['Der Schlüssel,', 'den du suchst,', 'liegt', 'unter der Rinde.'], 'Stelle den Relativsatz direkt hinter Schlüssel.', 'Den bezieht sich auf Schlüssel und ist das Objekt zu suchst.'),
      ],
      reveal: 'Die Briefmarke rollt sich auf. Darunter liegt ein Schlüsselloch, gerade groß genug für ein Sandkorn.',
    },
  ],
  endings: [
    { label: 'Die Gläser öffnen', text: 'Namen schweben wie Pusteblumenschirmchen davon. Pip fängt seinen zweimal und ein fremdes Q gleich mit. Seitdem hat er Schluckauf in Schönschrift.', gift: 'Tilda trägt ein Glas voll Kichern. Der Deckel sitzt locker.' },
    { label: 'Die Namen verschicken', text: 'Jeder Umschlag findet von allein nach Hause. Einer kreist dreimal um Pip und landet auf seiner Nase. „Danke, Herr Handwäsche.“', gift: 'Tilda segelt auf einem gefalteten Dankesbrief herbei.' },
    { label: 'Die Namen unter den Bäumen singen', text: 'Du singst jeden Namen. Der ganze Wald antwortet „Hier!“ Zuletzt meldet sich eine leise Stimme aus deiner Tasche. Es ist das fehlende achte Ticken.', gift: 'Auf Tildas Flügel klebt ein Brief, der von selbst singt.' },
  ],
  tell: 'Schreibe als Pip eine Postkarte an Wackelblatt. Verrate, welcher Hinweis dir geholfen hat. Lass auch das Q zu Wort kommen.',
};
