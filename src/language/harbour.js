import { pick, write } from './items.js';

// An intact pair of sources stays on the page throughout each investigation.
const ferry = [
  ['A · Marktposter, maandag 3 mei', 'Vaar op zaterdag 8 mei mee met de feestboot! We vertrekken om 14.00 uur vanaf de Marktsteiger. Neem je polsbandje mee. Vanaf het dek zie je de mooiste bloemen van het eiland.'],
  ['B · Havenmeester, vrijdag 7 mei', 'Er zit een plank los op de Marktsteiger. Daarom sluiten we die steiger op zaterdag 8 mei. De feestboot vertrekt die dag vanaf de Vuurtorensteiger. We vertrekken op dezelfde tijd. Laat je polsbandje zien bij de gele vlag.'],
];
const hotel = [
  ['A · Folder van het dorpshotel', 'Elke zondag van 9 tot 12 uur kun je op het dakterras ontbijten. Kinderen mogen zelf een pannenkoek versieren.'],
  ['B · Briefje van de kok, zaterdagavond', 'Morgen repareren we de trap. Het ontbijt begint een uur later in de tuin. De eindtijd blijft gelijk. De pot stroop staat al buiten.'],
];

export const harbour = [
  pick('source', 'Waar en hoe laat vertrekt de feestboot?', 'Vuurtorensteiger om 14.00 uur', 'Marktsteiger om 14.00 uur', 'Vuurtorensteiger om 8.00 uur',
    'Zoek de tijd op de poster. Welk deel wijzigt de havenmeester?', 'De poster geeft de tijd. De havenmeester verandert alleen de steiger.'),
  pick('read', 'Welke zin uit B laat zien dat je nog iets uit A nodig hebt?', 'We vertrekken op dezelfde tijd.', 'Er zit een plank los op de Marktsteiger.', 'Laat je polsbandje zien bij de gele vlag.',
    'Welk woord verwijst terug naar de oude afspraak?', 'Dezelfde verwijst naar de tijd uit de poster. Zonder A weet je nog niet hoe laat de boot vertrekt.'),
  pick('read', 'Waarom gaat de Marktsteiger dicht?', 'Er zit een plank los.', 'Het is zaterdag.', 'Het dek ligt vol bloemen.',
    'Lees terug vanaf daarom.', 'Daarom wijst terug naar de oorzaak. De sluiting is het gevolg.'),
  pick('source', 'Waarom volg je voor de steiger bericht B?', 'De havenmeester meldt een wijziging voor precies die dag.', 'Een kort bericht klopt altijd.', 'Alleen de poster noemt een dag.',
    'Wie beheert de haven? Welke situatie is veranderd?', 'De beheerder legt uit waarom de oude steiger op 8 mei gesloten is. Alleen de datum van een bericht zegt nog niet genoeg.'),
  write('verb', 'Bij de gele vlag … Mimi een tas met kaartjes. Vul vinden in de tegenwoordige tijd in.', 'vindt',
    'Wie vindt de tas? Vervang Mimi door zij.', 'Mimi is het onderwerp, ook al staat het achter de persoonsvorm. Vind krijgt een t.'),
  write('spell', 'Op het prikbord hangen twee … van de nieuwe steiger. Vul het meervoud van foto in.', 'foto’s',
    'Zorg dat de o lang klinkt.', 'Schrijf een apostrof voor de s. Vergelijk met cafés. Daar geeft het accent de uitspraak al aan.'),
  { ...write('marks', 'Schrijf als vraag met hoofdletters. waar laat ik mijn polsbandje zien in lichtbaai', 'Waar laat ik mijn polsbandje zien in Lichtbaai?',
    'Let op het begin van de zin, de plaatsnaam en het einde.', 'Waar en Lichtbaai krijgen een hoofdletter. De vraag eindigt met een vraagteken.'),
  tell: 'Maak een nieuw bord voor de bezoekers in hooguit twee zinnen. Noem de dag, tijd en steiger. Wat moeten ze bij de vlag doen?' },
  pick('source', 'Mimi komt zondag om half tien ontbijten. Welk advies geef je haar?', 'Kom om tien uur naar de tuin.', 'Ga nu naar het dakterras.', 'Ga om twaalf uur naar de tuin.',
    'Zoek de oude begintijd. Wat verandert er volgens de kok?', 'Eén uur na negen is tien. De tuin is de nieuwe plek. Om twaalf uur is het ontbijt al voorbij.'),
  { ...pick('edit', 'Welk bericht neemt alle wijzigingen én de juiste eindtijd over?', 'Zondag ontbijt in de tuin van 10 tot 12 uur.', 'Zondag ontbijt in de tuin van 10 tot 13 uur.', 'Zondag ontbijt op het terras van 10 tot 12 uur.',
    'Controleer de plek en beide tijden apart.', 'Je gebruikte beide bronnen. Het ontbijt verschuift en duurt nu een uur korter.'),
  tell: 'Leg uit welke informatie uit de folder nog klopt. Hoe voorkom je dat iemand bij de verkeerde trap staat?' },
].map((q, step) => ({ ...q, id: 800 + step, level: 8, difficulty: 705, step, sources: step < 7 ? ferry : hotel }));
