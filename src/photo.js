// A photo of your own island. Everything else leaves the picture and the island goes on as usual:
// walk, zoom, tap your pet for a trick, and press the round button at the right moment. The photo
// is drawn on a card that a child can colour and save as a file on this device. It is not kept in
// the game and not sent anywhere, and there is no name on it.
import { Vector3 } from 'three';
import { audio } from './audio.js';
import { ease, tween } from './anim.js';
import { t } from './i18n.js';
import { say } from './atlas/paper.js';
import { reducedMotion } from './a11y.js';
import { activeProfile } from './state.js';
import { dressUp, explorer, picture } from './screens/figures.js';
import './photo.css';

const NEAR = 2.8;                                // zoom: the explorer fills a good part of the frame
const WIDE = 1080, EDGE = 54, FOOT = 170;         // the card, in pixels
const CARDS = [
  { paper: '#fffdf6', ink: '#5b3d1e', signs: [] },
  { paper: '#bfeaf5', ink: '#134b67', signs: ['🐚', '🌊', '🐚', '⭐'] },
  { paper: '#cdeebb', ink: '#27502a', signs: ['🌸', '🍃', '🌼', '🍌'] },
  { paper: '#ffd9e6', ink: '#7c2948', signs: ['💛', '🌺', '💛', '🌺'] },
  { paper: '#26305f', ink: '#fff3c4', signs: ['⭐', '🌙', '✨', '⭐'] },
];

/** What stands inside the frame now. Drawing and reading happen in one go: the picture is gone after that. */
export function snap(world, frame) {
  world.update(0);
  const from = world.renderer.domElement, box = from.getBoundingClientRect();
  const scale = from.width / box.width, out = document.createElement('canvas');
  out.width = WIDE - EDGE * 2;
  out.height = Math.round(out.width * frame.height / frame.width);
  out.getContext('2d').drawImage(from, (frame.left - box.left) * scale, (frame.top - box.top) * scale,
    frame.width * scale, frame.height * scale, 0, 0, out.width, out.height);
  return out;
}

// A figure as a picture for the canvas. A photo without its little heads is still a photo.
const load = art => new Promise(done => {
  const painted = art.match(/^<img .*src="([^"]+)"/)?.[1], size = painted || art.match(/viewBox="[-\d.]+ [-\d.]+ ([\d.]+) ([\d.]+)"/);
  if (!size) return done(null);
  const image = new Image();
  image.onload = () => done(image);
  image.onerror = () => done(null);
  const open = art.includes('xmlns=') ? '<svg' : '<svg xmlns="http://www.w3.org/2000/svg"';
  if (painted) image.src = painted;
  else image.src = 'data:image/svg+xml,' + encodeURIComponent(art.replace('<svg', `${open} width="${size[1]}" height="${size[2]}"`));
});

export function drawCard(shot, look, heads, font) {
  const out = document.createElement('canvas'), pen = out.getContext('2d');
  out.width = WIDE;
  out.height = EDGE + shot.height + FOOT;
  pen.fillStyle = look.paper;
  pen.fillRect(0, 0, out.width, out.height);
  pen.drawImage(shot, EDGE, EDGE);
  pen.strokeStyle = look.ink + '33';
  pen.lineWidth = 4;
  pen.strokeRect(EDGE, EDGE, shot.width, shot.height);
  const middle = EDGE + shot.height + FOOT / 2;
  pen.fillStyle = look.ink;
  pen.textBaseline = 'middle';
  pen.font = `900 62px ${font}`;
  pen.fillText('Monkey Grove', EDGE + 6, middle + 4);
  let right = WIDE - EDGE;
  for (const head of heads) {
    const high = 128, wide = high * head.width / head.height;
    pen.drawImage(head, right -= wide, middle - high / 2, wide, high);
    right -= 14;
  }
  pen.textAlign = 'center';
  pen.font = `92px ${font}`;
  const x = [EDGE + 8, WIDE - EDGE - 8], y = [EDGE + 10, EDGE + shot.height - 8];
  look.signs.forEach((sign, i) => {
    pen.save();
    pen.translate(x[i % 2], y[i >> 1]);
    pen.rotate((i % 2 ? 1 : -1) * .2);
    pen.fillText(sign, 0, 0);
    pen.restore();
  });
  return out;
}

// "Look here!" The explorer and the pet turn to the camera, unless they are in the middle of a hop.
function lookHere({ world, player, pet }) {
  const eye = world.camera.getWorldDirection(new Vector3()), yaw = Math.atan2(-eye.x, -eye.z);
  for (const who of [player, pet]) {
    if (!who?.mesh || who.hopping || who.riding) continue;
    who.mesh.rotation.y = yaw;
    if ('facing' in who) who.facing = yaw;
  }
}

export function camera(g) {
  if (g.mode !== 'hub' || g.transitioning || document.getElementById('camera')) return;
  const place = g.place, calm = reducedMotion(), root = document.createElement('div');
  const { world, input } = g, before = { zoom: world.zoom, chosen: input?.userZoom };
  let shot = null, look = 0, link = null, turn = 0, heads = [];
  root.id = 'camera';
  root.innerHTML = `
    <div class="ph-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <div class="ph-flash" aria-hidden="true"></div>
    <figure class="ph-card"><img alt="Monkey Grove"></figure>
    <button type="button" class="round-btn" id="ph-close" aria-label="${t('ui.close')}">✖️</button>
    <div class="ph-bar">
      <button type="button" id="ph-snap" aria-label="${say('Foto’s', 'Photos')}"><b aria-hidden="true">📷</b></button>
      <button type="button" class="btn soft" id="ph-again">📷 ${say('Nog eens', 'Again')}</button>
      <button type="button" class="round-btn" id="ph-colour" aria-label="${say('Kies andere kleuren', 'Change colours')}">🎨</button>
      <button type="button" class="btn green" id="ph-save">↓ ${say('Bewaar', 'Save')}</button>
    </div>`;
  const $ = id => root.querySelector(id), image = $('img');
  const show = async () => {
    const mine = ++turn, card = drawCard(shot, CARDS[look], heads, getComputedStyle(document.body).fontFamily);
    const file = await new Promise(done => card.toBlob(done, 'image/png'));
    if (!file || mine !== turn || !root.isConnected) return;
    if (link) URL.revokeObjectURL(link);
    image.src = link = URL.createObjectURL(file);
    root.classList.add('done');
  };
  const close = () => {
    turn++;
    clearInterval(watch);
    removeEventListener('keydown', key, true);
    document.body.classList.remove('photographing');
    if (link) URL.revokeObjectURL(link);
    root.remove();
    nearer?.cancel?.();
    if (input) input.userZoom = before.chosen;
    if (g.place === place) world.setZoom(before.zoom);
  };
  const back = () => {
    turn++;
    root.classList.remove('done');
    $('#ph-snap').focus({ preventScroll: true });
  };
  const key = e => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    root.classList.contains('done') ? back() : close();
  };
  // A door, a film or a page takes the child somewhere else: the camera goes back in the bag.
  const watch = setInterval(() => {
    if (g.mode !== 'hub' || g.place !== place || g.transitioning || document.querySelector('#screens .screen')) close();
  }, 200);
  $('#ph-close').onclick = () => { audio.sfx('click'); close(); };
  $('#ph-again').onclick = () => { audio.sfx('click'); back(); };
  $('#ph-colour').onclick = () => { audio.sfx('pop'); look = (look + 1) % CARDS.length; show(); };
  $('#ph-snap').onclick = async () => {
    audio.sfx('click');
    lookHere(g);
    shot = snap(g.world, $('.ph-frame').getBoundingClientRect());
    if (!calm) { root.classList.remove('flash'); void root.offsetWidth; root.classList.add('flash'); }
    const me = activeProfile() || {}, pet = me.avatar?.pet && picture(me.avatar.pet);
    await dressUp(g, [me], () => root.isConnected);
    heads = (await Promise.all([pet, explorer(me)].filter(Boolean).map(load))).filter(Boolean);
    if (!root.isConnected) return;
    await show();
    if (!root.isConnected) return;
    audio.sfx('sparkle');
    $('#ph-save').focus({ preventScroll: true });
  };
  $('#ph-save').onclick = () => {
    const a = document.createElement('a');
    a.href = link;
    a.download = 'monkeygrove.png';
    a.click();
    audio.sfx('chest');
  };
  addEventListener('keydown', key, true);
  document.body.append(root);
  document.body.classList.add('photographing');
  $('#ph-snap').focus({ preventScroll: true });
  // Closer to the explorer, who looks up. Two fingers or the wheel bring the whole island back.
  const near = Math.max(world.zoom, NEAR);
  const nearer = tween({ ms: calm ? 1 : 650, ease: ease.outQuad, onUpdate: k => world.setZoom(before.zoom + (near - before.zoom) * k) });
  lookHere(g);
}
