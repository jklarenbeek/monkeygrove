import { pick, write } from '../items.js';
import { build } from './standards.js';

export const tower = {
  title: 'Le treizième coup de minuit',
  hook: 'Ton ombre est partie pour demain sans toi.',
  gates: ['Trois signaux de la baie de la Lune ou le bois', 'L’atelier des lanternes, Boum ou ta chanson'],
  pages: [
    {
      text: 'Le soleil se lève. Tu bâilles. Le soleil se lève. Tu bâilles. Au troisième lever du jour, ton ombre brandit une pancarte sur la tour penchée. « EN GRÈVE. Tu bâilles et c’est moi qui dois découper un trou énorme dans mon visage. »',
      tasks: [
        pick('read', 'Où est ton ombre ?', 'Sur la tour', 'Dans la barque', 'Sous l’eau', 'Cherche le troisième lever du jour.', 'Elle est sur la tour penchée.'),
        pick('marks', 'Quel signe termine l’exclamation « Encore un matin □ » ?', '!', '?', ',', 'Le personnage est surpris.', 'L’exclamation appelle un point d’exclamation.'),
        pick('edit', 'Pourquoi répéter « Le soleil se lève. Tu bâilles » ?', 'Pour faire sentir que le temps se répète', 'Pour donner l’heure exacte', 'Pour présenter deux narrateurs', 'Qu’y a-t-il normalement entre deux matins ?', 'La répétition fait vivre le problème avant de l’expliquer.'),
      ],
      reveal: 'L’ombre entre dans la tour. Au dos de la pancarte, une petite crabe est dessinée avec une valise.',
    },
    {
      text: 'Un hibou à moustache de dentifrice poursuit sa journée d’hier dans l’escalier. « Moi, c’est Hou. Prends l’ascenseur. Il ne monte que si tu trouves les bons mots. Mardi, je me suis trompé et je suis sorti en mars. »',
      tasks: [
        write('spell', 'Écris le pluriel de « hibou ».', 'hiboux', 'Ce nom fait partie des exceptions en -ou.', 'Hibou prend un x au pluriel.'),
        write('verb', 'Hier, Hou … les marches. Mets gravir à l’imparfait.', 'gravissait', 'Pars du présent nous gravissons.', 'Le radical graviss- reçoit la terminaison -ait.'),
        write('verb', 'Tout à coup, Hou … de l’ascenseur. Mets sortir au passé simple.', 'sortit', 'Le sujet est singulier.', 'On écrit il sortit pour une action ponctuelle du récit.'),
      ],
      reveal: 'L’ascenseur s’ouvre à l’étage HIER. Une ombre se glisse entre les roues de l’horloge.',
    },
    {
      text: 'Il reste une minute avant minuit. L’ombre tire un fil noir. L’horloge sonne treize coups. Le soleil se lève à nouveau. Le dessin de la petite crabe tremble sur le mur. Le fil arrive à tes pieds.',
      tasks: [
        write('syntax', 'Recopie le sujet. Mon ombre tire le fil.', 'Mon ombre', 'Qui tire le fil ?', 'Le sujet comprend le déterminant mon.'),
        pick('class', 'Quelle est la classe de « noir » dans « un fil noir » ?', 'Adjectif', 'Adverbe', 'Verbe', 'Le mot décrit la couleur.', 'Noir s’accorde avec fil.'),
        write('syntax', 'Recopie le complément du nom dans « Les aiguilles de l’horloge tournent ».', 'de l’horloge', 'Quelles aiguilles ?', 'Le groupe de l’horloge complète le nom aiguilles.'),
      ],
      reveal: 'Ton ombre tient le fil. « Je voulais juste qu’elle reste un jour de plus. »',
    },
    {
      text: 'Deux billets découpés avec une pince. « Je pars à l’aube. Adieu ! » L’autre est encore humide. « J’ai écrit adieu. Je voulais dire à bientôt. Ma plume a le hoquet quand je suis triste. » Ton ombre lit les deux et lâche le fil.',
      tasks: [
        pick('source', 'Que voulait écrire la petite crabe ?', 'À bientôt', 'À jamais', 'À midi', 'Lis le second billet.', 'Elle voulait dire à bientôt.'),
        pick('read', 'Pourquoi l’ombre lâche-t-elle le fil ?', 'Elle croit au retour de son amie', 'L’horloge a cassé', 'Elle veut perdre le billet', 'Compare adieu et à bientôt.', 'Le second billet lui rend espoir.'),
        pick('source', 'Quel indice change le sens du départ ?', 'La correction sur le second billet', 'La couleur du fil', 'La moustache de Hou', 'Cherche les mots de l’autrice.', 'Elle explique son intention et corrige son message.'),
      ],
      reveal: 'On peut se dire au revoir sans arrêter le temps. Mais un coup de minuit roule encore dans le ventre de l’horloge.',
    },
    {
      text: 'Un tiroir plein de minutes perdues sort du chiffre huit. Tu y trouves une clé minuscule. Ses dents sont des mots en désordre. Sous la fenêtre, la petite crabe attend avec sa valise.',
      tasks: [
        build(['Mon amie', 'porte', 'une valise.'], 'Commence par l’amie.', 'La valise est ce qu’elle porte.'),
        build(['Au lever du soleil,', 'la barque', 'quittera le port.'], 'Commence par le moment du jour.', 'L’action suit le groupe de temps.'),
        build(['Même si je pars,', 'je te promets', 'que je reviendrai.'], 'Commence par le départ.', 'La dernière partie précise la promesse.'),
      ],
      reveal: 'La clé te tire vers le bas. Sous la tour, une odeur de pain chaud. Trois serrures cliquettent.',
    },
  ],
  endings: [
    { label: 'Offrir un jour de repos au treizième coup', text: 'Le coup de minuit bâille puis s’endort dans la poche de Hou. Ton ombre fait un signe de la main. Pour une fois, tu l’imites.', gift: 'Hou apporte un coup de minuit endormi.' },
    { label: 'Planter la seconde en trop', text: 'Un arbre pousse. Chaque jour, il fleurit une seconde de plus. Deux billets pour demain pendent à la branche la plus basse.', gift: 'Hou apporte une fleur qui ralentit le temps.' },
    { label: 'Allumer les étoiles', text: 'Le treizième coup éclate en mille lumières. La petite crabe les suit au large. Une étoile cligne en réponse. Ton ombre salue encore longtemps après ton sommeil.', gift: 'Hou secoue une étoile de sa moustache.' },
  ],
  tell: 'Raconte le dernier lever de soleil avec les yeux de ton ombre. Ajoute une phrase drôle et une autre un peu triste.',
};
