import { PT } from '../curricula.js';
import { arrange } from '../items.js';

const targets = {
  spell: [
    'Aplicar regras de ortografia e de nasalidade',
    'Distinguir sílabas tónicas e usar acentos',
    'Distinguir palavras próximas pela grafia e pelo sentido',
  ],
  verb: [
    'Conjugar no presente e no passado',
    'Reconhecer o mais-que-perfeito e o particípio',
    'Aplicar o conjuntivo e o condicional',
  ],
  marks: [
    'Reconhecer tipos de frase e sinais finais',
    'Isolar o vocativo e separar elementos',
    'Pontuar o discurso direto e as explicações',
  ],
  class: [
    'Identificar nomes, adjetivos e verbos',
    'Reconhecer advérbios, pronomes e preposições',
    'Distinguir conjunções e determinantes',
  ],
  syntax: ['Identificar o sujeito', 'Reconhecer o predicado e os complementos', 'Identificar o predicativo e o agente da passiva'],
  meaning: [
    'Descobrir o sentido pelo contexto',
    'Relacionar palavras da mesma família',
    'Interpretar expressões em sentido figurado',
  ],
  read: ['Localizar informação no texto', 'Relacionar causas e consequências', 'Inferir intenções a partir de indícios'],
  source: ['Localizar uma informação', 'Cruzar dados de dois textos', 'Distinguir factos, hipóteses e fontes fiáveis'],
  order: ['Ordenar grupos numa frase', 'Ligar ideias numa sequência', 'Combinar orações com sentido'],
  edit: ['Escrever instruções claras', 'Evitar repetições e ambiguidades', 'Adaptar o registo ao destinatário'],
};
export const goals = Object.fromEntries(PT.years.map((year, i) => [year,
  Object.fromEntries(Object.entries(targets).map(([skill, lines]) => [skill, lines[i]]))]));

const areas = {
  spell: 'Escrita',
  marks: 'Escrita',
  edit: 'Escrita',
  read: 'Leitura',
  source: 'Leitura',
  meaning: 'Educação Literária',
};

export function align(q, level) {
  const part = areas[q.skillId] || 'Gramática';
  return { ...q, level, standard: 'AE · ' + level + '.º ano · ' + part };
}

export const build = (parts, hint, why) => arrange(parts, hint, why,
  'Ordena as partes. Começa por maiúscula e acaba com um sinal de pontuação.');
