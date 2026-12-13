import { pick, write, arrange } from './items.js';

export const dawn = {
  title: 'De dertiende slag',
  hook: 'Je schaduw is alvast naar morgen vertrokken.',
  gates: ['Drie seinen in Maanbaai of het bos',
    'Lampionnen, de walvis of je orkestlied'],
  pages: [
    {
      text: 'De zon komt op. Je gaapt. De zon komt op. Je gaapt. Bij de derde zonsopkomst zit je schaduw al op het dak van de scheve klokkentoren. Ze rolt haar ogen. Er hangt een bordje om haar nek. “Vandaag staak ik. Jij gaapt, maar ík moet telkens dat enorme gat in mijn hoofd maken.”',

      tasks: [
        pick('read', 'Waar zit je schaduw?', 'Op de klokkentoren', 'Onder je schoenen', 'Op de zon', 'Lees de zin over de derde zonsopkomst.', 'Je schaduw wacht boven op het dak.'),
        pick('read', 'Waarom staakt je schaduw?', 'Ze is het gapen beu.', 'Ze houdt van torens.', 'Ze wil naar bed.', 'Kijk naar het bordje.', 'Ze moet steeds weer je gaap nadoen.'),
        pick('read', 'Waarom herhaalt de verteller de eerste twee zinnen?', 'Zo beleef je zelf de herhaling van de ochtend.', 'Om twee vertellers te introduceren.', 'Om te vertellen hoe laat het is.', 'Let op de vorm van de tekst.', 'De herhaling laat je de tijdlus ervaren vóór je erover leest.'),
      ],
      reveal: 'De toren slaat twaalf. Dan nog één keer. De zon schiet achteruit. Je vangt je gaap nog net in je hand.',
    },
    {
      text: 'Binnen rent een nachtwaker in een veel te lange pyjama achter zijn eigen gisteren aan. Het is een uiltje met een snor van tandpasta. Hij geeft je een kaartje voor de lift. De lift wil alleen omhoog als de woorden precies passen.',

      tasks: [
        write('spell', 'Eén klok, twee …', 'klokken', 'Houd de o kort.', 'Klokken krijgt een dubbele k.'),
        write('spell', 'Maak klein. Eén kleine bel is een …', 'belletje', 'Houd de e kort en gebruik -etje.', 'De tweede l houdt de e in belletje kort.'),
        write('spell', 'Schrijf het meervoud van pyjama.', 'pyjama’s', 'Laat de laatste a lang klinken.', 'Een apostrof voor de s houdt de a lang.'),
      ],
      reveal: 'De lift schiet omhoog. “Verdieping gisteren!” piept hij. Je ziet jezelf nog net instappen.',
    },
    {
      text: 'Gisteren, vlak voor middernacht, kroop er een schaduw tussen de raderen. Ze trok aan een dun touw. De klok sloeg dertien keer. Sindsdien begint de dag telkens opnieuw. Aan de wand hangt een tekening van een krabje met een koffertje.',

      tasks: [
        write('verb', 'Nu … de klok weer. Vul slaan in.', 'slaat', 'Denk aan ik sla, hij …', 'Bij sla komt een t.'),
        write('verb', 'Gisteren … de schaduw aan een touw. Vul trekken in.', 'trok', 'Het is een sterk werkwoord. De klinker verandert.', 'De verleden tijd van trekken is trok in het enkelvoud.'),
        write('verb', 'De schaduw heeft de klok … Vul stoppen in.', 'gestopt', 'Denk aan stopte. De stam is stop.', 'De p hoort bij ’t kofschip. Het deelwoord eindigt op t.'),
      ],
      reveal: 'Je schaduw houdt het losse uiteinde vast. “Ik wilde alleen dat ze nog één dag bleef.”',
    },
    {
      text: 'Je vindt twee briefjes. Op het eerste staat “Ik vertrek bij zonsopkomst. Tot nooit!” Het tweede is met hetzelfde schaartje geknipt. “Ik schreef nooit maar bedoelde gauw. Mijn pen krijgt altijd de hik als ik verdrietig ben.” De inkt op het tweede briefje is nog nat.',

      tasks: [
        pick('meaning', 'Wat betekent gauw hier?', 'Binnenkort', 'Gisteren', 'Nooit', 'De krab wil terugkomen.', 'Tot gauw betekent dat je elkaar snel weer ziet.'),
        pick('edit', 'Welk afscheid was de bedoeling?', 'Tot gauw!', 'Tot nooit!', 'Goedemorgen!', 'Wat verbetert het tweede briefje?', 'Gauw vervangt het verkeerde woord nooit.'),
        pick('source', 'Waarom verandert het tweede briefje de betekenis van het eerste?', 'De schrijver verbetert haar eigen afscheid.', 'De schaduw vervalst de datum.', 'De klok heeft een nieuwe wijzer.', 'Wie vertelt over haar pen?', 'Hetzelfde knipspoor en de uitleg over nooit ondersteunen de verbetering.'),
      ],
      reveal: 'Je schaduw laat het touw los. Jullie kunnen afscheid nemen zonder de tijd vast te houden. Maar de dertiende slag zit nog in de klok.',
    },
    {
      text: 'Er schuift een geheime lade uit het cijfer acht. Tussen alle kwijtgeraakte minuten ligt een piepkleine sleutel. Op de baard ervan staan de woorden door elkaar. Onder het raam wacht het krabje met haar koffertje.',

      tasks: [
        arrange(['De sleutel', 'past', 'in de deur.'], 'Begin met het voorwerp dat past.', 'Na het onderwerp volgt past.'),
        arrange(['Na de laatste tel', 'verschijnt', 'een deur.'], 'Begin met de tijd en zoek dan het werkwoord.', 'Verschijnt staat meteen na de tijdsbepaling.'),
        arrange(['Voordat de zon opkomt,', 'moeten', 'wij', 'de deur vinden.'], 'Zet de persoonsvorm direct na de bijzin.', 'Moeten komt voor het onderwerp wij.'),
      ],
      reveal: 'De sleutel trekt naar de grond, alsof er onder de toren een kamer naar hem verlangt.',
    },
  ],
  endings: [
    { label: 'Geef de slag een vrije dag', text: 'De dertiende slag kruipt geeuwend in de pyjamazak van de uil. De zon klimt verder. Je schaduw zwaait het krabje uit. Dit keer zwaai jij háár na.', gift: 'De uil geeft je een slapende klokslag.' },
    { label: 'Plant de extra seconde', text: 'Je stopt de slag in de aarde. Er groeit een boom die elke ochtend één tel langer bloeit. Onder de laagste tak liggen twee kaartjes voor morgen.', gift: 'De uil brengt een bloesem die de tijd vertraagt.' },
    { label: 'Steek de sterren aan', text: 'De dertiende slag spat uiteen in lichtjes. Het krabje volgt ze naar zee. Ver weg knippert een lichtje terug. Je schaduw zwaait nog als jij al slaapt.', gift: 'De uil knippert met een ster in zijn snor.' },
  ],
  tell: 'Vertel de laatste ochtend door de ogen van je schaduw. Wat ziet zij dat jij niet kunt zien? Bedenk één grappige en één droevige zin.',
};
