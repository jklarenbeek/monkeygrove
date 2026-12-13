import { pick } from './items.js';
import { spelling } from './spelling.js';
import { grammar } from './grammar.js';
import { forms } from './forms.js';

const word = (...args) => pick('meaning', ...args);
const read = (...args) => pick('read', ...args);
const source = (...args) => pick('source', ...args);
const edit = (...args) => pick('edit', ...args);

const texts = [
  [
    word('De kapitein durft de storm in. Wat betekent dapper?', 'Moedig', 'Druk', 'Vrolijk', 'Hij doet iets spannends.', 'Moedig en dapper betekenen ongeveer hetzelfde.'),
    word('De weg is onbegaanbaar. Welke boodschap past?', 'Je kunt er niet overheen.', 'De weg is nieuw.', 'Je kunt er dansen.', 'Wat doet on- met de betekenis?', 'On- keert hier de betekenis van begaanbaar om.'),
    word('Wat is het tegengestelde van geruisloos?', 'Luidruchtig', 'Stil', 'Traag', 'Geruis is geluid.', 'Geruisloos betekent zonder geluid.'),
    read('Eerst bindt Nori een lint om de stok. Dan steekt ze die in het zand. Waarnaar verwijst die?', 'De stok', 'Het zand', 'Nori', 'Wat kan zij in het zand steken?', 'Die verwijst terug naar de stok.'),
    read('De kok bakt. Het meel stuift rond. Zelfs de kat is wit. Wat is een passende titel?', 'Een wolk van meel', 'Sneeuw in de haven', 'Een verdwenen kok', 'Waar gaat het hele stukje over?', 'Het meel verbindt de drie zinnen.'),
    read('Dot zet twee bekers klaar. Ze kijkt naar de lege steiger. Wat verwacht ze waarschijnlijk?', 'Bezoek', 'Regen', 'Een kapotte beker', 'Waarom zijn er twee bekers?', 'De tweede beker en haar blik wijzen op bezoek.'),
    source('Waar zoek je de betekenis van een symbool op een kaart?', 'In de legenda', 'Op het prijskaartje', 'In de titel', 'Je zoekt een lijst met tekens.', 'De legenda legt de kaarttekens uit.'),
    source('Wat is een mening over de boot?', 'Het is de mooiste boot.', 'De boot is rood.', 'Er zijn drie banken.', 'Waarover kun je van smaak verschillen?', 'Mooiste hangt af van wat jij vindt.'),
    source('Je wilt brood bakken. Wat helpt het meest?', 'Een recept', 'Een prijslijst', 'Een menukaart', 'Je zoekt de stappen.', 'Een recept geeft een instructie.'),
    edit('Kies een duidelijke opdracht voor een bezoeker.', 'Volg de blauwe pijlen.', 'Daar ergens.', 'Pijlen dus.', 'De bezoeker wil weten wat te doen.', 'Volg vertelt de bezoeker wat hij moet doen.'),
    edit('Welke zin klinkt vriendelijk tegen een onbekende?', 'Wilt u even wachten?', 'Wacht eens even, jij!', 'Hé, opzij!', 'Denk aan de aanspreekvorm.', 'Wilt u is een beleefde vraag.'),
    edit('Maak het verslag af. Eerst zaaiden we. … kwamen de plantjes op.', 'Later', 'Vroeger', 'Eerder', 'Welke gebeurtenis volgt?', 'Later geeft aan wat daarna gebeurde.'),
  ], [
    word('De bakker heeft zijn handen vol aan de drukke winkel. Wat bedoelt hij?', 'Hij heeft veel werk.', 'Hij draagt handschoenen.', 'Zijn handen zijn vies.', 'Lees het als uitdrukking.', 'Je handen vol hebben betekent druk bezig zijn.'),
    word('De uil kijkt argwanend. Hij gelooft het verhaal niet. Wat is argwanend?', 'Wantrouwig', 'Enthousiast', 'Verlegen', 'De tweede zin verklaart het.', 'De uil vertrouwt de verteller niet.'),
    word('De bank zit vol splinters. Wat betekent bank hier?', 'Zitmeubel', 'Geldbedrijf', 'Zandplaat', 'Waar vind je splinters?', 'De splinters wijzen op een houten zitbank.'),
    read('De lamp staat uit. Toch danst er licht op de muur. Welk verband geeft toch aan?', 'Tegenstelling', 'Oorzaak', 'Volgorde', 'Wat verwacht je als het donker is?', 'Het licht gaat in tegen de verwachting.'),
    read('Ik hoor iets in de kast. Zou het mijn verdwenen schaduw zijn? Wie vertelt?', 'Een ik-figuur', 'De schaduw zelf', 'Een verteller buiten het verhaal', 'Let op ik en mijn.', 'We kijken door de ogen van de ik-figuur.'),
    read('De sluis klemt. Daardoor loopt de tuin onder. Wat is de oorzaak?', 'De sluis zit vast.', 'De tuin is nat.', 'De tuin is te klein.', 'Lees terug vanaf daardoor.', 'Het vastzitten verklaart het water in de tuin.'),
    source('“Koop onze schoenen. Zelfs een slak wint ermee!” Wat wil de schrijver?', 'Je overtuigen', 'Een route uitleggen', 'Een wedstrijd verslaan', 'Let op koop.', 'De overdrijving wil je verleiden tot kopen.'),
    source('“Ik wil een brug, want de omweg duurt lang.” Wat is het argument?', 'De omweg kost tijd.', 'Er moet een brug komen.', 'De brug bestaat al.', 'Lees wat volgt op want.', 'De duur van de omweg ondersteunt het voorstel.'),
    source('Een reisgids uit 1990 noemt een molen. Je wilt er vandaag in. Wat zoek je?', 'De actuele openingstijden', 'De oorspronkelijke bouwtekening', 'Een oude ansichtkaart', 'De molen kan gesloten zijn.', 'Een actuele melding van de beheerder helpt bij je bezoek.'),
    edit('Kies het passende verbindingswoord. De wind valt weg. … ligt de zeilboot stil.', 'Daardoor', 'Hoewel', 'Bijvoorbeeld', 'De tweede zin is het gevolg.', 'Daardoor verwijst terug naar de oorzaak.'),
    edit('De deur moet dicht. Welke tekst is het duidelijkst op een bord?', 'Sluit de deur na binnenkomst.', 'Doe het daarna.', 'Alles dicht ergens.', 'Wie het bord leest, kent jouw plan nog niet.', 'De handeling en het moment zijn duidelijk.'),
    edit('Kies de beste slotzin voor een uitnodiging.', 'Laat je weten of je komt?', 'Er was eens een feest.', 'Strooi daarna de suiker erbij.', 'Wat wil de gastheer nog weten?', 'De vraag nodigt uit om te reageren.'),
  ], [
    word('De molen draait op halve kracht. Welk bericht zegt hetzelfde?', 'De molen draait met minder vermogen.', 'De molen draait achteruit.', 'De molen maakt een halve slag.', 'Gaat het over kracht of afstand?', 'Kracht slaat hier op het vermogen van de molen.'),
    word('De getuigen spreken elkaar tegen. Hun verklaringen zijn …', 'tegenstrijdig', 'gelijkluidend', 'onleesbaar', 'Kunnen beide verhalen tegelijk kloppen?', 'Tegenstrijdige verhalen botsen inhoudelijk.'),
    word('“De nacht sloeg haar mantel om de baai.” Wat doet de schrijver?', 'Maakt het donker worden voorstelbaar', 'Geeft een kledingadvies', 'Beschrijft een echte jas', 'Wat doet de nacht alsof ze een mens is?', 'Het beeld van een mantel laat je de duisternis voelen.'),
    read('Toen de laatste boot wegvoer, zwaaide Pip tot zijn arm moe was. Pas achter de dijk veegde hij zijn ogen droog. Waarom wachtte hij?', 'Hij wilde zijn verdriet verbergen.', 'Hij had zijn zakdoek verkocht.', 'Het begon net te regenen.', 'Wie kon Pip achter de dijk nog zien?', 'Zijn gedrag verandert zodra hij uit het zicht is.'),
    read('Een oester filtert water. Een oesterrif remt golven en geeft vissen een schuilplaats. Wat vat dit samen?', 'Oesters helpen de baai op diverse manieren.', 'Alle vissen eten oesters.', 'Golven verdwijnen door een rif.', 'Een samenvatting omvat meer dan één detail.', 'Filteren, golven afremmen en beschutting geven helpen de baai.'),
    read('“Niets vreemds,” zei de vos. Hij stopte snel een rokende sleutel in zijn mouw. Hoe ontstaat spanning?', 'Zijn woorden botsen met zijn gedrag.', 'Je kent het einde al.', 'De verteller verklaart alles.', 'Vergelijk wat hij zegt met wat hij doet.', 'De botsing maakt je nieuwsgierig naar wat hij verbergt.'),
    source('Poster van maandag. Feest om acht uur op het plein. Organisator op vrijdag. Wegens regen verhuizen we naar de hal, zelfde tijd. Wat klopt?', 'Om acht uur in de hal', 'Om acht uur op het plein', 'De tijd is onbekend', 'Combineer de oude tijd met de nieuwe locatie.', 'De organisator wijzigt alleen de plek.'),
    source('Een winkel noemt haar eigen lamp de zuinigste. Welke bron helpt om die claim te controleren?', 'Een onafhankelijke meting bij gelijke helderheid', 'Een tweede advertentie van de winkel', 'Een foto van de verpakking', 'Zoek een eerlijke vergelijking.', 'De meting vergelijkt het verbruik zonder verkoopbelang.'),
    source('In het logboek staat dat het om twaalf uur stil was. Volgens Pip luidde de klok om één uur. Wat kun je besluiten?', 'Beide berichten kunnen kloppen.', 'Pip liegt zeker.', 'Het logboek is waardeloos.', 'Vergelijk de tijdstippen.', 'De berichten gaan over verschillende momenten.'),
    edit('De schrijver bedoelt dat Dot lacht. Welke zin maakt dat ondubbelzinnig?', 'Dot lacht en kijkt naar Mimi.', 'Dot ziet Mimi terwijl ze lacht.', 'Mimi schatert waar Dot bij staat.', 'Wie is het onderwerp van lacht?', 'Door Dot direct te noemen is duidelijk wie lacht.'),
    edit('Welke verbetering schrapt de herhaling in “Wij keren weer terug”?', 'Wij keren terug.', 'Wij keren opnieuw weer terug.', 'Opnieuw keren wij weer terug.', 'Terugkeren drukt de terugweg al uit.', 'De korte zin houdt dezelfde boodschap.'),
    edit('Welke zin ondersteunt een verzoek om een extra veerdienst met bewijs?', 'Volgens de telling bleven gisteren twintig reizigers achter.', 'Meer boten zijn leuk.', 'Iedereen weet dat het zo moet.', 'Zoek een controleerbaar gegeven.', 'De telling laat zien hoeveel mensen niet mee konden.'),
  ],
];

// Stable IDs allow a saved card to reopen with exactly the same choices.
// Append within a grade, never reorder previously shipped rows.
export const bank = texts.flatMap((rows, i) =>
  [...spelling[i], ...grammar[i], ...rows, ...forms[i]].map((q, j) => ({
    ...q, level: i + 6, difficulty: 495 + i * 105 + (j % 3 - 1) * 22, id: i * 100 + j,
  })));
