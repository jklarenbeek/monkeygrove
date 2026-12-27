// The sea of the page with the three villages. Shallow water shines around every island, and a dotted
// line, as on the map in the bottle, leads from one to the next. The bottle itself drifts along it.
import * as T from 'three';

const shallows = [[1.34, 0x3fc6cd], [1.22, 0x5fd8d3], [1.11, 0x8debdc]], DOTS = 26;

// Rings of flat blocks below an island of w by d.
export function shallow(art, group, w, d) {
  const b = art.batch(group, true), rows = 9;
  shallows.forEach(([wide, colour], ring) => {
    const deep = d / 2 + 1.9 - ring * .55, long = w / 2 * wide;
    for (let i = 0; i < rows; i++) {
      const z = (i + .5) / rows * 2 - 1;
      b.box(colour, Math.sin(i * 2.4 + ring) * .12, -.95 + ring * .03, z * deep, 2 * long * Math.sqrt(1 - z * z * .82), .04, deep * 2 / rows);
    }
  });
  return art.air(b.finish(), .45);
}

function bottle(art, scene) {
  const group = art.group(scene), b = art.batch(group);
  b.box(0x3f9f7a, 0, 0, 0, .92, .44, .44);
  b.box(0x57bd92, 0, .17, .02, .8, .12, .44);
  b.box(0xfff1cf, -.04, .02, .06, .56, .2, .42);
  b.box(0xe2574c, -.04, .02, .07, .12, .22, .42);
  b.box(0x3f9f7a, .56, 0, 0, .24, .24, .24);
  b.box(0xb9834f, .74, 0, 0, .16, .18, .18);
  b.finish();
  const foam = art.batch(group, true);
  foam.box(0xd9fbf4, 0, -.24, .1, 1.3, .05, .5);
  foam.finish();
  return group;
}

export function route(art, scene) {
  const shape = new T.BoxGeometry(.5, .16, .1), mesh = new T.InstancedMesh(shape, new T.MeshBasicMaterial({ toneMapped: false }), DOTS * 2);
  mesh.frustumCulled = false;
  scene.add(art.air(mesh, .45));
  const post = bottle(art, scene), legs = [], at = new T.Matrix4(), turn = new T.Quaternion(), one = new T.Vector3(1, 1, 1), p = new T.Vector3(), q = new T.Vector3(), up = new T.Vector3(0, 0, 1);
  return {
    // `isles` are the middles of the islands. Side by side they leave no room for a line.
    lay(isles, wide) {
      legs.length = 0;
      for (let i = 1; i < isles.length; i++) {
        // From the beach of one to just above the low roofs of the next, on the side where it comes from.
        const a = isles[i - 1], b = isles[i], from = a.y - 2.3, to = b.y + 3.5, side = b.x - Math.sign(b.x) * 2.7, down = from - to;
        if (!wide && down > 1) legs.push(new T.CubicBezierCurve3(new T.Vector3(a.x * .55, from, 0), new T.Vector3(a.x * .4, from - down * .7, 0),
          new T.Vector3(side * .5, to + down * .7, 0), new T.Vector3(side, to, 0)));
      }
      let n = 0;
      for (const leg of legs) {
        const count = Math.min(DOTS, Math.max(2, Math.round(leg.getLength() / .95)));
        for (let i = 0; i < count; i++) {
          leg.getPointAt(i / (count - 1), p);
          leg.getTangentAt(i / (count - 1), q);
          mesh.setMatrixAt(n++, at.compose(p, turn.setFromAxisAngle(up, Math.atan2(q.y, q.x)), one));
        }
      }
      mesh.count = n;
      mesh.visible = post.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
    // There, a rest at the island, and on to the next one.
    move(t, calm) {
      if (!legs.length) return;
      const u = calm ? .5 : t / 24 % legs.length, leg = legs[Math.floor(u)], k = T.MathUtils.smoothstep(u % 1, .06, .94);
      leg.getPointAt(k, post.position);
      post.position.z = 1;
      post.position.y += calm ? 0 : Math.sin(t * 1.7) * .1;
      post.rotation.z = calm ? .12 : .12 + Math.sin(t * 1.2) * .16;
      post.scale.setScalar(Math.min(1, (1 - Math.abs(2 * (u % 1) - 1)) * 14));
    },
    dispose() { mesh.dispose(); shape.dispose(); mesh.material.dispose(); },
  };
}
