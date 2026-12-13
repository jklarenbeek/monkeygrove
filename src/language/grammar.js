import { write, pick, arrange } from './items.js';

const kind = (...args) => pick('class', ...args);
const find = (prompt, answer, hint, why) => write('syntax', prompt, answer, hint, why);
export const grammar = [
  [
    kind('Wat is het zelfstandig naamwoord in “De paarse sok danst”?', 'sok', 'paarse', 'danst', 'Welk ding kun je aanwijzen?', 'Sok noemt een ding. Paarse vertelt iets over de sok.'),
    kind('Welke woordsoort is “gladde” in “de gladde rots”?', 'Bijvoeglijk naamwoord', 'Lidwoord', 'Telwoord', 'Het beschrijft de rots.', 'Gladde noemt een eigenschap van de rots.'),
    kind('Welk woord geeft een plek aan in “Zeven kikkers zitten onder de brug”?', 'onder', 'zeven', 'zitten', 'Waar zitten de kikkers?', 'Onder is hier een voorzetsel. Zeven is een telwoord.'),
    find('Wat is de persoonsvorm? De flessen dobberen op zee.', 'dobberen', 'Zet de zin in het verleden.', 'Dobberen wordt dobberden. Het woord dat verandert is de persoonsvorm.'),
    find('Schrijf het hele onderwerp. De groene draak niest.', 'De groene draak', 'Wie niest er? Neem de beschrijving mee.', 'Alle drie woorden horen bij de draak die niest.'),
    find('Schrijf het hele werkwoord van “zwemt”.', 'zwemmen', 'Wat doen wij?', 'Wij zwemmen. Twee m’en houden de e kort.'),
    arrange(['De kleine vos', 'springt', 'over de sloot.'], 'Begin met het dier.', 'Na het onderwerp volgt hier de persoonsvorm.'),
    arrange(['Waar', 'slaapt', 'de slak?'], 'Begin met het vraagwoord.', 'In deze vraag staat slaapt direct na Waar.'),
    arrange(['Morgen', 'gaat', 'de bakker', 'op reis.'], 'Begin met de tijd. Zet daarna de persoonsvorm.', 'Gaat staat op de tweede plaats vóór het onderwerp.'),
  ], [
    kind('Welk woord vertelt van wie de hoed is? “Hij vindt zijn hoed.”', 'zijn', 'Hij', 'vindt', 'Welk woord staat vlak voor hoed?', 'Zijn is een bezittelijk voornaamwoord. Hij is een persoonlijk voornaamwoord.'),
    kind('Welk woord verbindt de zinnen? “Ik roei omdat ik haast heb.”', 'omdat', 'haast', 'heb', 'Zoek het begin van de reden.', 'Omdat is een voegwoord dat een reden inleidt.'),
    kind('Wat is het hulpwerkwoord in “De slak heeft gewonnen”?', 'heeft', 'gewonnen', 'slak', 'Welk woord helpt gewonnen?', 'Heeft helpt de voltooide tijd te vormen.'),
    find('Schrijf het lijdend voorwerp. Dot opent de oude kist.', 'de oude kist', 'Wat opent Dot?', 'De oude kist wordt geopend.'),
    find('Schrijf het werkwoordelijk gezegde. Pip heeft een vis gevangen.', 'heeft gevangen', 'Schrijf de werkwoorden achter elkaar.', 'Heeft en gevangen horen bij elkaar.'),
    find('Schrijf het onderwerp. Onder de trap slapen vier muizen.', 'vier muizen', 'Wie slapen er? Hoeveel zijn het er?', 'Vier muizen is meervoud, net als slapen.'),
    arrange(['Omdat het regent,', 'draagt', 'de vis', 'een hoed.'], 'Na het stukje met de komma komt de persoonsvorm van de hoofdzin.', 'De hele bijzin neemt de eerste plaats in.'),
    arrange(['Wie', 'heeft', 'de maan', 'verstopt?'], 'Zet het hulpwerkwoord direct na Wie.', 'Het voltooid deelwoord verstopt staat achteraan.'),
    arrange(['De uil', 'blijft thuis', 'want', 'hij is moe.'], 'Want leidt de reden in.', 'Na want volgt een hoofdzin met hij voor is.'),
  ], [
    kind('Welke rol heeft “zacht” in “De wachter fluistert zacht”?', 'Bijwoord', 'Bijvoeglijk naamwoord', 'Voorzetsel', 'Wat zegt het over fluisteren?', 'Zacht hoort bij het werkwoord en vertelt hoe hij fluistert.'),
    kind('Welke zin bevat een vergrotende trap?', 'De beek is dieper.', 'De beek is diep.', 'De beek is het diepst.', 'Denk aan een vergelijking met een andere beek.', 'Diep, dieper, diepst. De middelste vorm is de vergrotende trap.'),
    kind('Welke zin is lijdend?', 'De deur wordt door Dot geopend.', 'Dot opent de deur.', 'Dot heeft de deur geopend.', 'Ondergaat het onderwerp iets?', 'De deur ondergaat wat Dot doet.'),
    find('Schrijf het meewerkend voorwerp. Nori geeft de jarige kikker een kroon.', 'de jarige kikker', 'Aan wie geeft Nori de kroon?', 'De jarige kikker is de ontvanger.'),
    find('Schrijf de bijzin zonder leesteken. Ik hoor dat de maan zingt.', 'dat de maan zingt', 'Begin bij het voegwoord.', 'Dat leidt de bijzin in. Zingt staat aan het einde.'),
    find('Geef het werkwoordelijk gezegde. De trein had eerder moeten vertrekken.', 'had moeten vertrekken', 'Er horen drie werkwoorden bij.', 'Had, moeten en vertrekken vormen samen het gezegde.'),
    arrange(['Hoewel de poort dicht is,', 'glipt', 'de mist', 'naar binnen.'], 'De eerste bijzin telt als één zinsdeel.', 'Glipt komt meteen na de bijzin.'),
    arrange(['De kat', 'vraagt', 'of', 'de maan', 'van kaas is.'], 'De bijzin begint met of.', 'In de indirecte vraag staat is achteraan.'),
    arrange(['Zodra de bel klinkt,', 'wordt', 'de brug', 'opgehaald.'], 'Wat gebeurt er met de brug?', 'In deze lijdende zin staat het deelwoord achteraan.'),
  ],
];
