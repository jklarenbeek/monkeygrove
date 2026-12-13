import { pick, write } from '../items.js';
import { build } from './standards.js';

export const tower = {
  title: 'A décima terceira badalada',
  hook: 'A tua sombra partiu para amanhã sem ti.',
  gates: ['Três sinais da Baía da Lua ou o bosque', 'A oficina das lanternas, a Zim ou a tua canção'],
  pages: [
    {
      text: 'Nasce o sol. Bocejas. Nasce o sol. Bocejas. Ao terceiro amanhecer, vês a tua sombra na torre torta. Mostra um cartaz. «EM GREVE. Tu bocejas e eu é que tenho de recortar um buraco enorme na cara.»',
      tasks: [
        pick('read', 'Onde está a tua sombra?', 'Na torre', 'No barco', 'Debaixo de água', 'Procura o terceiro amanhecer.', 'Vês a sombra na torre torta.'),
        pick('marks', 'Que sinal fecha a exclamação «Outra manhã□»?', '!', '?', ',', 'Há uma surpresa.', 'A exclamação termina com ponto de exclamação.'),
        pick('edit', 'Que efeito tem repetir «Nasce o sol. Bocejas»?', 'Faz sentir que o tempo se repete', 'Indica a hora exata', 'Apresenta dois narradores', 'O que devia passar entre dois amanheceres?', 'A repetição mostra o problema antes de o explicar.'),
      ],
      reveal: 'A sombra entra na torre. Nas costas do cartaz há um desenho de uma caranguejinha com uma mala.',
    },
    {
      text: 'Uma coruja com bigode de pasta de dentes sobe as escadas atrás do seu próprio ontem. «Sou a Uu. Usa o elevador. Só sobe se acertares nas palavras. Na terça-feira enganei-me e saí em março.»',
      tasks: [
        write('spell', 'Escreve o plural de «degrau».', 'degraus', 'Mantém o ditongo au.', 'Degrau termina em vogal e recebe um s.'),
        write('verb', 'A Uu já tinha … as escadas. Usa subir.', 'subido', 'Depois de tinha vem o particípio.', 'Tinha subido indica uma ação anterior.'),
        write('verb', 'Se tu … nas palavras, subirias. Usa acertar no imperfeito do conjuntivo.', 'acertasses', 'A hipótese começa por se.', 'Acertasses concorda com tu e exprime a condição.'),
      ],
      reveal: 'O elevador abre no piso ONTEM. Uma sombra desliza entre as rodas do relógio.',
    },
    {
      text: 'Falta um minuto para a meia-noite. A sombra puxa um fio preto. O relógio dá treze badaladas e volta a nascer o sol. O desenho da caranguejinha treme na parede. O fio chega aos teus pés.',
      tasks: [
        write('syntax', 'Copia o sujeito. A sombra puxa o fio.', 'A sombra', 'Quem puxa o fio?', 'O sujeito é a sombra.'),
        pick('class', 'Qual é a classe de «preto» em «um fio preto»?', 'Adjetivo', 'Advérbio', 'Verbo', 'Descreve uma cor.', 'Preto concorda com fio.'),
        write('syntax', 'Copia o agente da passiva. O fio foi puxado pela sombra.', 'pela sombra', 'Quem puxou o fio?', 'O grupo iniciado por pela identifica o agente.'),
      ],
      reveal: 'A tua sombra segura o fio. «Só queria que ela ficasse mais um dia.»',
    },
    {
      text: 'Dois bilhetes recortados com uma pinça. «Parto ao nascer do sol. Até nunca!» O outro ainda está húmido. «Escrevi nunca. Queria dizer breve. A minha caneta tem soluços quando estou triste.» A sombra lê os dois e larga o fio.',
      tasks: [
        pick('source', 'Que palavra queria escrever a caranguejinha em vez de nunca?', 'Breve', 'Ontem', 'Tarde', 'Lê o segundo bilhete.', 'Queria escrever até breve.'),
        pick('read', 'Por que razão larga a sombra o fio?', 'Agora acredita que a amiga voltará', 'O relógio partiu-se', 'Quer perder o bilhete', 'Compara nunca e breve.', 'O segundo bilhete devolve-lhe a esperança.'),
        pick('source', 'Que prova altera o sentido da despedida?', 'A correção no segundo bilhete', 'A cor do fio', 'O bigode da coruja', 'Procura as palavras da autora.', 'A autora explica a intenção e corrige a mensagem.'),
      ],
      reveal: 'Pode dizer-se adeus sem parar o tempo. Mas ainda há uma badalada solta a chocalhar no relógio.',
    },
    {
      text: 'Do número oito sai uma gaveta cheia de minutos perdidos. Há uma chave minúscula. Os dentes são palavras baralhadas. Debaixo da janela espera a caranguejinha com a mala.',
      tasks: [
        build(['A minha amiga', 'leva', 'uma mala.'], 'Começa pela amiga.', 'A mala é o que ela leva.'),
        build(['Ao nascer do sol,', 'o barco', 'deixará o porto.'], 'Começa pelo momento do dia.', 'A ação segue a expressão de tempo.'),
        build(['Embora eu parta,', 'prometo', 'que voltarei.'], 'Começa pela despedida.', 'A última parte explica a promessa.'),
      ],
      reveal: 'A chave puxa-te para baixo. Debaixo da torre cheira a pão quente. Ouvem-se três fechaduras.',
    },
  ],
  endings: [
    { label: 'Dar férias à badalada', text: 'A badalada boceja e adormece no bolso da Uu. A tua sombra acena para se despedir. Desta vez és tu que a imitas.', gift: 'A Uu leva uma badalada adormecida.' },
    { label: 'Plantar o segundo a mais', text: 'Nasce uma árvore que floresce mais um segundo por dia. No ramo mais baixo estão dois bilhetes para amanhã.', gift: 'A Uu traz uma flor que abranda o tempo.' },
    { label: 'Acender as estrelas', text: 'A badalada rebenta em mil luzes. A caranguejinha segue-as mar adentro. Uma pisca em resposta. A tua sombra continua a acenar depois de adormeceres.', gift: 'A Uu sacode uma estrela do bigode.' },
  ],
  tell: 'Conta o último amanhecer pelos olhos da tua sombra. Junta uma frase engraçada e outra um pouco triste.',
};
