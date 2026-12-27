// Signs that float above tiles: the marks on the number line, the counts of a hint, the pile.
// On a phone the whole chamber is on the screen and a tile is small, so a sign grows until it is
// `least` pixels tall. Its foot stays where it is.
export class Signs {
  constructor(place) { this.place = place; this.list = []; this.seen = null; }

  // `row`: 1 stands above row 0. `aside`: tiles to step to the right, only when the sign had to grow.
  stand(sprite, tile, foot, least, { row = 0, aside = 0 } = {}) {
    const at = this.place.worldPos(tile.x, tile.z, foot);
    sprite.position.copy(at);
    const step = aside ? this.place.worldPos(tile.x + aside, tile.z).x - at.x : 0;
    this.list.push({ sprite, x: at.x, foot: at.y, least, row, step, wide: sprite.scale.x, tall: sprite.scale.y });
    this.seen = null;
  }

  drop(sprites) { this.list = this.list.filter(s => !sprites.includes(s.sprite)); }

  update(world) {
    const unit = window.innerHeight * (world?.zoom || 1) / (world?.baseVSpan || 12); // pixels for one unit
    if (unit === this.seen) return;
    this.seen = unit;
    const large = Math.min(window.innerWidth, window.innerHeight) >= 600 ? 1.4 : 1;
    for (const { sprite, x, foot, least, row, step, wide, tall } of this.list) {
      const more = Math.max(1, least * large / (tall * unit)), high = tall * more;
      sprite.scale.set(wide * more, high, 1);
      sprite.position.x = x + (more > 1 ? step : 0);
      sprite.position.y = foot + high * (.5 + row * 1.5);
    }
  }
}
