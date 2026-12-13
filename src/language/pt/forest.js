import { pick, write } from '../items.js';
import { build } from './standards.js';

export const forest = {
  title: 'O bosque sem nomes',
  hook: 'O teu nome ganha seis patas e foge do envelope.',
  gates: ['Uma carta da aldeia ou a baleia Zim', 'A torre do relógio ou a tua canção da ilha'],
  pages: [
    {
      text: 'Sentes cócegas no polegar. O teu nome acaba de saltar de um envelope! As letras zumbem nas árvores. A toupeira que entrega o correio esqueceu-se do próprio nome. Lê a etiqueta do casaco. «Lavar à mão.» Faz uma vénia. «Muito prazer! Para os amigos, Lavar.»',
      tasks: [
        write('spell', 'Copia da etiqueta a palavra que leva um til.', 'mão', 'É a parte do corpo que tem o polegar.', 'Mão escreve-se com ão. O til marca a nasalidade.'),
        pick('read', 'Porque tem graça o novo nome?', 'A toupeira tomou uma instrução pelo nome', 'O casaco fugiu', 'As letras falaram', 'Volta a ler a etiqueta.', 'Lavar à mão explica como tratar o casaco.'),
        pick('meaning', 'Que recurso dá vida ao nome?', 'Personificação', 'Enumeração', 'Rima', 'Pode um nome saltar de verdade?', 'O nome ganha uma ação própria de um ser vivo.'),
      ],
      reveal: 'Ficou um a com um til dourado. O til torce-se como uma sobrancelha e aponta para o bosque.',
    },
    {
      text: 'Em cada ramo há uma caixa de correio. Das ranhuras saem línguas de papel. «Comem erros», diz Lavar. «O meu tio perdeu aqui três vírgulas. Ainda não parou para respirar.» Uma boca enorme tem dentes feitos de verbos.',
      tasks: [
        write('verb', 'Todas as noites a árvore … um erro. Usa comer no presente.', 'come', 'É uma árvore apenas.', 'Come concorda com a árvore.'),
        write('verb', 'A árvore já tinha … a carta. Usa esconder.', 'escondido', 'Depois de tinha vem o particípio.', 'Tinha escondido é o pretérito mais-que-perfeito composto.'),
        write('verb', 'Espero que a árvore não … a minha assinatura. Usa morder no presente do conjuntivo.', 'morda', 'A frase exprime um desejo.', 'Morda é a terceira pessoa do singular do presente do conjuntivo.'),
      ],
      reveal: 'A árvore boceja. Das raízes pendem frascos. Dentro de cada um treme um suspiro.',
    },
    {
      text: 'O til abre as asas. «Sou a Tinta, a traça de tinta. Alguém prendeu aqui os nomes das árvores.» O frasco pequeno treme. Lavar encosta a orelha ao vidro. «Conheço este som. É o que fazemos quando tentamos não chorar.»',
      tasks: [
        pick('marks', 'Que sinal falta em «Quem chora□»?', '?', '!', ',', 'É uma pergunta.', 'A pergunta direta acaba com ponto de interrogação.'),
        pick('class', 'Qual é a classe de «pequeno» em «o frasco pequeno»?', 'Adjetivo', 'Pronome', 'Verbo', 'Descreve o tamanho.', 'Pequeno atribui uma qualidade ao frasco.'),
        write('syntax', 'Copia o complemento direto de «A Tinta abriu as asas».', 'as asas', 'A Tinta abriu-as.', 'O pronome «as» substitui o grupo «as asas».'),
      ],
      reveal: 'Sai uma arvorezinha a pingar do nariz. Em cada raiz traz uma bota com atacadores.',
    },
    {
      text: '«Chamo-me Rebento. Cada nome faz uma árvore responder. Se responderem todas, talvez ouça a minha mãe.» Mostra um mapa. No verso, a tinta verde, lê-se «Só a árvore que te viu nascer sabe a tua alcunha de semente».',
      tasks: [
        pick('read', 'Quem é que o Rebento procura?', 'A mãe', 'O carteiro', 'Uma baleia', 'Repara em quem quer ouvir.', 'Espera reconhecer a voz da mãe.'),
        pick('source', 'Segundo o mapa, o que permite reconhecer a mãe?', 'A alcunha de semente', 'As botas limpas', 'A cor dos frascos', 'Lê a nota verde.', 'Só a mãe conhece a alcunha.'),
        pick('edit', 'Qual é o resumo fiel à intenção de Rebento?', 'Guardou nomes para encontrar a mãe.', 'Guardou botas para o inverno.', 'Quis ficar com o bosque.', 'Distingue a ação do motivo.', 'O resumo liga o roubo à procura.'),
      ],
      reveal: '«Botinhas Tortas!», chama uma voz debaixo da terra. Rebento ganha raízes tão depressa que rebenta as duas botas. E os nomes roubados?',
    },
    {
      text: 'Entre as raízes há um envelope sem morada. Ouve-se o oitavo tique-taque. Uma caranguejinha recortou a mensagem às tiras e até levou o ponto do i. Ordena o que sobrou!',
      tasks: [
        build(['A minha casa', 'tem', 'três portas.'], 'Começa pela casa.', 'Tem liga a casa às suas portas.'),
        build(['Debaixo das raízes,', 'a minha porta', 'dá para o mar.'], 'Começa pelo lugar.', 'A expressão de lugar termina com vírgula.'),
        build(['Se guardares este selo,', 'a porta', 'vai reconhecer-te.'], 'Começa pela condição.', 'Se introduz a condição. O resultado vem a seguir.'),
      ],
      reveal: 'Nasce um puxador no envelope. Ao lado há a marca de uma pinça minúscula. Lá dentro ouve-se o mar.',
    },
  ],
  endings: [
    { label: 'Abrir os frascos', text: 'Os nomes saem como pólen. A toupeira recupera o nome Pip e mais um Q. Agora, quando tem soluços, diz «Quê?».', gift: 'A Tinta traz um frasco de risinhos.' },
    { label: 'Enviar os nomes pelo correio', text: 'Cada nome escreve a sua morada. O Pip entrega a última carta a si próprio e pede ao casaco que assine.', gift: 'A Tinta vem num avião de papel com selo.' },
    { label: 'Cantar os nomes', text: 'Cantas e o bosque responde «Presente!» Por fim ouves uma resposta no bolso. É o tique-taque perdido.', gift: 'A Tinta leva nas asas uma carta que canta.' },
  ],
  tell: 'Escreve a Rebento duas instruções para o caso de se perder de novo. Um amigo conseguiria segui-las? Assina como o carteiro.',
};
