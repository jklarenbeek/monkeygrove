import { arrange } from '../items.js';

// LehrplanPLUS Deutsch. The two practice steps in Grundschule share one official band.
const objectives = {
  spell: ['Wörter verlängern und in Silben sprechen', 'Wortfamilien und Vokallänge nutzen', 'Wortbausteine und Endungen prüfen', 'Großschreibung und die Wahl zwischen „das“ und „dass“ prüfen', 'Fremdwörter und schwierige Schreibweisen sichern'],
  verb: ['Verben an die Person anpassen', 'Vergangenheit und Gegenwart unterscheiden', 'Die passende Zeitform bilden', 'Zeitformen, Aktiv und Passiv unterscheiden', 'Konjunktiv I und Futur II bilden'],
  marks: ['Satzende und Aufzählungen erkennen', 'Wörtliche Rede kennzeichnen', 'Aufzählungen und Redebegleitsätze gliedern', 'Haupt- und Nebensätze abgrenzen', 'Einschübe und Infinitivgruppen abtrennen'],
  class: ['Nomen, Verben und Adjektive erkennen', 'Artikel und Pronomen unterscheiden', 'Wortarten im Satz bestimmen', 'Präpositionen und Bindewörter erkennen', 'Die Aufgabe von Pronomen bestimmen'],
  syntax: ['Wer tut was?', 'Satzglieder mit Fragen finden', 'Objekte und Angaben unterscheiden', 'Satzglieder und Nebensätze untersuchen', 'Die Funktion von Nebensätzen erklären'],
  meaning: ['Wörter aus dem Zusammenhang verstehen', 'Wortfamilien und Bilder entschlüsseln', 'Die Bedeutung von Wortteilen nutzen', 'Redewendungen aus dem Kontext erklären', 'Wirkung und Nebenbedeutung erkennen'],
  read: ['Hinweise im Text finden', 'Handlungen mit Hinweisen erklären', 'Absichten aus der Handlung erschließen', 'Gefühle und Beweggründe belegen', 'Erzählweise und unausgesprochene Motive deuten'],
  source: ['Eine Angabe im Text finden', 'Informationen aus zwei Texten verbinden', 'Aussage und Beleg vergleichen', 'Beobachtung von Vermutung trennen', 'Die Aussagekraft von Quellen prüfen'],
  order: ['Satzteile zu einem Satz verbinden', 'Die Stellung des Verbs prüfen', 'Satzklammer und Reihenfolge beachten', 'Die Verbposition im Nebensatz beachten', 'Komplexe Sätze übersichtlich bauen'],
  edit: ['Genau und verständlich schreiben', 'Wiederholungen vermeiden und Bezüge klären', 'Für einen bestimmten Leser überarbeiten', 'Ausdruck und Zusammenhang verbessern', 'Wertungen und unklare Aussagen überarbeiten'],
};

export const goals = Object.fromEntries([3, 4, 5, 6, 7].map((level, i) => [level,
  Object.fromEntries(Object.entries(objectives).map(([skill, lines]) => [skill, lines[i]]))]));

const areas = { spell: ['4.4', '4.3'], marks: ['4.3', '4.3'], read: ['2.4', '2.2'],
  source: ['2.3', '2.3'], edit: ['3.3', '3.3'] };

export function align(q, level) {
  const part = areas[q.skillId] || ['4.3', '4.2'];
  return { ...q, level, standard: level < 5 ? 'D3/4 ' + part[0] : 'D' + level + ' ' + part[1] };
}

export const build = (parts, hint, why) => arrange(parts, hint, why, 'Setze die Teile zu einem Satz zusammen.');
