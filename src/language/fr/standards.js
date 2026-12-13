import { FR } from '../curricula.js';
import { arrange } from '../items.js';

const targets = {
  spell: ['Choisir une graphie selon le son', 'Accorder le groupe nominal', 'Distinguer des homophones en contexte'],
  verb: ['Accorder le verbe au présent', 'Former le futur et l’imparfait', 'Maîtriser les temps du récit et les participes'],
  marks: [
    'Reconnaître les signes de fin de phrase',
    'Ponctuer une liste et une apostrophe',
    'Ponctuer un dialogue et une explication',
  ],
  class: ['Identifier nom, verbe et adjectif', 'Classer déterminants, pronoms et adverbes', 'Identifier les mots de liaison'],
  syntax: ['Repérer le sujet', 'Identifier les compléments du verbe', 'Analyser les groupes et leurs fonctions'],
  meaning: ['Comprendre un mot en contexte', 'Relier les familles de mots', 'Interpréter le sens figuré'],
  read: ['Relever des indices dans un récit', 'Relier causes et conséquences', 'Déduire les intentions du personnage'],
  source: ['Repérer une information', 'Comparer deux documents', 'Distinguer observation, hypothèse et preuve'],
  order: ['Construire une phrase simple', 'Relier les étapes d’une action', 'Organiser une phrase complexe'],
  edit: ['Rédiger une consigne précise', 'Éviter répétitions et ambiguïtés', 'Adapter le registre au destinataire'],
};
export const goals = Object.fromEntries(FR.years.map((year, i) => [year,
  Object.fromEntries(Object.entries(targets).map(([skill, lines]) => [skill, lines[i]]))]));

const areas = {
  spell: 'Orthographe',
  marks: 'Écriture',
  edit: 'Écriture',
  read: 'Lecture',
  source: 'Lecture',
  meaning: 'Vocabulaire',
};

export function align(q, level) {
  const part = areas[q.skillId] || 'Grammaire';
  return { ...q, level, standard: 'Cycle 3 · ' + part };
}

export const build = (parts, hint, why) => arrange(parts, hint, why,
  'Remets les groupes dans l’ordre. Commence par une majuscule et finis par un signe de ponctuation.');
