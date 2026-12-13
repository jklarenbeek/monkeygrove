import { pick, write } from '../items.js';
import { build } from './standards.js';

export const tower = {
  title: 'Der dreizehnte Glockenschlag',
  hook: 'Dein Schatten hat gekündigt. Morgen fällt bis auf Weiteres aus.',
  gates: ['Drei Signale aus der Mondbucht oder der Wald', 'Die Laternenwerkstatt, Brumm oder deine Inselmelodie'],
  pages: [
    {
      text: 'Die Sonne geht auf. Du gähnst. Die Sonne geht auf. Du gähnst. Die Sonne geht auf. Diesmal erwischst du deinen Schatten auf der Flucht in den Uhrturm. Auf seinem Schild steht „Ich kündige! Du gähnst und ich kriege ein Loch im Kopf.“ Am Steg wartet eine Krabbe mit Koffer.',
      tasks: [
        pick('read', 'Wohin läuft dein Schatten?', 'In den Uhrturm', 'An den Steg', 'In einen Koffer', 'Suche die Stelle nach dem dritten Sonnenaufgang.', 'Der Schatten flieht in den Turm. Am Steg ist die Krabbe.'),
        write('spell', 'Ein Loch, viele …', 'Löcher', 'Aus o wird ein Umlaut.', 'In Löcher hörst du den Umlaut ö und die Endung er.'),
        pick('meaning', 'Was meint dein Schatten mit „Ich kündige“?', 'Er will seine Arbeit aufgeben.', 'Er gibt die Uhrzeit an.', 'Er verpasst ein Schiff.', 'Denke an seine tägliche Aufgabe.', 'Kündigen bedeutet hier, das Arbeitsverhältnis zu beenden.'),
        write('spell', 'Setze gähnen richtig ein. Vom … werde ich müde.', 'Gähnen', 'Vom enthält den Artikel dem.', 'Das Verb ist hier als Nomen gebraucht und beginnt groß.'),
        pick('read', 'Was macht der wiederholte erste Satz beim Lesen spürbar?', 'Die Zeit springt immer wieder zurück.', 'Die Reise dauert Jahre.', 'Der Turm wird abgerissen.', 'Wie oft beginnt der Morgen?', 'Die Wiederholung lässt dich die Zeitschleife selbst erleben.'),
      ],
      reveal: 'Der Schatten faltet sein Schild zu einem Papierflieger. Der umkreist die Krabbe dreimal und verschwindet im Zifferblatt.',
    },
    {
      text: 'Uhu bewacht den Aufzug im Streifenschlafanzug. Sein Schnurrbart ist aus Zahnpasta. „Die Knöpfe sind vertauscht. Ich drücke Dienstag und steige an meinem sechsten Geburtstag aus. Da musste ich den grässlichen Möhrenkuchen noch einmal essen!“ Es gibt einen einzigen blank polierten Knopf. Darauf steht JETZT.',
      tasks: [
        pick('class', '„Der blanke Knopf glänzt.“ Welches Wort ist das Verb?', 'glänzt', 'blanke', 'Knopf', 'Was tut der Knopf?', 'Glänzt lässt sich verändern, etwa zu glänzte.'),
        pick('syntax', '„Im Aufzug wartet Uhu.“ Was ist die Ortsangabe?', 'Im Aufzug', 'wartet', 'Uhu', 'Frage mit Wo.', 'Im Aufzug lässt sich als Ganzes ans Satzende verschieben.'),
        write('spell', 'Setze Geburtstag und Kuchen mit dem verbindenden s zusammen.', 'Geburtstagskuchen', 'Behalte das g und füge vor Kuchen das s ein.', 'Das Fugen-s verbindet die zwei Nomen zu Geburtstagskuchen.'),
        pick('read', 'Was verrät der besonders blanke Knopf vermutlich?', 'Er wird oft gedrückt.', 'Er ist aus Kuchen.', 'Er ist kaputt.', 'Was geschieht, wenn viele Finger über Metall reiben?', 'Häufige Berührung kann die Oberfläche blank polieren.'),
        write('verb', 'Konjunktiv I von müssen. Uhu klagt, er … den Kuchen noch einmal essen.', 'müsse', 'Suche die Form mit ü und der Endung e.', 'Müsse signalisiert, dass du Uhus Klage wiedergibst.'),
      ],
      reveal: 'Du drückst JETZT. Der Aufzug kommt voller Socken von gestern. Eine ist noch warm.',
    },
    {
      text: 'Durch einen Spalt siehst du, wie dein Schatten an einer schwarzen Schnur zieht. Dreizehn Schläge. Sonnenaufgang. Die Krabbe stellt den Koffer ab und seufzt. Ein Stück ihrer Fahrkarte weht zu dir. „Einfache Fahrt. Abreise morgen.“',
      tasks: [
        pick('source', 'Wann soll die Krabbe laut Karte abreisen?', 'Morgen', 'Heute', 'Gestern', 'Lies nach dem Wort Abreise.', 'Auf dem Papier steht morgen.'),
        pick('read', 'Warum kann die Krabbe nicht abreisen?', 'Der gleiche Morgen beginnt immer neu.', 'Sie hat keinen Koffer.', 'Sie fährt nur nachts.', 'Wann wird aus morgen heute?', 'Die Zeitschleife verhindert, dass der nächste Tag beginnt.'),
        write('verb', 'Setze ziehen ins Präteritum. Der Schatten … an der Schnur.', 'zog', 'Aus ie wird o.', 'Zog erzählt in der einfachen Vergangenheit vom Zug an der Schnur.'),
        pick('class', '„Die Uhr schlägt, sobald er zieht.“ Welche Wortart hat sobald?', 'Konjunktion', 'Artikel', 'Nomen', 'Es verbindet zwei zeitlich verknüpfte Ereignisse.', 'Sobald leitet hier einen zeitlichen Nebensatz ein.'),
        pick('syntax', '„Er zieht an der Schnur, damit sie bleibt.“ Was drückt der Nebensatz aus?', 'Einen Zweck', 'Eine Zeitangabe', 'Einen Vergleich', 'Frage nach dem Ziel der Handlung.', 'Damit leitet einen Finalsatz ein. Das Bleiben ist beabsichtigt.'),
      ],
      reveal: '„Nur noch einen Tag“, flüstert dein Schatten. „Bis ich mich verabschieden kann.“ Die Schnur hat ihm schon ein Loch in die Hand gerieben.',
    },
    {
      text: 'Unter der Uhr liegen zwei Zettel. Auf dem ersten steht „Ich komme nie wieder.“ Der Papierflieger hebt einen Flügel. Darunter steht auf dem zweiten „Mein Stift hat eine Zeile übersprungen! Es sollte heißen: Ich vergesse dich nie. Ich komme wieder.“',
      tasks: [
        write('verb', 'Setze kommen ein. Du … wieder.', 'kommst', 'Behalte beide m vor der Endung st.', 'Der Stamm komm bleibt in kommst erhalten.'),
        pick('source', 'Welches Versprechen macht die Krabbe auf dem zweiten Zettel?', 'Sie kommt wieder.', 'Sie bleibt für immer.', 'Sie verkauft den Koffer.', 'Lies den letzten Satz.', 'Der zweite Zettel berichtigt den ersten und verspricht die Rückkehr.'),
        pick('edit', 'Welche Kurzfassung gibt die Berichtigung genau wieder?', 'Ich denke an dich und kehre zurück.', 'Ich komme nie zurück.', 'Ich werde dich vergessen.', 'Behalte beide Versprechen.', 'Die neue Fassung bewahrt das Erinnern und die Rückkehr.'),
        pick('marks', 'Wie fasst du die Nachricht korrekt zusammen?', 'Sie schreibt, dass sie wiederkommt.', 'Sie schreibt dass, sie wiederkommt.', 'Sie schreibt dass sie wiederkommt.', 'Wo beginnt der Nebensatz?', 'Vor dem Bindewort dass trennt ein Komma den Nebensatz ab.'),
        pick('read', 'Warum verändert der zweite Zettel die Bedeutung von nie?', 'Es verneint jetzt das Vergessen.', 'Es verneint noch immer die Rückkehr.', 'Es bezeichnet eine Uhrzeit.', 'Suche in jeder Fassung das Verb bei nie.', 'Aus der verweigerten Rückkehr wird das Versprechen, den Freund im Gedächtnis zu behalten.'),
      ],
      reveal: 'Dein Schatten lässt los. Die Uhr hustet einen überzähligen Glockenschlag in deine Hand. Er ist weich wie ein Pfirsich und tickt achtmal.',
    },
    {
      text: 'Beim achten Ticken öffnet sich ein Fach mit einem Messingschlüssel. Seine Zähne wackeln wie Milchzähne. Auf jedem steht ein Teil des Satzes, den dein Schatten nie über die Lippen gebracht hat.',
      tasks: [
        build(['Komm', 'bald', 'zurück!'], 'Beginne mit dem Wunsch als Aufforderung.', 'Komm und zurück bilden das Verb zurückkommen.'),
        build(['Am Steg', 'warte', 'ich.'], 'Beginne mit dem Ort.', 'Die Ortsangabe kann als Satzglied ganz vorn stehen.'),
        build(['Gestern', 'habe', 'ich dich vermisst.'], 'Beginne mit dem vergangenen Tag.', 'Habe und vermisst bilden das Perfekt.'),
        build(['Ich glaube dir,', 'weil', 'du es', 'versprichst.'], 'Der Grund folgt nach dem Komma.', 'Im Nebensatz steht das gebeugte Verb versprichst hinten.'),
        build(['Wer jemanden vermisst,', 'darf', 'trotzdem loslassen.'], 'Stelle den Subjektsatz vor das Modalverb.', 'Der wer-Satz ist das ganze Subjekt. Daran schließt sich darf an.'),
      ],
      reveal: 'Der Schlüssel dreht sich mitten in der Luft. Weit unten, unter einem Baum und unter einem Meer, geht ein Küchenlicht an.',
    },
  ],
  endings: [
    { label: 'Dem Glockenschlag einen freien Tag gönnen', text: 'Der Ton rollt sich in Uhus Tasche zusammen. Dein Schatten winkt. Zur Abwechslung machst du ihn nach. Die Krabbe lacht so sehr, dass ihr Koffer aufspringt.', gift: 'Uhu trägt einen schlafenden Glockenton, der mittags schnarcht.' },
    { label: 'Eine Sekunde einpflanzen', text: 'Ein Bäumchen trägt Extrasekunden. Eine reicht für eine Umarmung mit deinem Schatten. Uhu braucht sechs für den Rest seines Kuchens. Angeblich schmeckt er jetzt besser.', gift: 'Uhu bringt eine Blüte, die eine Sekunde in die Länge zieht.' },
    { label: 'Den Schlag zu Sternen machen', text: 'Funken steigen in den Himmel. Weit draußen auf dem Wasser antwortet eine Laterne. Achtmal blinkt sie, macht eine Pause und blinkt noch achtmal.', gift: 'Uhu schüttelt einen Stern aus seinem Zahnpastabart.' },
  ],
  tell: 'Schreibe als Schatten einen Abschiedsbrief an die Krabbe. Erkläre das Missverständnis und schlage ein Wiedersehen vor.',
};
