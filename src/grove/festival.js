import { seed, goal, layout, strings, counts, turned, readDesign, exact, paints } from './lanterns.js';

// Enumerate the entire board, including overshoots. Every cell is reachable
// using the two steppers, even when turning would need a fifth or sixth row.
export const boards = strings.flatMap((rows) => counts.map((each) => layout(rows, each)));
export const solutions = boards.filter((b) => b.total === goal);
export const choices = ['two', 'three', 'four', 'turn'];
const order = { 2: [3, 4], 3: [2, 4], 4: [3, 2] };

export function festival() {
  return {
    seed, goal, objects: { strings, lightsPerString: counts },
    actions: ['addRow', 'removeRow', 'addLight', 'removeLight', 'turn', 'paint'],
    layouts: boards, examples: solutions,
  };
}

// A round starts at a known solution. Bind an optional suggestion to this
// particular turn. Repeat visits to the same shape don't revive old replies.
export function options(design, found, early, round) {
  const from = readDesign(design);
  if (!from || !Number.isSafeInteger(round) || round < 1 || typeof early !== 'boolean'
    || !Array.isArray(found) || found.some((r) => !strings.includes(r)) || solutions.length < 2) return null;
  const rows = order[from.rows].filter((r) => !found.includes(r));
  const targets = rows.length ? rows : order[from.rows];
  const allowed = targets.map((r) => choices[r - 2]);
  const flip = turned(from);
  if (!early && flip && targets.includes(flip.rows)) allowed.push('turn');
  const key = [seed, from.rows, from.paint, ...allowed, round].join('/');
  return { key, from, allowed };
}

// The local choice is also the fallback for absent, invalid or stale input.
// After 3 × 4 prefer two rows. After 4 × 3 try a turn if it is still new.
export function localChoice(context) {
  const { allowed, from } = context;
  return from.rows === 4 && allowed.includes('turn') ? 'turn' : allowed[0];
}

export function admit(context, reply) {
  if (!context || !exact(reply, ['key', 'choice']) || reply.key !== context.key
    || !context.allowed.includes(reply.choice)) return null;
  const rotate = reply.choice === 'turn';
  const rows = rotate ? turned(context.from)?.rows : strings[choices.indexOf(reply.choice)];
  const example = solutions.find((s) => s.rows === rows);
  if (!example || rows === context.from.rows) return null;
  return { rows, rotate, example };
}

export function nextGoal(context, reply) {
  if (!context) return null;
  return admit(context, reply) || admit(context, { key: context.key, choice: localChoice(context) });
}

export class Festival {
  constructor(design = null) {
    const saved = readDesign(design);
    this.found = new Set(saved ? [saved.rows] : []);
    this.board = saved ? layout(saved.rows, saved.each) : layout(3, 2);
    this.paint = saved?.paint ?? 0;
    this.target = null;
    this.round = 0;
  }

  get lit() {
    return this.board.total === goal && (!this.target || this.target.rows === this.board.rows);
  }

  get design() {
    const { rows, each } = this.board;
    return this.lit ? readDesign({ seed, rows, each, paint: this.paint }) : null;
  }

  another(early, reply) {
    if (!this.lit) return;
    this.target = nextGoal(options(this.design, [...this.found], early, ++this.round), reply);
    if (!this.target.rotate) this.board = layout(this.board.rows, 2);
  }

  hint() {
    if (this.lit) return null;
    if (this.target?.rotate && turned(this.board)?.total === goal) return 'turn';
    const { rows, total } = this.board;
    if (this.target && rows !== this.target.rows) return rows < this.target.rows ? 'addRow' : 'removeRow';
    return total < goal ? 'addLight' : 'removeLight';
  }

  move(action) {
    if (action === 'paint') {
      this.paint = (this.paint + 1) % paints.length;
      return true;
    }
    const { rows, each } = this.board;
    const steps = {
      addRow: layout(rows + 1, each), removeRow: layout(rows - 1, each),
      addLight: layout(rows, each + 1), removeLight: layout(rows, each - 1),
    };
    const next = action === 'turn' ? turned(this.board) : !this.lit && Object.hasOwn(steps, action) && steps[action];
    if (!next) return false;
    this.board = next;
    if (this.lit) {
      this.target = null;
      this.found.add(next.rows);
    }
    return true;
  }
}
