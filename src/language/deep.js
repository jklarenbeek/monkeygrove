import { pick, write, arrange } from './items.js';

export const deep = {
  title: 'De zee op zolder',
  hook: 'Er drupt een school haringen uit het plafond.',
  gates: ['Dots veerboot of de toren', 'Het bos of je orkestlied'],
  pages: [
    {
      text: 'Dot vangt de eerste druppel in een kopje. De tweede is een haring. Bij de derde komt er een hele school tegelijk. “We zijn te laat voor zwemles!” roept de kleinste. Buiten is de haven kurkdroog. Hoog boven de trap ruist de branding.',

      tasks: [
        pick('meaning', 'Wat is hier een school?', 'Een groep vissen', 'Een gebouw', 'Een lesboek', 'Wie komen er tegelijk?', 'Een groep zwemmende vissen heet een school.'),
        pick('read', 'Waar ga je zoeken naar de zee?', 'Boven aan de trap', 'Onder de steiger', 'In de theepot', 'Waar klinkt de branding?', 'Het geluid van golven komt van boven.'),
        pick('read', 'Welke twee dingen samen wijzen erop dat de zee is verplaatst?', 'De droge haven en de branding boven', 'Het kopje en de trap', 'De zwemles en de tijd', 'Vergelijk binnen met buiten.', 'Het water ontbreekt beneden en klinkt waar je het niet verwacht.'),
      ],
      reveal: 'De trap golft als een touwladder. Boven het luik dobbert een reusachtige walvis in een veel te kleine badmuts.',
    },
    {
      text: 'Op de badmuts staat BROM. De walvis houdt zijn adem in. Als hij uitademt, verdwijnt er weer een stukje haven door het dak. Dot vist een beschadigd briefje uit zijn oor. “Lees voor”, gebaart Brom. “Mijn bril zit ergens onder Spanje.”',

      tasks: [
        write('marks', 'Sluit de vraag af. Typ alleen het leesteken. Waar is de zee…', '?', 'Brom wil antwoord.', 'Bij een vraag hoort een vraagteken.'),
        write('marks', 'Herstel de hoofdletters. dot hoort brom.', 'Dot hoort Brom.', 'Beide woorden naast hoort zijn namen.', 'Dot en Brom zijn eigennamen.'),
        pick('marks', 'Welke vraag is goed opgeschreven?', 'Brom vraagt: “Wie hoort mij?”', 'Brom vraagt: “wie hoort mij?”', 'Brom vraagt: “Wie hoort mij.”', 'Let op het begin en einde van de letterlijke vraag.', 'De hoofdletter en het vraagteken horen bij de geciteerde vraag.'),
      ],
      reveal: 'Van binnenuit de walvis antwoordt een dun stemmetje. “Ik! Maar zou u misschien even niet willen slikken?”',
    },
    {
      text: 'Achter een balein zit een kleine vuurtorenwachter op een kurk. “Brom hoorde de noodbel van de haven. Hij dacht dat het eiland verdronk en heeft de hele zee naar boven geblazen.” Aan de bel hangt nog een touwtje. Het verdwijnt in het donker.',

      tasks: [
        pick('class', 'Wat is het lidwoord in “een kleine vuurtorenwachter”?', 'een', 'kleine', 'vuurtorenwachter', 'Denk aan de, het en een.', 'Een is hier het onbepaalde lidwoord.'),
        pick('class', 'Wie is “hij” in de uitleg van de wachter?', 'Brom', 'Het eiland', 'De wachter', 'Wie blies de zee omhoog?', 'Hij verwijst naar Brom, het onderwerp van de vorige zin.'),
        pick('syntax', 'Welke zin geeft dezelfde gebeurtenis in de lijdende vorm?', 'De zee werd door Brom naar boven geblazen.', 'De zee blies Brom omhoog.', 'Brom blies de zee omhoog.', 'Maak de zee het onderwerp zonder de rollen te wisselen.', 'De zee ondergaat de handeling en Brom blijft degene die blaast.'),
      ],
      reveal: 'De wachter klimt langs het touwtje. Een oude laars beneden in de haven beweegt bij iedere hik van Brom.',
    },
    {
      text: 'In Dots logboek staat dat de bel bij eb begon te luiden. Op het bord van de wachter staat dat alleen bij hoogwater alarm nodig is. In de laars duwt een krabje tegen de bel. Zijn schaar zit vast aan het touw!',

      tasks: [
        pick('read', 'Wat zit er vast?', 'Het schaartje', 'De badmuts', 'Het logboek', 'Lees de laatste zin.', 'Het krabje zit met zijn schaar aan het touw.'),
        pick('source', 'Waar vind je de regel voor het alarm?', 'Op het bord van de wachter', 'In de badmuts', 'In de laars', 'Welke bron zegt wat er moet gebeuren?', 'Het bord noemt de regel. Het logboek beschrijft wat er gebeurde.'),
        pick('source', 'Wat blijkt als je het logboek en het bord vergelijkt?', 'Het alarm klonk bij de verkeerde waterstand.', 'Bij eb moet de bel altijd luiden.', 'Het logboek geeft de alarmregel.', 'Eb is laagwater. Vergelijk dat met de regel.', 'Bij eb klonk de bel zonder dat er hoogwater was. De schaar verklaart dat.'),
      ],
      reveal: 'Je maakt het schaartje los. De bel zwijgt. Maar Brom is zo geschrokken dat hij de weg naar beneden niet meer weet.',
    },
    {
      text: 'Tussen twee golven opent zich een geheime luchtbel. Binnenin staat een houten deur met een piepkleine brievenbus. De achtste tik komt van de andere kant. Leg de strookjes van de instructie in de juiste volgorde.',

      tasks: [
        arrange(['De deur', 'gaat', 'vanzelf open.'], 'Begin met het ding dat opengaat.', 'Na het onderwerp volgt gaat.'),
        arrange(['Bij de achtste tik', 'springt', 'het slot open.'], 'Begin met het tijdstip.', 'De tijd staat vooraan. Daarna volgt springt.'),
        arrange(['Zodra je zachtjes klopt,', 'schuift', 'de zee', 'opzij.'], 'Wat komt meteen na de komma?', 'De bijzin wordt gevolgd door de persoonsvorm schuift.'),
      ],
      reveal: 'Achter de deur zie je een bedje van zeeschuim en, heel even, de afdruk van twee wortelschoenen.',
    },
  ],
  endings: [
    { label: 'Fluit de weg terug', text: 'Je fluit langs de trapleuning. Brom volgt het geluid met zijn neus. De zee stroomt trede voor trede terug. De haringen krijgen hun zwemdiploma. Dot krijgt een natte trap.', gift: 'Brom fluit door een koperen leuning.' },
    { label: 'Leg een trap van licht', text: 'Elke lichtvlek wordt een trede. Brom glijdt er op zijn buik vanaf. Net op tijd vangt Dot de maan in haar kopje en zet die terug in de lucht.', gift: 'Brom brengt een lichtgevende druppel in een kopje.' },
    { label: 'Vouw de zee in een lied', text: 'Bij het refrein wordt de zee zo klein als een traan. Brom draagt haar naar buiten op zijn neus. Eén nies later is de haven weer vol. Ook de schoenen van de burgemeester.', gift: 'Brom niest een golfje dat precies op de maat klotst.' },
  ],
  tell: 'Speel de havenmeester. Leg een ander uit waarom het alarm klonk. Laat diegene de oplossing navertellen. Welk detail ontbrak nog?',
};
