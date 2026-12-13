import { write, pick } from './items.js';

// One row per grade. Use a sentence to disambiguate homophones, and ask
// children to produce a form before they see the solution.
const spell = (prompt, answer, hint, why) => write('spell', prompt, answer, hint, why);
const verb = (prompt, answer, hint, why) => write('verb', prompt, answer, hint, why);
const marks = (prompt, answer, hint, why) => write('marks', prompt, answer, hint, why);
export const spelling = [
  [
    spell('Eén tak, twee …', 'takken', 'Houd de a kort.', 'Met twee k’s blijft de a van tak kort.'),
    spell('Eén maan, twee …', 'manen', 'Verdeel het meervoud in klankgroepen.', 'De lange a staat aan het einde van ma. Eén a is genoeg.'),
    spell('Kies ei of ij. Schrijf het hele woord. Een boot ligt bij de st…ger.', 'steiger', 'Denk aan de ei van eiland.', 'Steiger is een weetwoord met ei.'),
    verb('Nu … de kat op het dak. Vul slapen in.', 'slaapt', 'Maak er hij van. Begin met slaap.', 'De kat is hij. De stam slaap krijgt een t.'),
    verb('Gisteren … de kat op het dak. Vul slapen in.', 'sliep', 'De klank verandert in de verleden tijd.', 'Slapen is sterk. Slaap wordt sliep.'),
    verb('De boten … naar huis. Gebruik varen in de tegenwoordige tijd.', 'varen', 'Kijk hoeveel boten er zijn.', 'Bij meerdere boten past de meervoudsvorm varen.'),
    marks('Vul alleen het laatste teken in. Wie kriebelt er aan mijn staart…', '?', 'Vraagt iemand iets?', 'Een vraag eindigt met een vraagteken.'),
    marks('Schrijf deze mededeling met hoofdletter en punt. de vis zingt', 'De vis zingt.', 'Waar begint en eindigt de zin?', 'De krijgt een hoofdletter. De punt sluit de mededeling af.'),
    marks('Zet de twee hoofdletters op hun plek. daar loopt mimi.', 'Daar loopt Mimi.', 'Let op het begin en de naam.', 'Het eerste woord en de eigennaam krijgen een hoofdletter.'),
  ], [
    spell('Maak klein. Een klein konijn is een …', 'konijntje', 'Kijk naar het einde van treintje.', 'Achter konijn komt -tje.'),
    spell('Maak van eerlijk een zelfstandig naamwoord met -heid.', 'eerlijkheid', 'Het achtervoegsel begint met een h.', 'De twee woorddelen blijven herkenbaar in eerlijkheid.'),
    spell('Schrijf als één woord. De bel van de fiets is de …', 'fietsbel', 'Bewaar beide woorden in de samenstelling.', 'Fiets en bel worden één zelfstandig naamwoord.'),
    verb('Gisteren … de lamp tot laat. Vul branden in.', 'brandde', 'De stam eindigt al op een d. Voeg -de toe.', 'Brand plus de geeft brandde, met twee d’s.'),
    verb('De veerboot heeft even … Vul wachten in.', 'gewacht', 'De verleden tijd is wachtte.', 'Bij wachtte hoort het voltooid deelwoord gewacht. Eén t aan het einde.'),
    verb('Toen … de reus nog in een schoen. Vul leven in.', 'leefde', 'Let op de v in leven bij ’t kofschip.', 'De v hoort niet bij ’t kofschip. Schrijf leef met -de.'),
    marks('Zet één komma in de opsomming. Ik zie mos water en zand.', 'Ik zie mos, water en zand.', 'De eerste twee dingen hebben een scheiding nodig.', 'De komma scheidt mos en water. Voor het laatste deel staat en.'),
    marks('Schrijf de naam van deze rivier met de juiste hoofdletter. de maas', 'de Maas', 'Alleen de naam krijgt hier een hoofdletter.', 'Maas is een eigennaam.'),
    marks('Schrijf als vraag met hoofdletters. komt dot morgen mee', 'Komt Dot morgen mee?', 'Kijk naar de naam en het einde van de vraag.', 'Komt begint de zin, Dot is een naam en de vraag eindigt met een vraagteken.'),
  ], [
    spell('Maak meervoud. Eén foto, vier …', 'foto’s', 'De o moet lang blijven klinken.', 'De apostrof voor de s houdt de o lang.'),
    spell('Een kleine auto is een …', 'autootje', 'Behoud de lange o vóór -tje.', 'Voor de t zijn twee o’s nodig.'),
    spell('Schrijf als één woord. Een koek uit de pan is een …', 'pannenkoek', 'Pan heeft alleen een meervoud op -en.', 'Je schrijft pannen met een tussen-n, gevolgd door koek.'),
    verb('Nu … er een brief bezorgd. Vul worden in.', 'wordt', 'Het onderwerp is één brief. Wat komt er achter word?', 'In de derde persoon enkelvoud krijgt word een t.'),
    verb('Gisteren … de luchtballon in een taart. Vul landen in.', 'landde', 'Eerst de stam, dan de verleden tijd.', 'Na de d van land volgt nog -de.'),
    verb('Mimi heeft de route al … Vul bepalen in.', 'bepaald', 'Heeft is de persoonsvorm. Denk aan bepaalde.', 'Het voltooid deelwoord eindigt op d. In Mimi bepaalt is bepaalt zelf de persoonsvorm.'),
    marks('Maak er een vraag van met hoofdletters. vaart nori naar maanbaai', 'Vaart Nori naar Maanbaai?', 'Er staan twee namen en een werkwoord vooraan.', 'Vaart begint de vraag. Nori en Maanbaai zijn namen.'),
    pick('marks', 'Welke zin geeft precies weer wat Dot vraagt?', 'Dot vraagt: “Wie vaart mee?”',
      'Dot vraagt: “wie vaart mee?”', 'Dot vraagt: “Wie vaart mee”.',
      'De vraag zelf staat tussen aanhalingstekens.', 'De aangehaalde vraag begint met een hoofdletter en eindigt binnen de aanhalingstekens.'),
    marks('Zet alleen het ontbrekende teken. In mijn tas zitten drie dingen… een bel, een peer en een sok.', ':', 'Het tweede deel noemt de drie dingen.', 'Een dubbele punt kan een aangekondigde opsomming inleiden.'),
  ],
];
