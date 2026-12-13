// The toys in the secret cove each react to three large controls.
function kite(art, party, play) {
  const line = art.group(party, .45, 1.28, .96);
  const b = art.batch(line);
  b.box(0xfffde4, 0, 1.36, 0, .057, 2.72, .07);
  for (let i = 1; i < 4; i++) {
    for (const sign of [-1, 1]) b.box(i % 2 ? 0x24d6c1 : 0xffc845,
      .11 * sign, i * .583, .036, .153, .164, .064);
  }
  for (let i = -3; i <= 3; i++) b.box(i % 2 ? 0xff594c : 0xffc743,
    0, 3.088 + i * .213, 0, 1.652 - Math.abs(i) * .467, .23, .144);
  b.box(0xfff1b3, 0, 3.08, .08, .68, .557, .061);
  b.box(0xf34a4e, 0, 3.032, .139, .329, .261, .085);
  for (const sign of [-1, 1]) b.box(0xf34a4e, .13 * sign, 3.197, .139, .139, .191, .085);
  b.finish();
  let velocity = 0;
  return (dt, t, calm) => {
    const target = (1 - play.direction) * .681 + .073 * Math.sin(2.62 * t);
    if (calm) line.rotation.z = target;
    else {
      const elapsed = Math.min(dt, .041);
      velocity += ((target - line.rotation.z) * 55 - velocity * 9.16) * elapsed;
      line.rotation.z += velocity * elapsed;
    }
  };
}

function picnic(art, party, play) {
  const cloth = art.batch(party);
  cloth.box(0xed6652, 0, .061, 1.372, 9.163, .08, 1.235);
  const shares = [];
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 1.504;
    cloth.box(0xffebb2, x, .168, 1.462, 1.226, .151, .91);
    cloth.box(0xfffafd, x, .228, 1.462, 1.10, .088, .83);
    for (let j = 0; j < 3; j++) {
      const g = art.group(party, x + (j - 1) * .36, .44, 1.584);
      const pieces = [0xff3948, 0xffab1a, 0x7dbf27].map((tint) => {
        const fruit = art.batch(g);
        fruit.box(tint, 0, 0, 0, .335, .232, .32);
        fruit.box(tint, 0, 0, 0, .236, .34, .29);
        fruit.box(0x318848, .06, .204, .023, .149, .074, .131);
        return fruit.finish();
      });
      shares.push({ pieces, j });
    }
  }
  cloth.finish();
  let count = -1;
  return () => {
    if (count === play.taps.length) return;
    count = play.taps.length;
    for (const { pieces, j } of shares) pieces.forEach((f, index) => {
      f.visible = play.taps[j] === index;
    });
  };
}

function song(art, party, play) {
  const notes = [0xffae51, 0xff7299, 0x79ffee].map((tint, i) => {
    const b = art.batch(party, true);
    b.box(tint, 0, 0, 0, .339, .241, .135);
    b.box(tint, .123, .242, 0, .114, .491, .135);
    b.box(tint, .226, .487, 0, .305, .127, .135);
    const note = b.finish();
    note.position.set((i - 1) * 1.664, 2.31, .76);
    return note;
  });
  return (_, t) => {
    const active = play.echo ? play.taps[play.echo.at] : play.taps.at(-1);
    notes.forEach((note, i) => {
      note.scale.setScalar(active === i ? 1.54 : .861);
      note.position.y = 2.244 + (active === i ? .271 : 0) + .108 * Math.sin(t * 3.7 + i);
    });
  };
}

export const toys = { kite, picnic, song };
