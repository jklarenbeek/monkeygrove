import { Shares } from '../math/sharing.js';
import { cues, tasks } from './content.js';
import { narrator } from './words.js';
import { flow } from './vendor/flow.js';

export const say = narrator(cues);

// The profile is the only durable slot. Another tab may hold the lock while the
// explorer changes, so recheck the owner inside it. A failed write leaves
// the solved board in the scene, never in the next unrelated save.
export function openTutor(profile, active, save, locks) {
  return {
    async set(key, value) {
      const write = () => {
        if (active() !== profile) throw new Error('Another explorer is playing');
        const before = profile.grove;
        profile.grove = { ...before, [key]: structuredClone(value) };
        const result = save();
        if (result) return result;
        if (before) profile.grove = before;
        else delete profile.grove;
        throw new Error('The summary was not saved');
      };
      return (locks?.request ? locks.request('ledger:monkeygrove.save', write) : Promise.resolve().then(write));
    },
  };
}

export class Quest {
  constructor(index, last) {
    this.index = index;
    this.task = tasks[index];
    this.board = new Shares(this.task.total, this.task.groups);
    this.state = 'play';
    this.last = last;
    this.hint = null;
    this.firstFull = null;
  }

  send(event) {
    const next = flow[this.state][event];
    if (typeof next === 'string') this.state = next;
  }

  get guiding() {
    return this.task.scene === 'picnic' && this.state === 'compare';
  }

  get suggestedPlate() {
    const { counts } = this.board;
    return this.guiding ? counts.indexOf(Math.min(...counts)) : -1;
  }

  help() {
    if (this.state === 'won') return;
    if (this.task.scene === 'picnic') {
      // One example on the live plates. No simulated answers or locked targets.
      this.send(this.guiding ? 'try' : 'help');
      this.hint = 'compare';
      return;
    }
    if (this.state === 'play') {
      // If comparison alone was already tried, change representation.
      const previous = this.hint || (this.last?.aided && !this.last.matchedFirst && this.last.hint);
      this.send(previous === 'compare' ? 'match' : 'help');
    } else this.send(this.state === 'small' ? 'try' : 'next');
    if (this.state !== 'play') this.hint = this.state;
  }

  tap(to) {
    if (this.state === 'won') return null;
    const b = this.board;
    const move = b.deal(to, true);
    if (!move) return null;
    if (b.pile === b.remainder && !this.firstFull) this.firstFull = [...b.counts];
    // A genuine remainder needs a deliberate choice to leave it behind.
    if (b.fair && !b.remainder) this.send('win');
    else if (!this.guiding || b.even) this.send('move');
    return move;
  }

  leave() {
    if (this.board.remainder && this.board.fair) this.send('win');
  }

  undo() {
    if (this.state === 'won') return;
    this.send('move');
    return this.board.undo();
  }

  cue() {
    const b = this.board;
    if (this.state === 'won') return b.remainder ? 'spareWin' : this.task.scene === 'picnic' ? 'picnicWin' : 'win';
    if (this.task.scene === 'picnic') {
      if (!b.pile) return this.guiding ? 'guideMove' : 'repair';
      if (this.guiding) return b.even ? 'guide' : 'guideLess';
      if (this.hint && b.even && b.history.length) return 'carryOn';
      return 'picnic';
    }
    if (this.state === 'compare') return b.fair ? 'hintSpare' : b.even ? 'equal' : 'compare';
    if (this.state === 'pair' && b.pile === b.total) return 'deal';
    if (this.state !== 'play') return this.state;
    if (b.remainder && (b.fair || b.pile === 0)) return b.fair ? 'hintSpare' : 'undoSpare';
    return b.pile ? (b.remainder ? 'spare' : this.task.scene) : 'move';
  }

  summary() {
    if (this.state !== 'won') return null;
    const { total, groups, scene } = this.task;
    return {
      total, groups, scene, completed: true, aided: !!this.hint, hint: this.hint,
      firstFull: this.firstFull, matchedFirst: this.firstFull.every((n) => n === Math.floor(total / groups)),
    };
  }
}
