import { ink } from './ink.js';
import { deep } from './deep.js';
import { dawn } from './dawn.js';
import { bank } from './bank.js';
import { harbour } from './harbour.js';

const goals = {
  6: {
    spell: 'Klanken en meervouden', verb: 'Stam en persoonsvorm', marks: 'Hoofdletters en zinseinden',
    class: 'Woorden benoemen', syntax: 'Onderwerp en persoonsvorm', meaning: 'Betekenis uit de zin',
    read: 'Aanwijzingen vinden', source: 'Feit of mening', order: 'Zinsdelen ordenen', edit: 'Duidelijke zinnen',
  },
  7: {
    spell: 'Samenstellingen en uitgangen', verb: 'Tegenwoordige en verleden tijd', marks: 'Komma’s en aanhalingstekens',
    class: 'De functie van woorden', syntax: 'Gezegde en voorwerpen', meaning: 'Uitdrukkingen en dubbelzinnigheid',
    read: 'Verbanden leggen', source: 'Doel en argument', order: 'De plaats van het werkwoord', edit: 'Samenhang en publiek',
  },
  8: {
    spell: 'Lastige woordvormen', verb: 'Persoonsvorm en deelwoord', marks: 'Leestekens bij samengestelde zinnen',
    class: 'Woordsoorten in context', syntax: 'Zinsontleding en bijzinnen', meaning: 'Figuurlijk taalgebruik',
    read: 'Afleiden en samenvatten', source: 'Bronnen vergelijken', order: 'Hoofdzin en bijzin', edit: 'Verbeteren en onderbouwen',
  },
};

const words = {
  names: ['Mies', 'Brom', 'Uil'],
  relics: ['Inktvleugel', 'Zeedruppel', 'Klokslag'],
  arrivals: [
    'De achterkant van je dorpsbrief wordt doorzichtig. Een pad loopt dwars door het papier.',
    'Dot herkent de verdeling op je veerboot. Twee even zware golven houden een doorgang open.',
    'De drie seinen uit Maanbaai knipperen in de wijzerplaat. Er schuift een laatje open.',
  ],
  lights: 'Je lampionnen vormen een brug tussen de wijzers.',
  tune: 'Je lied uit De zevende stem laat het slot meetrillen.',
  rooms: [
    'De wijzer stopt bij een veer. In de kamer regent het post. Iedere brief begint met “Lieve…” en wacht geduldig tot jij er iemand bij bedenkt. Knoop bezorgt er eentje aan zichzelf. Voor het eerst krijgt hij antwoord.',
    'De wijzer stopt bij een golf. De kamer is een strand bij eb. In elk schelpje hoor je de stem van iemand die je mist. Brom herkent zijn oma. “Muts op”, zegt ze. Hij trekt hem tot over zijn neus.',
    'De wijzer stopt bij een ster. Aan het plafond hangt de nacht van morgen. Je ziet jezelf met je vrienden aan tafel. Je schaduw schuift nu al een stoel voor je uit. Ze wil er geen seconde van missen.',
  ],
  coda: [
    'De achtste tik komt uit je eigen zak. Op een piepkleine deur draaien drie tandwieltjes, één voor elk gekozen einde. Je vrienden komen een handje helpen.',
    'Onder de wortels, achter de golven en in de klok zat steeds dezelfde kamer. Het krabje sjouwde haar huis mee omdat ze haar vrienden zo miste. Nu heeft ze drie voordeuren. “En één wc”, zegt Knoop bezorgd.',
    'Je orkestlied klinkt door de brievenbus. De Krabbenkoning schuift een achtste stoel bij voor Knoop. Deze keer staat er wél zijn naam op.',
    'Er is nog één stoel leeg. Op de zitting ligt een stille schelp. Wat zou er gebeuren als je in De zevende stem een eigen lied bewaart?',
  ],
  title: 'De achtste tik', back: 'Terug', year: 'Groep', shelf: 'Alle boeken', music: '♫ De zevende stem',
  end: 'Einde', resume: 'Verder', open: 'Open boek', secret: 'Geheim pad', studio: 'Taal oefenen',
  welcome: 'Volg het getik. In elk boek kun je iets vinden dat in een ander boek past.',
  door: 'De achtste deur', yearNote: 'Je groep geldt voor nieuwe boeken en oefenvragen. Elk boek onthoudt waar je bent.',
  fresh: 'Nieuw', continue: 'Verder met', mix: 'Verras me', source: 'Waar vertrekt de feestboot?',
  practice: 'Speel een mix op jouw niveau of kies een onderwerp. Je ziet hoeveel raadsels je zonder hulp oploste.',
  replace: 'Een nieuw raadsel vervangt je open oefenvraag.', write: 'Vertel verder',
  privacy: 'Praat samen of schrijf hier. Je tekst verdwijnt zodra je verdergaat.',
  review: 'Lees het hardop. Zijn de zinnen duidelijk? Controleer je hoofdletters, werkwoorden en leestekens.',
  endings: 'eindes', visitor: 'kan nu op bezoek in beide andere boeken. Ook open', unlock: 'Open de achtste deur',
  follow: 'Volg het getik naar een ander boek', choose: 'Ander einde', replay: 'Opnieuw',
  ending: 'Hoe loopt het af?', path: 'Volg het geheime pad', keys: 'Sleutels voor andere eindes',
  undo: 'Laatste weg', placeholder: 'Typ hier', check: 'Controleer', example: 'Probeer eens', next: 'Lees verder',
  another: 'Volgende oefening', speak: 'Lees voor', done: 'Klaar · Naar oefenen', other: 'Andere vaardigheid',
  hint: 'Een hint', cases: ['De feestboot', 'Het dorpshotel'], page: 'Blad', last: 'Slot', song: 'Speel mijn lied',
  turn: 'Kies in één boek een ander einde om de wijzer te verzetten.',
  save: 'Opslaan lukt niet. Controleer je opslag of herlaad dit spel.',
  empty: 'Vul eerst je antwoord in.', all: 'Gebruik alle stukjes.', island: 'Gevonden op het eiland',
};

export const pack = { id: 'NL_NL', words, goals, bank, harbour, tales: [ink, deep, dawn] };
