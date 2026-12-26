// Dot's post plane. The same small biplane returns over the villages once
// the pilot has finished a route. Each wing, stripe and wheel is a voxel.
function plane(art, scene, round) {
  const body = art.group(scene);
  const b = art.batch(body);
  const red = [0xff4b3b, 0x13bba2, 0x9762da][round % 3];
  const cream = 0xfff1cc, ink = 0x473448, gold = 0xffb33e;
  b.box(red, 0, 0, -.22, .89, .78, 1.99);
  b.box(red, 0, .051, 1, .49, .49, 1.07);
  b.box(cream, 0, -.06, -1.32, .75, .59, .25);
  b.box(ink, 0, 0, -1.563, .29, .29, .34);
  b.box(ink, 0, .39, .03, .76, .13, .78);
  b.box(gold, 0, .61, .017, .61, .51, .554);
  b.box(0xffdc55, 0, .84, -.031, .442, .13, .394);
  b.box(ink, 0, .713, .009, .65, .098, .586);
  for (const dir of [-1, 1]) {
    b.box(ink, .529 * dir, -.51, -.51, .147, .39, .44);
    b.box(gold, .61 * dir, -.51, -.51, .08, .177, .216);
    b.box(cream, .48 * dir, .093, -.21, .078, .14, 1.79);
    for (const y of [-.14, .529]) {
      const z = y > 0 ? -.795 : -.361;
      b.box(red, 1.21 * dir, y, z, 1.861, .156, .86);
      b.box(cream, 1.744 * dir, y, z, .224, .172, .884);
      b.box(red, 2.195 * dir, y, z, .21, .154, .603);
      b.box(ink, 1.488 * dir, .174, z, .085, .653, .089);
    }
    b.box(cream, .53 * dir, .096, 1.268, .81, .137, .467);
    b.box(red, .849 * dir, .096, 1.268, .221, .15, .494);
  }
  b.box(red, 0, .409, 1.446, .128, .691, .502);
  b.box(cream, 0, .527, 1.45, .146, .16, .503);
  b.finish();
  const propeller = art.group(body, 0, 0, -1.581);
  const blade = art.batch(propeller);
  blade.box(ink, 0, 0, 0, 2.286, .121, .098);
  for (const s of [-1, 1]) blade.box(gold, s * 1.154, 0, 0, .223, .14, .1);
  blade.finish();
  return { body, propeller };
}

export function fly(art, scene, flight, round) {
  const { body, propeller } = plane(art, scene, round);
  const wisps = Array.from({ length: 10 }, (_, i) => {
    const cloud = art.group(scene);
    const b = art.batch(cloud, true);
    b.box(0xc9f0ff, 0, 0, 0, 2.32, .24, .69);
    b.box(0xfffdfa, .047, .191, 0, 1.646, .274, .602);
    b.box(0xfffdfa, -.154, .38, 0, .765, .223, .499);
    art.air(b.finish());
    cloud.position.z = -7 - i;
    return cloud;
  });
  return (_dt, t, calm) => {
    const { lane = 1, progress = 0 } = flight.pass || {};
    const arc = Math.sin(Math.PI * progress), bank = (lane - 1) * arc;
    body.rotation.set(-.37 + .31 * arc, -.52 * bank, -.63 * bank + .047 * Math.sin(t * 1.87));
    body.position.set(bank * 3.13, -.81 + 2.137 * arc + .087 * Math.sin(t * 2.94), 1.252 - 1.852 * arc);
    body.scale.setScalar(1 - .52 * arc);
    propeller.rotation.z = t * 31;
    const distance = calm ? 0 : t * .184 + (flight.index + progress) * .63;
    wisps.forEach((g, i) => {
      const f = (i / 10 + distance) % 1;
      g.position.x = (i % 2 ? -1 : 1) * (1.45 + f * (i % 3 + 5.32));
      g.position.y = .941 - 5.27 * f;
      g.scale.setScalar(.24 + 1.38 * f);
    });
  };
}

export function mapPlane(art, scene, flights) {
  const { body, propeller } = plane(art, scene, flights - 1);
  body.scale.setScalar(.59);
  return (t, wide, width, height) => {
    const pos = t * .44 - .5;
    const x = Math.sin(pos);
    const y = Math.sin(2 * pos);
    body.position.set(x * width * .29, (wide ? .281 : -.157) * height + .472 * y, 0);
    body.rotation.set(-.46, -Math.PI / 2 * Math.cos(pos), -.266 * y);
    propeller.rotation.z = t * 28;
  };
}
