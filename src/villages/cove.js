// The last choice of celebration is saved. The toys themselves are just
// for this visit. A new tap can interrupt the echo at any time.
export function celebrationGame(gift) {
  return { gift, taps: [], echo: null, direction: 1 };
}

export function celebrateWith(game, i) {
  if (![0, 1, 2].includes(i)) return false;
  if (game.gift === 'kite') {
    game.direction = i;
    return true;
  }
  if (game.gift === 'picnic') {
    if (game.taps.length === 3) game.taps.length = 0;
    game.taps.push(i);
    return true;
  }
  if (game.taps.length === 4) {
    game.taps.length = 0;
    game.echo = null;
  }
  game.taps.push(i);
  if (game.taps.length === 4) game.echo = { elapsed: 0, at: -1 };
  return true;
}

export function nextNote(game, dt) {
  const echo = game.echo;
  if (!echo) return;
  echo.elapsed += dt;
  if (echo.elapsed < .55) return;
  echo.elapsed = 0;
  if (++echo.at === 4) game.echo = null;
  // A distinct final rest turns off the last light, even with sound off.
  return game.taps[echo.at] ?? null;
}
