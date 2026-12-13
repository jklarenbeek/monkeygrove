import { pick, write, arrange } from './items.js';

// Each turn has its own text evidence. The player can leave this book at
// any point to earn a visitor in one of the others.
export const ink = {
  title: 'Het bos zonder namen',
  hook: 'Je naam kruipt van de envelop af.',
  gates: ['Een dorpsbrief of de walvis', 'De toren of je orkestlied'],
  pages: [
    {
      text: 'Er ritselt een brief in je zak. Je naam kruipt op zes pootjes van de envelop. Ook de letters op de bomen laten los. Alleen op de jas van postmol Knoop staat nog iets. “ALLEEN KOUDE WAS”, leest hij. “Aangenaam, ik ben blijkbaar Alleen Koude Was.”',

      tasks: [
        pick('read', 'Waar leest Knoop zijn nieuwe “naam”?', 'Op zijn jas', 'Op een boom', 'In de brief', 'Zoek het woord jas.', 'Op de jas staan de enige letters die nog vastzitten.'),
        pick('meaning', 'Waarom is de naam van Knoop grappig?', 'Het is een wasvoorschrift.', 'Hij heet echt zo.', 'Hij is een ijsbeer.', 'Wat staat vaak op een label in een jas?', 'Knoop ziet de instructie voor zijn jas aan voor een naam.'),
        pick('read', 'Welk detail doet vermoeden dat de letters leven?', 'Ze lopen op pootjes.', 'De brief ritselt.', 'De jas heeft een label.', 'Zoek iets wat papier uit zichzelf nooit doet.', 'De zes pootjes maken van geschreven letters kleine dieren.'),
      ],
      reveal: 'Eén letter blijft op je vinger zitten. Een M met twee gouden ogen. Ze wenkt je het bos in.',
    },
    {
      text: 'Verderop staat een boom met honderden brievenbussen. In elke gleuf klappert een tong van papier. Op de stam staat een werkwoord met een gat. “De boom eet schrijffouten”, fluistert Knoop. “Mijn oom is hier al drie komma’s kwijt.”',

      tasks: [
        write('verb', 'De boom … de weg. Vul wijzen in de tegenwoordige tijd in.', 'wijst', 'Vervang de boom door hij. Begin met wijs.', 'De stam wijs krijgt een t.'),
        write('verb', 'Gisteren … de boom een pad. Vul tonen in.', 'toonde', 'Bij de n van tonen past -de.', 'Toon plus de wordt toonde.'),
        write('verb', 'De boom … nu alle namen vast. Vul houden in.', 'houdt', 'Het onderwerp is de boom. Begin met houd.', 'De stam houd krijgt in de derde persoon enkelvoud een t.'),
      ],
      reveal: 'De stam gaapt. Achter de tongen hangt een bibliotheek aan de wortels, vol potjes met adem.',
    },
    {
      text: 'De M vouwt zich open tot een inktmot. “Ik ben Mies. Iemand fluistert elke nacht de namen van de bomen in die potjes.” Een piepklein geluid rolt langs het glas. Knoop houdt zijn oor ertegen. “Het klinkt als iemand die heel hard probeert om niet te huilen.”',

      tasks: [
        write('spell', 'Eén pot, drie …', 'potten', 'Houd de o kort.', 'De dubbele t houdt de o kort.'),
        write('syntax', 'Wat is het lijdend voorwerp? Knoop opent het kleinste potje.', 'het kleinste potje', 'Wat opent Knoop? Schrijf de hele woordgroep.', 'Het kleinste potje ondergaat de handeling.'),
        write('syntax', 'Schrijf de bijzin zonder leesteken. Mies weet wie de namen bewaart.', 'wie de namen bewaart', 'Wat weet Mies? Begin met wie.', 'De hele vraag na weet is de bijzin.'),
      ],
      reveal: 'Een bibberend boompje met een loopneus steekt zijn kruin uit het potje. Het heeft wortelschoenen aan.',
    },
    {
      text: 'Het boompje heet Spriet. “Met elke naam die ik roep, antwoordt één boom. Ik ben verdwaald. Als alle bomen tegelijk antwoorden, hoor ik misschien mijn moeder.” In zijn vuist zit een kaart. Op de achterkant staat dat een boom alleen zijn eigen kind bij de koosnaam roept.',

      tasks: [
        pick('read', 'Waarom verzamelt Spriet namen?', 'Hij zoekt zijn moeder.', 'Hij verkoopt potjes.', 'Hij wil postmol worden.', 'Luister naar wat Spriet hoopt te horen.', 'De namen zijn een manier om zijn moeder te vinden.'),
        pick('read', 'Welke vraag aan Spriet helpt het meest?', 'Hoe noemt je moeder jou?', 'Hoeveel post heb je?', 'Welke kleur is de kaart?', 'Draai de kaart om in gedachten.', 'De koosnaam onderscheidt de moeder van alle andere bomen.'),
        pick('source', 'Hoe test je de aanwijzing op de kaart zonder de uitkomst voor te zeggen?', 'Vraag de bomen hoe ze Spriet noemen.', 'Geef alle bomen eerst de koosnaam.', 'Lees alleen de voorkant.', 'Wat moet de moeder uit zichzelf weten?', 'Alleen een spontaan gebruikte koosnaam levert het bewijs dat de kaart voorspelt.'),
      ],
      reveal: '“Mijn kleine tuimelteen!” roept een stem van onder de grond. Spriet schiet wortel. Maar hoe geef je nu alle namen terug?',
    },
    {
      text: 'In de geheime wortelkamer ligt een envelop zonder adres. Uit de hoek klinkt een achtste tik, precies tussen twee hartslagen. Een krabje heeft een zin in losse strookjes geknipt. Maak de boodschap heel.',

      tasks: [
        arrange(['De kleine krab', 'zoekt', 'een huis.'], 'Begin met het dier.', 'Zoekt hoort bij de kleine krab.'),
        arrange(['Onder de wortels', 'woont', 'een krabje.'], 'Begin met de plek. Wat volgt er dan?', 'Na de plek komt de persoonsvorm woont.'),
        arrange(['Als het bos slaapt,', 'schrijft', 'de krab', 'een brief.'], 'Na de komma komt de persoonsvorm van de hoofdzin.', 'De hele bijzin staat op de eerste plaats.'),
      ],
      reveal: 'Op de envelop groeit een deurknop. Je bewaart een afdruk van het kleine schaartje ernaast.',
    },
  ],
  endings: [
    { label: 'Open alle potjes', text: 'Een wolk namen stuift omhoog. De bomen vangen hun eigen letters. Knoop krijgt zijn naam terug, plus een verdwaalde Q. Hij spreekt hem uit door te hikken.', gift: 'Mies brengt een potje met een giechel mee.' },
    { label: 'Vouw een brievenvloot', text: 'Je vouwt van elke naam een bootje. Ze varen over de wortels naar huis. Spriet en zijn moeder planten een brievenbus voor wie ooit nog verdwaalt.', gift: 'Mies vaart binnen op een gevouwen brief.' },
    { label: 'Laat de namen zingen', text: 'Je zingt één naam. De wortels nemen de melodie over. Bij elke noot springt een letter op haar plek. Zelfs de stilte heet nu iets. Zachtjes.', gift: 'Mies draagt een zingende letter in haar vleugels.' },
  ],
  tell: 'Schrijf Spriet een briefje voor als hij weer verdwaalt. Geef twee aanwijzingen in de juiste volgorde. Kan iemand ze volgen?',
};
