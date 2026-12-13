import { FR } from '../curricula.js';
import { pairedTexts } from '../graded.js';
import { pick } from '../items.js';
import { align } from './standards.js';

const papers = [
  [
    ['A · Carnet de Pip', 'À huit heures, la neige était lisse. À neuf heures, j’ai vu des traces du portail à la fenêtre. Je n’ai vu aucun animal.'],
    ['B · Gazette du village', 'Un renard est passé à neuf heures ! Pip nous a raconté qu’il avait trouvé des traces dans la neige.'],
  ],
  [
    ['A · Relevé de Dot', 'Entre quatre et cinq heures, il y a eu quatre rafales. Le phare a éternué lors des trois premières. À la quatrième, on n’a rien entendu.'],
    ['B · Affiche du phare', 'Notre phare éternue à chaque rafale de vent ! Venez l’écouter. Nous vendons des mouchoirs géants.'],
  ],
];

const questions = [
  [
    pick('source', 'Où commencent les traces ?', 'Au portail', 'Au port', 'Sur le toit', 'Cherche le point de départ.', 'Pip écrit du portail à la fenêtre.'),
    pick('source', 'Qui a écrit le carnet ?', 'Pip', 'Dot', 'Un renard', 'Lis le titre A.', 'Le carnet est celui de Pip.'),
    { ...pick('source', 'Quel animal la gazette mentionne-t-elle ?', 'Un renard', 'Une grenouille', 'Un lapin', 'Lis B.', 'La gazette parle d’un renard.'),
      tell: 'Raconte avec tes mots ce que Pip a vu.' },
    pick('source', 'Qui a noté les rafales ?', 'Dot', 'Pip', 'La gazette', 'Lis le titre du relevé.', 'Dot a rédigé le relevé.'),
    pick('source', 'Combien de rafales y a-t-il eu ?', 'Quatre', 'Trois', 'Cinq', 'Distingue le vent et le bruit.', 'La quatrième était silencieuse.'),
    { ...pick('source', 'Que vend-on sur l’affiche ?', 'Des mouchoirs', 'Des billets', 'Des livres', 'Lis la dernière phrase.', 'L’affiche propose des mouchoirs géants.'),
      tell: 'Décris le mouchoir dont un phare aurait besoin.' },
  ],
  [
    pick('source', 'Sur quel fait A et B sont-ils d’accord ?', 'Il y avait des traces', 'Pip a vu un renard', 'Il n’y avait pas de neige', 'Cherche un élément commun.', 'Les deux textes parlent de traces.'),
    pick('source', 'À quelle heure Pip a-t-il vu les traces ?', 'À neuf heures', 'À sept heures', 'À dix heures', 'Distingue la découverte et le passage.', 'Pip a trouvé les traces à neuf heures.'),
    { ...pick('source', 'Que précise B sans confirmation de Pip ?', 'L’espèce de l’animal', 'La neige', 'Les traces', 'Relis la fin de A.', 'Pip n’a pas vu l’animal.'),
      tell: 'Rédige un titre avec les seuls faits vérifiés.' },
    pick('source', 'Combien d’éternuements selon A ?', 'Trois', 'Quatre', 'Un', 'Compte les premières rafales.', 'Le bruit accompagne les trois premières.'),
    pick('source', 'Que vend B sans que A en parle ?', 'Des mouchoirs', 'Des repas', 'Des cartes', 'Distingue relevé et publicité.', 'Seule l’affiche cherche à vendre.'),
    { ...pick('source', 'Quelle rafale contredit l’affiche ?', 'La quatrième', 'La première', 'La deuxième', 'Compare chaque et rien entendu.', 'La quatrième n’a produit aucun éternuement.'),
      tell: 'Corrige l’affiche en gardant son humour.' },
  ],
  [
    pick('source', 'A et B donnent-ils deux témoignages indépendants ?', 'Non, B cite Pip', 'Oui, les titres diffèrent', 'Oui, Dot a tout vu', 'Cherche la source de l’article.', 'La gazette reprend le récit de Pip.'),
    pick('source', 'Que faudrait-il pour identifier l’animal ?', 'Une photo des traces avec une règle', 'Le prix du journal', 'L’âge de Pip', 'Cherche un indice matériel.', 'La forme et la taille permettent des comparaisons.'),
    { ...pick('source', 'Que peut-on conclure de A ?', 'Les traces sont apparues entre huit et neuf heures', 'Un renard est arrivé à neuf heures précises', 'Pip a suivi un renard', 'Distingue intervalle et heure exacte.', 'A donne un intervalle sans identifier l’animal.'),
      tell: 'Écris un rectificatif avec une preuve tirée de A et un doute sur B.' },
    pick('source', 'Quel mot de B exclut les exceptions ?', 'Chaque', 'Géants', 'Venez', 'Pense à la fréquence.', 'Chaque inclut même la rafale silencieuse.'),
    pick('source', 'Quel objectif de B explique l’exagération ?', 'Attirer des visiteurs', 'Mesurer le vent', 'Relever les heures', 'Observe l’invitation et la vente.', 'L’affiche cherche à attirer du monde.'),
    { ...pick('source', 'Que permet de conclure le relevé ?', 'Trois coïncidences ne prouvent pas une cause', 'Le vent produit toujours un bruit', 'Les mouchoirs causent le bruit', 'Distingue coïncidence et cause.', 'L’observation dure une heure et comporte une exception.'),
      tell: 'Propose une autre observation pour tester la promesse de l’affiche.' },
  ],
];

export const harbour = pairedTexts(FR, align, papers, questions);
