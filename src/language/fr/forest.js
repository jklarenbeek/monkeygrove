import { pick, write } from '../items.js';
import { build } from './standards.js';

export const forest = {
  title: 'Le bois sans noms',
  hook: 'Ton nom se fait pousser six pattes et s’échappe de son enveloppe.',
  gates: ['Une lettre du village ou Boum la baleine', 'La tour de l’horloge ou ton air de l’île'],
  pages: [
    {
      text: 'Ça chatouille ton pouce. Ton nom vient de sauter d’une enveloppe ! Les lettres bourdonnent dans les arbres. Le facteur, une taupe à lunettes, a oublié son nom. Il lit l’étiquette de son manteau. « Laver à froid. » Il s’incline. « Enchanté ! Mes amis m’appellent Laver. »',
      tasks: [
        write('spell', 'Recopie le mot qui désigne le petit morceau de tissu sur le manteau. Il commence par é.', 'étiquette', 'N’oublie pas l’accent aigu et les deux t après le e.', 'Étiquette commence par é et se termine par -ette.'),
        pick('read', 'Pourquoi le nom du facteur est-il drôle ?', 'Il prend une consigne pour son nom', 'Il a lu ton nom', 'Il a perdu ses lunettes', 'Relis l’étiquette.', 'Laver à froid indique comment entretenir le manteau.'),
        pick('meaning', 'Quel procédé donne vie au nom ?', 'La personnification', 'L’énumération', 'La rime', 'Un nom peut-il vraiment sauter ?', 'Le nom fait un geste d’être vivant.'),
      ],
      reveal: 'Un petit e coiffé d’un accent doré reste sur ta main. L’accent se courbe comme un sourcil et désigne le bois.',
    },
    {
      text: 'Chaque branche porte une boîte aux lettres. Une langue de papier sort de chaque fente. « Elles mangent les fautes, dit Laver. Mon oncle a perdu trois virgules ici. Il n’a pas repris son souffle depuis. » Une bouche énorme a des verbes en guise de dents.',
      tasks: [
        write('verb', 'Chaque nuit, l’arbre … une faute. Mets manger au présent.', 'mange', 'Il n’y a qu’un arbre.', 'Mange s’accorde avec l’arbre.'),
        write('verb', 'Autrefois, l’arbre … les adresses. Mets avaler à l’imparfait.', 'avalait', 'Le sujet est singulier.', 'La terminaison de la troisième personne est -ait.'),
        write('verb', 'Soudain, trois lettres … . Mets disparaître au passé simple.', 'disparurent', 'Le sujet est pluriel. Pense au radical dispar-.', 'À la troisième personne du pluriel, on écrit disparurent.'),
      ],
      reveal: 'L’arbre bâille. Sous ses racines pendent des bocaux. Dans chacun tremble un soupir.',
    },
    {
      text: 'L’accent déplie ses ailes. « Je suis Encre, la mite d’encre. Quelqu’un a enfermé les noms des arbres ici. » Le petit bocal tremble. Laver colle son oreille au verre. « Je connais ce bruit. On le fait quand on se retient de pleurer. »',
      tasks: [
        pick('marks', 'Quel signe manque dans « Qui pleure □ » ?', '?', '!', ',', 'C’est une question.', 'La question directe se termine par un point d’interrogation.'),
        pick('class', 'Quelle est la classe de « petit » dans « le petit bocal » ?', 'Adjectif', 'Pronom', 'Verbe', 'Le mot décrit la taille.', 'Petit indique une qualité du bocal.'),
        write('syntax', 'Recopie le complément d’objet direct dans « Encre ouvre ses ailes ».', 'ses ailes', 'Encre les ouvre.', 'Le pronom les peut remplacer ses ailes.'),
      ],
      reveal: 'Un jeune arbre au nez qui coule sort du bocal. Chaque racine porte une botte à lacets.',
    },
    {
      text: '« Moi, c’est Pousse. À chaque nom, un arbre répond. Si tous répondent, j’entendrai peut-être maman. » Au dos de sa carte, une phrase à l’encre verte indique que seul l’arbre qui t’a vu naître connaît ton surnom de graine.',
      tasks: [
        pick('read', 'Qui cherche Pousse ?', 'Sa mère', 'Le facteur', 'Une baleine', 'Quelle voix veut-il entendre ?', 'Il espère reconnaître la voix de sa mère.'),
        pick('source', 'Selon la carte, quel indice permettra de reconnaître la mère ?', 'Le surnom de graine', 'Les bottes propres', 'La couleur des bocaux', 'Relis la phrase en vert.', 'Seule la mère connaît le surnom.'),
        pick('edit', 'Quel résumé respecte l’intention de Pousse ?', 'Il a pris les noms pour retrouver sa mère.', 'Il garde des bottes pour l’hiver.', 'Il veut posséder le bois.', 'Distingue son geste et son but.', 'Le résumé relie le vol à la recherche.'),
      ],
      reveal: '« Mon petit Pieds-Tordus ! » appelle une voix sous terre. Pousse prend racine si vite que ses deux bottes éclatent. Et les noms volés ?',
    },
    {
      text: 'Entre les racines attend une enveloppe sans adresse. Un huitième tic-tac résonne. Une petite crabe a découpé son message en bandes. Elle a même emporté le point du i ! Remets le reste en ordre.',
      tasks: [
        build(['Ma maison', 'a', 'trois portes.'], 'Commence par la maison.', 'Le verbe a relie la maison à ses portes.'),
        build(['Sous les racines,', 'ma porte', 'donne sur la mer.'], 'Commence par le lieu.', 'Le groupe de lieu se termine par une virgule.'),
        build(['Si tu gardes ce timbre,', 'la porte', 'te reconnaîtra.'], 'Commence par la condition.', 'Si introduit la condition. Le résultat est au futur.'),
      ],
      reveal: 'Une poignée pousse sur l’enveloppe. À côté, la marque d’une pince minuscule. Derrière, tu entends la mer.',
    },
  ],
  endings: [
    { label: 'Ouvrir les bocaux', text: 'Les noms s’envolent comme du pollen. Le facteur récupère son nom, Pip, et un Q de trop. Chaque hoquet lui fait dire « Coucou ! ».', gift: 'Encre apporte un bocal de petits rires.' },
    { label: 'Poster les noms', text: 'Chaque nom écrit son adresse. Pip se livre la dernière lettre à lui-même et demande au manteau de signer.', gift: 'Encre arrive en avion de papier affranchi.' },
    { label: 'Chanter les noms', text: 'Tu chantes et le bois répond « Présent ! ». Enfin, quelque chose répond dans ta poche. C’est le tic-tac perdu.', gift: 'Encre porte entre ses ailes une lettre qui chante.' },
  ],
  tell: 'Écris deux consignes pour Pousse s’il se perd à nouveau. Un ami pourrait-il les suivre ? Signe comme le facteur.',
};
