import { ES } from '../curricula.js';
import { arrange } from '../items.js';

const targets = {
  spell: ['Usar las reglas de c, z, g y r', 'Aplicar las reglas de acentuación', 'Distinguir hiatos y tildes diacríticas'],
  verb: ['Concordar el verbo con el sujeto', 'Distinguir pasado y futuro', 'Elegir el modo y el tiempo según el sentido'],
  marks: ['Abrir y cerrar preguntas y exclamaciones', 'Separar llamadas y enumeraciones', 'Puntuar citas y explicaciones'],
  class: [
    'Distinguir nombres, adjetivos y verbos',
    'Reconocer determinantes, pronombres y adverbios',
    'Distinguir preposiciones, conjunciones y pronombres',
  ],
  syntax: ['Encontrar el sujeto', 'Separar sujeto y predicado', 'Localizar complementos y sujeto omitido'],
  meaning: [
    'Deducir el significado por el contexto',
    'Relacionar palabras de la misma familia',
    'Interpretar expresiones figuradas',
  ],
  read: ['Encontrar detalles en un relato', 'Relacionar causas y consecuencias', 'Inferir intenciones a partir de indicios'],
  source: ['Localizar un dato en un documento', 'Combinar datos de dos textos', 'Distinguir hechos, hipótesis y fuentes fiables'],
  order: [
    'Ordenar sujeto, verbo y complementos',
    'Unir ideas en el orden adecuado',
    'Conectar causas, condiciones y consecuencias',
  ],
  edit: ['Escribir instrucciones claras', 'Evitar repeticiones y ambigüedades', 'Adaptar el registro al destinatario'],
};
export const goals = Object.fromEntries(ES.years.map((year, i) => [year,
  Object.fromEntries(Object.entries(targets).map(([skill, lines]) => [skill, lines[i]]))]));

const areas = {
  spell: '5.1',
  marks: '5.1',
  edit: '9.2',
  read: '4.1',
  source: '6.1',
};

export function align(q, level) {
  const part = areas[q.skillId] || '9.1';
  return { ...q, level, standard: 'LCL · ' + (level === 4 ? '2.º' : '3.er') + ' ciclo · ' + part };
}

export const build = (parts, hint, why) => arrange(parts, hint, why,
  'Ordena los trozos. Empieza con mayúscula y termina con un signo de puntuación.');
