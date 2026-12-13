import { pick, write } from '../items.js';
import { build } from './standards.js';

export const sea = {
  title: 'La mer dans le grenier',
  hook: 'Un banc de poissons en retard pour la piscine tombe du plafond.',
  gates: ['Le bac de Dot ou la tour de l’horloge', 'Le bois ou ton air de l’île'],
  pages: [
    {
      text: 'Dot recueille la première goutte dans sa tasse. La deuxième est un hareng. La troisième, tout un banc de poissons en bonnet de bain. « On est en retard pour la piscine ! » Dans le grenier, une baleine porte le port en guise de chapeau.',
      tasks: [
        pick('read', 'Que recueille Dot en premier ?', 'Une goutte', 'Un hareng', 'Un bonnet', 'Cherche le mot première.', 'La première goutte tombe dans la tasse.'),
        pick('meaning', 'Que signifie « banc » ici ?', 'Un groupe de poissons', 'Un siège allongé', 'Un meuble de cuisine', 'Regarde ce qui tombe du plafond.', 'Un banc peut désigner des poissons qui nagent ensemble.'),
        pick('edit', 'Quel titre garde la plaisanterie sur les poissons ?', 'Les poissons en retard au cours de natation', 'Le prix du thé', 'Le port en bois', 'Rappelle-toi leur excuse.', 'Un cours de natation pour des poissons est inattendu.'),
      ],
      reveal: 'Une barque glisse sur la rampe. Quatre lettres en fil d’écume brillent sur le bonnet de la baleine.',
    },
    {
      text: 'Les lettres disent BOUM. À chaque souffle de Boum, quelque chose monte au grenier. D’abord le phare. Puis le maire en pyjama. Dot pêche un billet trempé. « Si l’alarme sonne, sauvez l’île ! » Sous le lit, une cloche tinte.',
      tasks: [
        write('spell', 'Écris le pluriel de « chapeau ».', 'chapeaux', 'Observe la fin en -eau.', 'Chapeau prend un x au pluriel.'),
        write('spell', 'Accorde le mot dans « des lettres … (doré) ».', 'dorées', 'Lettres est féminin pluriel.', 'Doré prend un e et un s.'),
        write('spell', 'Choisis entre « ou » et « où ». Personne ne sait … est le port.', 'où', 'On cherche un lieu.', 'Où marque le lieu et prend un accent grave.'),
      ],
      reveal: 'Le gardien du phare navigue sur un bouchon de liège. Sa rame est une petite cuillère.',
    },
    {
      text: 'Le gardien montre la cloche. « Boum a cru que l’île coulait. Pour nous sauver, elle a soufflé la mer en haut de l’escalier. » Une corde usée descend vers une botte. Chaque fois que Boum a le hoquet, la botte bondit.',
      tasks: [
        write('verb', 'Les bottes … toutes seules. Mets sauter au présent.', 'sautent', 'Il y a plusieurs bottes.', 'Sautent s’accorde avec le sujet pluriel.'),
        write('verb', 'Autrefois, Boum … au port. Mets dormir à l’imparfait.', 'dormait', 'Il s’agit d’une habitude passée.', 'Dormait se termine par -ait.'),
        write('verb', 'Les vagues sont … au grenier. Accorde le participe de monter.', 'montées', 'Observe le sujet et l’auxiliaire.', 'Avec être, le participe s’accorde avec vagues au féminin pluriel.'),
      ],
      reveal: 'Une minuscule pince bleue sort d’un trou dans la semelle.',
    },
    {
      text: 'Journal de Dot · « L’alarme a sonné à marée basse. » Panneau du gardien · « Ne sonner qu’à marée haute. » Dans la botte, la petite crabe tire sur la corde car sa pince est coincée dans le nœud.',
      tasks: [
        pick('source', 'Selon Dot, comment était la marée ?', 'Basse', 'Haute', 'Gelée', 'Lis le journal.', 'Dot a noté la marée basse.'),
        pick('source', 'Pourquoi la cloche ne devait-elle pas sonner ?', 'La marée était basse', 'Il faisait nuit', 'Il manquait la corde', 'Compare le journal et le panneau.', 'Le panneau exige la marée haute et Dot a noté la marée basse.'),
        pick('read', 'Qu’est-ce qui explique l’alarme sans prêter de mauvaise intention à la petite crabe ?', 'Elle voulait libérer sa pince', 'Elle voulait des cours de natation', 'Elle voulait voler la cloche', 'Cherche pourquoi elle tire.', 'Le nœud explique l’accident sans inventer d’intention.'),
      ],
      reveal: 'Tu défais le nœud. La cloche se tait. Boum ne sait plus descendre les marches. Personne ne lui avait dit que les baleines n’ont pas de pieds.',
    },
    {
      text: 'Entre deux vagues s’ouvre une bulle. Une porte munie d’une boîte aux lettres y flotte. De l’autre côté résonne le huitième tic-tac. Le courant a mélangé les consignes du retour.',
      tasks: [
        build(['Une vague', 'descend', 'les marches.'], 'Commence par la vague.', 'Descend indique le mouvement.'),
        build(['Au son de la cloche,', 'la baleine', 'est montée au grenier.'], 'Commence par le bruit.', 'L’action vient après la virgule.'),
        build(['Même sans pieds,', 'Boum', 'saura descendre.'], 'Commence par la difficulté.', 'La difficulté n’empêche pas la descente.'),
      ],
      reveal: 'Derrière la porte, un lit d’écume. Deux traces de bottes avec des orteils en racines mènent à une horloge.',
    },
  ],
  endings: [
    { label: 'Siffler dans la rampe', text: 'Boum suit le sifflement. La mer descend marche après marche. Les harengs reçoivent un diplôme et Dot un escalier trempé.', gift: 'Boum siffle dans un tube de laiton.' },
    { label: 'Bâtir des marches de lumière', text: 'Chaque reflet devient une marche. Boum glisse sur le ventre. Dot attrape la lune dans sa tasse et la remet dans le ciel.', gift: 'Boum apporte une goutte lumineuse dans une tasse.' },
    { label: 'Plier la mer en chanson', text: 'Au refrain, la mer tient dans une larme. Boum éternue et remplit le port d’un coup. Et les pantoufles du maire.', gift: 'Boum éternue une vague au rythme de ta chanson.' },
  ],
  tell: 'Écris au gardien. Explique pourquoi l’alarme a sonné, cite les deux écrits et propose une façon d’éviter une autre douche.',
};
