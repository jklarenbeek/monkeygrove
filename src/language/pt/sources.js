import { PT } from '../curricula.js';
import { pairedTexts } from '../graded.js';
import { pick } from '../items.js';
import { align } from './standards.js';

const papers = [
  [
    ['A · Caderno do Pip', 'Às oito a neve estava lisa. Às nove vi pegadas do portão à janela. Não vi nenhum animal.'],
    ['B · Jornal da Aldeia', 'Uma raposa passou às nove! O Pip contou-nos que encontrou pegadas na neve.'],
  ],
  [
    ['A · Registo da Dot', 'Entre as quatro e as cinco houve quatro rajadas. O farol espirrou com as três primeiras. Na quarta não se ouviu nada.'],
    ['B · Anúncio do farol', 'O nosso farol espirra a cada rajada de vento! Vem ouvir. Vendemos lenços de tamanho gigante.'],
  ],
];

const questions = [
  [
    pick('source', 'Onde começam as pegadas?', 'No portão', 'No porto', 'No telhado', 'Procura o ponto de partida.', 'O Pip escreve do portão à janela.'),
    pick('source', 'Quem escreveu o caderno?', 'Pip', 'Dot', 'Uma raposa', 'Lê o título A.', 'O título identifica o Pip.'),
    { ...pick('source', 'Que animal menciona o jornal?', 'Uma raposa', 'Uma rã', 'Um coelho', 'Lê B.', 'O jornal fala de uma raposa.'),
      tell: 'Conta por palavras tuas o que o Pip viu.' },
    pick('source', 'Quem registou o vento?', 'Dot', 'Pip', 'O jornal', 'Lê o título do registo.', 'O registo é da Dot.'),
    pick('source', 'Quantas rajadas houve?', 'Quatro', 'Três', 'Cinco', 'Distingue vento e ruído.', 'A quarta não fez barulho.'),
    { ...pick('source', 'O que se vende no anúncio?', 'Lenços', 'Bilhetes', 'Livros', 'Lê a última frase.', 'O anúncio oferece lenços gigantes.'),
      tell: 'Descreve o lenço de que um farol precisaria.' },
  ],
  [
    pick('source', 'Em que concordam A e B?', 'Havia pegadas', 'O Pip viu uma raposa', 'Não havia neve', 'Procura um dado comum.', 'Os dois textos referem pegadas.'),
    pick('source', 'A que horas viu o Pip as pegadas?', 'Às nove', 'Às sete', 'Às dez', 'Distingue ver as pegadas e ver o animal.', 'O Pip encontrou as pegadas às nove.'),
    { ...pick('source', 'O que acrescenta B sem confirmação do Pip?', 'A espécie do animal', 'A neve', 'As pegadas', 'Lê a última frase de A.', 'O Pip não viu o animal.'),
      tell: 'Escreve um título que inclua apenas o que se confirmou.' },
    pick('source', 'Quantos espirros se ouviram segundo A?', 'Três', 'Quatro', 'Um', 'Conta as primeiras rajadas.', 'Houve som nas três primeiras.'),
    pick('source', 'O que vende B que não aparece em A?', 'Lenços', 'Comida', 'Mapas', 'Distingue observação e publicidade.', 'Só o anúncio tenta vender algo.'),
    { ...pick('source', 'Que rajada contraria o anúncio?', 'A quarta', 'A primeira', 'A segunda', 'Compara cada com não se ouviu.', 'Na quarta não se ouviu o farol.'),
      tell: 'Corrige o anúncio sem perder a graça.' },
  ],
  [
    pick('source', 'A e B são testemunhos independentes?', 'Não, B cita o Pip', 'Sim, há dois títulos', 'Sim, a Dot também viu', 'Procura a origem da notícia.', 'O jornal usa o relato do Pip.'),
    pick('source', 'Que dado ajudaria a identificar o animal?', 'Uma fotografia das pegadas com escala', 'O preço do jornal', 'A idade do Pip', 'Procura uma prova física.', 'A forma e o tamanho ajudam a comparar pegadas.'),
    { ...pick('source', 'Que conclusão é apoiada por A?', 'As pegadas surgiram entre as oito e as nove', 'A raposa chegou às nove em ponto', 'O Pip seguiu a raposa', 'Distingue o intervalo da hora exata.', 'A indica um intervalo e não identifica o animal.'),
      tell: 'Escreve uma correção com uma prova de A e uma dúvida sobre B.' },
    pick('source', 'Que palavra de B indica que não há exceções?', 'Cada', 'Gigante', 'Vem', 'Pensa na frequência.', 'Cada inclui a rajada silenciosa.'),
    pick('source', 'Que objetivo de B pode explicar o exagero?', 'Atrair visitantes', 'Medir o vento', 'Anotar horas', 'Repara no convite e na venda.', 'O anúncio procura público.'),
    { ...pick('source', 'Que conclusão permite o registo?', 'Três coincidências não provam uma causa', 'Todo o vento provoca ruído', 'Os lenços causam o ruído', 'Distingue coincidência e causa.', 'Só se observou uma hora e houve uma exceção.'),
      tell: 'Explica como testarias a afirmação com um novo registo.' },
  ],
];

export const harbour = pairedTexts(PT, align, papers, questions);
