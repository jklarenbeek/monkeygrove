import * as T from 'three';
import { reducedMotion } from '../a11y.js';
import { releaseBody } from '../avatar.js';
import { TRAILS } from '../models.js';
import { sculptor } from '../grove/sculptor.js';
import { pigments, wearing } from './look.js';

function studio() {
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xfffaf4, 0xffdbdd, 1.91));
  const key = new T.DirectionalLight(0xfff2d9, 2.24);
  key.position.set(-4, 7, 5);
  const rim = new T.DirectionalLight(0xc3eeff, 1.62);
  rim.position.set(4, 3, -4);
  scene.add(key, rim);
  return scene;
}

function pedestal(art, scene) {
  const b = art.batch(scene);
  for (const [y, color, w] of [[-.119, 0xbd6055, 1.16], [-.086, 0xff9f40, 1.22],
    [-.043, 0xffdc64, 1.24], [-.019, 0xfff2bd, 1.1], [-.013, 0xc89268, .68]]) {
    for (let i = -4; i <= 4; i++) {
      const z = i * w / 9;
      b.box(color, 0, y, z, w * Math.sqrt(1 - 4 * (z / w) ** 2), .04, w / 9);
    }
  }
  b.finish();
}

// One WebGL context. Paint all the tiles on a single contact sheet, copy
// the cells to the shelf, then release the preview bodies immediately.
function thumbnails(g, cards, { size = 128, standing = false, atlas } = {}) {
  if (!cards.length) return;
  const r = g.world.renderer, webgl = r.domElement;
  const n = Math.ceil(Math.sqrt(cards.length));
  const side = Math.min(size, Math.floor(Math.min(webgl.width, webgl.height) / n));
  const width = n * side;
  const sheet = studio(), cam = new T.OrthographicCamera(0, n, n, 0, .1, 18);
  cam.position.z = 8;
  const bodies = [];
  try {
    cards.forEach(({ look, rear }, i) => {
      const body = g.avatar.makeAvatarMesh(look, pigments(look), atlas);
      bodies.push(body);
      const turntable = new T.Group();
      turntable.rotation.x = .18;
      body.rotation.y = rear ? 2.72 : -.28;
      turntable.add(body);
      const bounds = new T.Box3().setFromObject(turntable);
      const span = bounds.getSize(new T.Vector3());
      const center = bounds.getCenter(new T.Vector3());
      const scale = .94 / Math.max(span.x, span.y);
      turntable.scale.setScalar(scale);
      turntable.position.set(i % n + .5 - center.x * scale, n - Math.floor(i / n) - (standing ? .98 + bounds.min.y * scale : .5 + center.y * scale), 0);
      sheet.add(turntable);
    });
    r.setViewport(0, 0, width / r.getPixelRatio(), width / r.getPixelRatio());
    r.render(sheet, cam);
    cards.forEach(({ canvas }, i) => {
      canvas.getContext('2d').drawImage(webgl, i % n * side, webgl.height - width + Math.floor(i / n) * side,
        side, side, 0, 0, canvas.width, canvas.height);
    });
  } finally {
    bodies.forEach(releaseBody);
    r.setViewport(0, 0, innerWidth, innerHeight);
  }
}

// Explorers in their own clothes, as pictures for a page (`dressUp` in screens/figures.js). They
// are painted just before the island in the same frame, so nobody sees them on the big canvas.
export function portraits(g, everybody, atlas, ready) {
  const draw = () => {
    g.mirror = null;
    try {
      for (const p of everybody) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 320;
        thumbnails(g, [{ look: wearing(p), canvas }], { size: 320, standing: true, atlas });
        ready(p, canvas.toDataURL('image/webp', .92));
      }
    } catch (error) { // the drawn animal stays, and the page goes on
      console.error('[portraits]', error);
    }
    ready();
    return false;
  };
  g.mirror = { draw, dispose() { g.mirror = null; ready(); } };
}

export function mirror(g, stage, cleanup) {
  g.mirror?.dispose();
  const r = g.world.renderer;
  const art = sculptor(), scene = studio(), camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 14);
  const calm = reducedMotion(), box = new T.Box3(), size = new T.Vector3();
  pedestal(art, scene);
  const glints = [];
  for (let i = 0; i < 10; i++) {
    const b = art.batch(scene);
    b.box(0xffffff, 0, 0, 0, .083, .027, .027);
    b.box(0xffffff, 0, 0, 0, .027, .099, .027);
    const spark = b.finish();
    spark.material = new T.MeshBasicMaterial();
    glints.push(spark);
  }
  let body, pending, turn = -.32, target = turn, time = 0, bounce = 0, down;
  const twirl = angle => { target += angle; };
  stage.onpointerdown = e => {
    stage.setPointerCapture(e.pointerId);
    down = { id: e.pointerId, x: e.clientX, start: target };
  };
  stage.onpointermove = e => {
    if (down?.id === e.pointerId) target = turn = down.start + (e.clientX - down.x) * .026;
  };
  stage.onpointercancel = () => { down = null; };
  stage.onpointerup = e => {
    if (down?.id === e.pointerId && Math.abs(e.clientX - down.x) < 6) {
      if (!calm) { bounce = 1; twirl(2 * Math.PI); }
      else twirl(Math.PI / 2);
    }
    down = null;
  };
  function fit(look, rear = false) {
    if (body) releaseBody(body);
    body = g.avatar.makeAvatarMesh(look, pigments(look));
    scene.add(body);
    box.setFromObject(body).getSize(size);
    target = (rear ? Math.PI : 0) - .32;
    turn += Math.round((target - turn) / (Math.PI * 2)) * Math.PI * 2;
    bounce = calm ? 0 : .58;
    const c = TRAILS.find(t => t.id === look.trail)?.color || 0xffea65;
    glints.forEach((star, i) => star.material.color.set(i % 3 ? c : 0xfffdf1));
  }
  function draw(dt) {
    if (!stage.isConnected) { dispose(); return false; }
    if (pending) { thumbnails(g, pending); pending = null; }
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return true;
    const aspect = rect.width / rect.height;
    const h = Math.max(size.y * 1.14 + .3, Math.max(1.38, size.x * 1.14 + .14) / aspect);
    camera.top = h / 2;
    camera.bottom = -h / 2;
    camera.right = h * aspect / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    const aim = size.y / 2 - .095;
    camera.position.set(0, aim + 1.24, 6);
    camera.lookAt(0, aim, 0);
    if (!calm) time += dt * .001;
    turn = calm ? target : turn + (target - turn) * (1 - Math.exp(-dt / 108));
    bounce = Math.max(0, bounce - dt / 630);
    body.position.y = .094 * Math.sin(bounce * Math.PI);
    body.rotation.y = turn + (down ? 0 : .085 * Math.sin(time * 1.7));
    body.rotation.z = .032 * Math.sin(time * 2.2);
    glints.forEach((star, i) => {
      const phase = i * 2.188 + time * .83;
      const x = (.57 + .13 * Math.sin(phase)) * (i % 2 ? -1 : 1);
      star.position.set(x, .12 + i * .092 + .08 * Math.cos(phase), -.58);
      star.rotation.z = time * .4;
      star.scale.setScalar(.68 + .34 * Math.cos(phase * 3));
    });
    r.setViewport(rect.left, innerHeight - rect.bottom, rect.width, rect.height);
    r.render(scene, camera);
    r.setViewport(0, 0, innerWidth, innerHeight);
    return true;
  }
  function dispose() {
    if (body) releaseBody(body);
    cleanup();
    art.dispose();
    glints.forEach(star => star.material.dispose());
    r.domElement.classList.remove('dress-sky');
    g.mirror = null;
  }
  r.domElement.classList.add('dress-sky');
  return g.mirror = { fit, draw, twirl, dispose, shelf: cards => { pending = cards; } };
}
