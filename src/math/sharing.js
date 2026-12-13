// Both the island verb and the ferry draw from this inventory. History contains
// moves only. Rendering, assistance and assessment never change the inventory.
export class Shares {
  constructor(total, groups) {
    this.total = total;
    this.counts = Array(groups).fill(0);
    this.pile = total;
    this.history = [];
  }

  get remainder() { return this.total % this.counts.length; }
  get even() { return this.counts.every((n) => n === this.counts[0]); }
  get fair() { return this.even && this.pile === this.remainder; }

  deal(to, transfer = false) {
    if (!Number.isInteger(to) || to < 0 || to >= this.counts.length) return null;
    const from = this.pile ? -1 : this.counts.indexOf(Math.max(...this.counts));
    if (from >= 0 && (!transfer || this.counts[from] - this.counts[to] < 2)) return null;
    if (from < 0) this.pile--;
    else this.counts[from]--;
    this.counts[to]++;
    const move = { from, to };
    this.history.push(move);
    return move;
  }

  undo() {
    const move = this.history.pop();
    if (!move) return null;
    this.counts[move.to]--;
    if (move.from < 0) this.pile++;
    else this.counts[move.from]++;
    return move;
  }
}
