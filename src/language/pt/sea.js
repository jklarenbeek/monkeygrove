import { pick, write } from '../items.js';
import { build } from './standards.js';

export const sea = {
  title: 'O mar no sótão',
  hook: 'Do teto cai um cardume atrasado para a aula de natação.',
  gates: ['O barco da Dot ou a torre do relógio', 'O bosque ou a tua canção da ilha'],
  pages: [
    {
      text: 'A Dot apanha a primeira gota numa chávena. A segunda gota é um arenque. A terceira é um cardume de touca. «Estamos atrasados para a natação!» No sótão, uma baleia usa o porto como chapéu.',
      tasks: [
        pick('read', 'O que apanha a Dot primeiro?', 'Uma gota', 'Um arenque', 'Uma touca', 'Procura a palavra primeira.', 'A primeira gota cai na chávena.'),
        pick('meaning', 'O que significa cardume?', 'Conjunto de peixes', 'Grupo de barcos', 'Fila de árvores', 'Lembra-te do arenque.', 'Cardume é um nome coletivo que designa peixes.'),
        pick('edit', 'Que título mantém a graça da aula?', 'Os peixes que faltaram à natação', 'O preço do chá', 'O porto de madeira', 'Recorda a desculpa dos peixes.', 'Uma aula de natação para peixes é inesperada.'),
      ],
      reveal: 'Um barco escorrega pelo corrimão. Na touca da baleia há três letras bordadas com fio de espuma.',
    },
    {
      text: 'As letras dizem ZIM. De cada vez que a Zim respira, sobe mais alguma coisa. Primeiro o farol. Depois o presidente da câmara de pijama. A Dot pesca um bilhete encharcado. «Se tocar o alarme, salvem a ilha!» Debaixo da cama toca um sino.',
      tasks: [
        write('spell', 'Escreve o plural de «balão».', 'balões', 'A terminação muda para -ões.', 'Balões mantém o som nasal com um til.'),
        write('spell', 'Acentua «sotao», a divisão onde está a baleia.', 'sótão', 'Precisas de um acento agudo e de um til.', 'Sótão tem a sílaba tónica só e termina em ão.'),
        write('spell', 'Escolhe à ou há. A baleia chegou … pouco.', 'há', 'A frase indica tempo decorrido.', 'Usa-se há para indicar o tempo que passou.'),
      ],
      reveal: 'Um faroleiro navega numa rolha de cortiça. Rema com uma colher de chá.',
    },
    {
      text: 'O faroleiro aponta para o sino. «A Zim pensou que a ilha ia ao fundo. Para nos salvar, soprou o mar pelas escadas acima.» Uma corda gasta desce até uma galocha. Sempre que a Zim soluça, a galocha salta.',
      tasks: [
        write('verb', 'Agora as galochas … sozinhas. Usa saltar.', 'saltam', 'Há várias galochas.', 'Saltam concorda com o sujeito plural.'),
        write('verb', 'A Zim já tinha … o mar. Usa soprar.', 'soprado', 'Procura o particípio.', 'Tinha soprado indica uma ação anterior.'),
        write('verb', 'Se pudesse, eu … o mar. Usa baixar no condicional.', 'baixaria', 'Junta a terminação ao infinitivo.', 'Baixaria exprime uma ação possível.'),
      ],
      reveal: 'De um buraco na sola sai uma pinça azul minúscula.',
    },
    {
      text: 'Diário da Dot · «O alarme tocou na maré baixa.» Aviso do faroleiro · «Tocar só na maré alta.» Na galocha, a caranguejinha puxa a corda porque tem uma pinça presa no nó.',
      tasks: [
        pick('source', 'Segundo a Dot, como estava a maré?', 'Baixa', 'Alta', 'Gelada', 'Lê o diário.', 'A Dot anotou maré baixa.'),
        pick('source', 'Porque não devia ter tocado o sino?', 'A maré estava baixa', 'Era de noite', 'Faltava a corda', 'Compara o diário e o aviso.', 'O aviso exige maré alta e a Dot registou maré baixa.'),
        pick('read', 'O que explica o alarme sem supor que a caranguejinha queria assustar alguém?', 'Tentava libertar a pinça', 'Queria aulas de natação', 'Queria roubar o sino', 'Procura a causa do puxão.', 'O nó explica o acidente sem inventar uma intenção.'),
      ],
      reveal: 'Desatas o nó. O sino cala-se. A Zim esqueceu-se de como descer as escadas. Ninguém lhe disse que as baleias não têm pés.',
    },
    {
      text: 'Entre duas ondas abre-se uma bolha. Dentro há uma porta com caixa de correio. Do outro lado ouve-se o oitavo tique-taque. A corrente baralhou as instruções para voltar.',
      tasks: [
        build(['Uma onda', 'desce', 'as escadas.'], 'Começa pela onda.', 'Desce indica o movimento.'),
        build(['Ao ouvir o sino,', 'a baleia', 'subiu ao sótão.'], 'Começa pelo som.', 'A ação vem depois da vírgula.'),
        build(['Embora não tenha pés,', 'a Zim', 'vai conseguir descer.'], 'Começa pelo obstáculo.', 'Embora apresenta uma dificuldade que não impede a descida.'),
      ],
      reveal: 'Atrás da porta há uma cama de espuma. Duas pegadas de botas com dedos de raiz seguem para um relógio.',
    },
  ],
  endings: [
    { label: 'Assobiar pelo corrimão', text: 'A Zim segue o assobio. O mar desce degrau a degrau. Os arenques recebem um diploma e a Dot uma escada encharcada.', gift: 'A Zim assobia por um tubo de latão.' },
    { label: 'Fazer degraus de luz', text: 'Cada reflexo vira um degrau. A Zim escorrega de barriga. A Dot apanha a lua na chávena e devolve-a ao céu.', gift: 'A Zim traz uma gota luminosa numa chávena.' },
    { label: 'Dobrar o mar numa canção', text: 'No refrão, o mar cabe numa lágrima. A Zim espirra e enche o porto de uma vez. E os chinelos do presidente.', gift: 'A Zim espirra uma onda ao ritmo da tua canção.' },
  ],
  tell: 'Escreve ao faroleiro. Explica por que tocou o alarme, usa as duas notas e sugere como evitar outro banho.',
};
