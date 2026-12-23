// The 64-step mastery ladder — the canonical SEQUENCE the three pillars share
// (SUPER_PROMPT §5, docs/04-64-step-ladder.md). 64 steps, id 0..63, in 8 bands of 8;
// `grade = (step >> 3) + 1`. Each step is a *named level of thinking* (not a getal-
// grootte bucket), with the visual model, the domain, the world it is played in, the
// misconception traps it can spring, and the legacy 18-skill `legacyGroup` whose Elo
// rating seeds it on the 18->64 migration.
//
// This is the missing backbone the §3 audit named ("the 64-step ladder is paper-only").
// It is PURE DATA: no DOM, no engine import. It is cross-checked against the Tree of
// Learning in tests/ladder-coherence.test.mjs — every GETALLEN/VERHOUDINGEN step sits
// on exactly one Tree path, and a step and its path always agree on the SLO domain.
//
// The chart and grid steps also live on the Tree. The remaining measurement,
// money and pattern steps are covered outside it.
import { SLO_DOMAINS } from './domains.js';
import { STEP_DATA } from './sequences.js';

export const LADDER_STEPS = STEP_DATA.map(([domain, world, name, model, legacyGroup, misconception], id) => Object.freeze({
  id,
  band: id >> 3,
  grade: (id >> 3) + 1,
  domain,
  world,
  name,
  model,
  legacyGroup,
  misconception: Object.freeze([...misconception]),
  // Strictly linear ladder: each step's supporting prerequisite is the step before it.
  prereq: id === 0 ? Object.freeze([]) : Object.freeze([id - 1]),
}));

export const LADDER_SIZE = LADDER_STEPS.length; // 64

const _byId = {};
for (const s of LADDER_STEPS) _byId[s.id] = s;
export const ladderStep = (id) => _byId[id] || null;

// All steps in these two domains are on the Tree, plus graphs and grids.
export const TREE_DOMAINS = Object.freeze(['GETALLEN', 'VERHOUDINGEN']);
export const isTreeStep = (step) => TREE_DOMAINS.includes(step.domain) || step.id === 15 || step.id === 55;

// Re-export so callers reading the ladder get the same SLO vocabulary.
export { SLO_DOMAINS };
