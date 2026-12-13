// Kiki's toy theatre. One small pixel canvas, no scene graph or video.
const colors = { 4: '#a6f1c8', 2: '#ffe592', 1: '#ffbe9d', '-2': '#fff9e6' };
const frog = [
  '.ggg..ggg.', '.gwg..gwg.', 'ggdggggdgg', 'gggggggggg', '.gyddddyg.', 'ggyyyyyygg', 'gg......gg',
];
const crab = [
  '..y.y.y..', '..yyyyy..', 'r.d...d.r', 'rrrrrrrrr', '..rrrrr..', '.r.yyy.r.', 'rr.....rr',
];
const paint = { g: '#61c94c', y: '#ffdf54', r: '#ee5132', d: '#162f46', w: '#f8ffe3' };

const shell = [
  '...www.ww.ww...', '..wyywwwwwwyw..', '.wywwywwywwyyw.',
  'wyywwywwywwyyyw', 'wppwwywwywwpppw', '.wppwywwywpppw.',
  '..wwwpppppwww..', '....wyyyyw.....', '.....wwww......',
];
const owl = [
  'b........b', 'bbwwwwwwbb', 'bwwbwwbwwb', 'bwwbwwbwwb', '.bwwoowwb.', '.bbwwwwbb.', '..o....o..',
];
const rabbit = ['.pp...pp..', '.ww...ww..', '.wwwwwww..', '.wdwwwdw..', '.wwwpwww..', 'wwwwwwwww.', 'ww.....ww.'];
const pizza = ['...yyy...', '.yyooyyy.', '.yrryyry.', 'yyrryyryy', 'yyggyyyyy', 'yyooyyrry', '.yyyggyy.', '...yyy...'];
const shades = { ...paint, p: '#ffac8c', b: '#855137', o: '#f99b32' };

function scenery(canvas) {
  const ctx = canvas.getContext('2d');
  const rect = (x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  const sprite = (x, y, s, rows, palette, flip = false) => {
    rows.forEach((row, j) => [...row].forEach((c, i) => {
      if (palette[c]) rect(x + (flip ? row.length - 1 - i : i) * s, y + j * s, s, s, palette[c]);
    }));
  };
  const cat = [
    '...dd.......dd..', '...dodddddddod..', '...dopooooopod..', '..dooooaaoooood.', '..doooooooooood.',
    '..dooddooooddod.', '..dooddwwwwddod.', '..dopwwpppwwpod.', '...dwwwwdwwwwd..', '....ddddddddd...',
    'dd..drrrrrrrsd..', 'dod.dbbbbrbbbd..', '.doddboowwbood..', '..dddowwwwwood..', '....doodddoood..', '....ddd...ddd...',
  ];
  const catPaint = {d: '#523929', o: '#ff9d35', p: '#ff8360', a: '#ffbd50', w: '#fff4d8', b: '#086481', r: '#f34737', s: '#ffda4e'};
  const leaf = (x, y, c, d) => {
    rect(x - 2, y - 14, 4, 14, '#975032');
    rect(x - 11, y - 20, 22, 12, d); rect(x - 9, y - 24, 17, 14, c); rect(x - 6, y - 28, 10, 7, c);
    rect(x - 6, y - 23, 5, 4, '#ffeeb379'); rect(x + 5, y - 17, 4, 3, '#fff0bd9e');
  };
  const house = (x, y, c, h = 12) => {
    rect(x - 12, y - h, 24, h, '#ffecb4'); rect(x + 7, y - h, 6, h, '#dd9b62');
    rect(x - 8, y - h + 3, 5, 5, '#208199'); rect(x, y - 8, 5, 8, '#85513e');
    for (let i = 0; i < 5; i++) rect(x - 15 + i * 2, y - h - i * 2, 30 - 4 * i, 3, c);
    rect(x - 12, y - h + 2, 25, 2, '#763c3155'); rect(x - 7, y - h + 3, 3, 3, '#fff399');
  };
  function landmark(type, x, y, beat) {
    const red = '#e94935', white = '#fffae8', timber = '#894930', blue = '#116183';
    const hit = beat >= 0 && Math.floor(beat / 2) % 2 === 0;
    if (type === 0) {
      for (let j = 0; j < 5; j++) rect(x - 8 + (j >> 1), y - 6 * (j + 1), 16 - 2 * (j >> 1), 6, j % 2 ? red : white);
      rect(x - 10, y - 32, 20, 3, blue); rect(x - 6, y - 42, 12, 10, blue);
      rect(x - 4, y - 40, 8, 7, hit ? '#fffbdc' : '#ffd74b'); rect(x - 8, y - 44, 16, 3, red);
      rect(x - 4, y - 47, 8, 3, red); rect(x - 2, y - 7, 4, 7, blue);
      if (hit) {
rect(x - 25, y - 38, 14, 2, '#fff8b6'); rect(x + 11, y - 38, 14, 2, '#fff8b6');
}
    } else if (type === 3) {
      house(x, y, '#b9603a', 23);
      for (let j = 0; j < 4; j++) {
        const a = j * Math.PI / 2 + (beat < 0 ? .57 : beat * .24);
        for (let i = 0; i <= 17; i++) {
          const w = i < 7 ? 2 : 4;
          rect(x + Math.sin(a) * i - w / 2, y - 25 + Math.cos(a) * i - w / 2, w, w, i < 7 ? timber : white);
        }
      }
      rect(x - 2, y - 27, 5, 5, red);
    } else if (type === 4) {
      for (const i of [-20, 0, 20])leaf(x + i, y, '#ff9b9d', '#de6a76');
      for (let j = 0; j < 8; j++) {
        const fx = x - 33 + j * 10; rect(fx, y - 8, 2, 8, '#209149'); rect(fx - 2, y - 9 - (hit ? 2 : 0), 6, 5, j % 2 ? '#ffda36' : '#fc5c62');
      }
    } else if (type === 5) {
      house(x - 19, y, blue);
      rect(x - 3, y - 25, 24, 25, white); rect(x - 6, y - 27, 30, 4, blue); rect(x - 1, y - 34, 20, 7, '#22b1b8');
      rect(x + 4, y - 39, 10, 6, '#108292'); rect(x + 6, y - 21, 6, 9, blue); rect(x + 3, y - 4, 9, 4, timber);
      for (let i = 0; i < 10; i++) rect(x + 8 + i, y - 35 - i, 7, 5, blue);
      rect(x + 18, y - 45, 6, 7, '#ffe554');
    } else if (type === 8) {
      const shade = '#29a275';
      house(x, y, shade, 19);
      rect(x - 17, y - 18, 34, 10, white);
      for (let j = 0; j < 5; j++) rect(x - 17 + j * 7, y - 18, 4, 10, shade);
      rect(x - 16, y - 5, 33, 5, timber);
      for (let j = 0; j < 4; j++) rect(x - 14 + j * 8, y - 8, 6, 4, j % 2 ? '#9adc41' : red);
    } else {
      house(x + 5, y, red, 16); leaf(x - 19, y, '#8bd341', '#11916a'); leaf(x + 29, y, '#8bd341', '#11916a');
    }
  }

  function island(p, x, u) {
    rect(x - 47, 56, 94, 5, '#966238'); rect(x - 44, 61, 88, 3, '#ffca69'); rect(x - 39, 64, 78, 2, '#dcfff194');
    rect(x - 46, 54, 92, 5, '#8cce4a');
    landmark(p, x, 55, u);
  }

  return { ctx, rect, island, sprite, leaf, cat, catPaint };
}

function backdrop(ctx, rect, moon, storm) {
  const bg = ctx.createLinearGradient(0, 0, 0, 66);
  bg.addColorStop(0, moon ? '#123257' : storm ? '#4c7684' : '#63cff0');
  bg.addColorStop(1, moon ? '#398aac' : storm ? '#abd8d5' : '#fff1c1');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 320, 126);
  const sky = storm ? '#c3d6d8' : '#fff7dd';
  const disk = moon ? '#fffbdf' : storm ? '#f1e7c7' : '#ffe582';
  rect(255, 10, 19, 25, disk); rect(252, 14, 25, 17, disk);
  if (moon) {
    rect(261, 8, 16, 17, '#204b70'); rect(258, 10, 10, 11, '#204b70');
    for (let i = 0; i < 28; i++) rect((i * 73 + 11) % 320, (i * 31 + 12) % 44, 1 + i % 2, 1 + i % 2, sky);
  } else {
    for (let j = 0; j < 4; j++) {
      const x = 18 + j * 84, y = 14 + (j % 3) * 7;
      rect(x, y + 5, 37, 4, sky); rect(x + 8, y, 21, 6, sky); rect(x + 13, y - 4, 11, 5, sky);
    }
  }
  for (let i = 0; i < 82; i++) {
    const h = 12 + 8 * Math.sin(i * .35) + 4 * Math.cos(i * .75);
    rect(4 * i, 66 - h, 4, h + 1, moon ? '#246078' : storm ? '#6c9895' : '#89c9a7');
  }
  rect(0, 64, 320, 62, moon ? '#0c496d' : storm ? '#246d83' : '#1f9fbd');
  rect(0, 64, 320, 9, moon ? '#287594' : '#4cc6c6');
  for (let j = 0; j < 73; j++) {
    const x = (j * 107 + 9) % 320, y = 66 + (j * 29) % 60;
    rect(x, y, 3 + (j % 6), 1, '#b6fff875');
  }
}

export function theatre(canvas, sky, calm) {
  const { ctx, rect, island, sprite, leaf, cat, catPaint } = scenery(canvas);
  function crossing(steps, progress, victory, moon, storm) {
    for (let j = 0; j < 2; j++) {
      const x = j ? 264 : -3;
      rect(x + 1, 86, 57, 22, '#864e39'); rect(x + 4, 108, 52, 5, '#bf8051');
      rect(x, 82, 59, 15, '#a6d847'); rect(x, 96, 59, 5, '#649c37'); rect(x + 2, 101, 55, 3, '#f1b643');
      for (let k = 0; k < 6; k++) rect(x + 3 + k * 9, 104 + (k % 2) * 2, 4, 3, '#d39251');
      rect(x + 2, 113, 54, 2, '#bff8e9');
      leaf(j ? 315 : 4, 82, '#6ac73f', '#26895a');
    }
    rect(300, 42, 3, 46, '#99532e'); rect(298, 40, 7, 4, '#ffdb42');
    rect(283, 45, 17, 10, victory ? '#ffda42' : '#ef4e39'); rect(280, 45, 7, 7, victory ? '#ffda42' : '#ef4e39');
    rect(289, 47, 3, 6, '#fffcea'); rect(287, 49, 7, 2, '#fffcea');
    if (moon || storm) rect(0, 0, 320, 126, moon ? '#06284946' : '#08354725');
    for (let i = 0; i < 8; i++) {
      rect(56 + i * 26, 83, 25, 16, '#095c76b8'); rect(56 + i * 26, 83, 25, 1, '#bde9dc');
      rect(56 + i * 26, 99, 25, 1, '#bde9dc');
    }
    let off = 0;
    for (const n of steps) {
      const sx = 56 + off * 26, w = Math.abs(n) * 26 - 1;
      const active = progress >= off && progress < off + Math.abs(n);
      rect(sx, 86, w, 16, '#9b6039'); rect(sx, 84, w, 15, active ? '#fff8b4' : colors[n]);
      rect(sx, 83, w, 2, '#fffbcb');
      rect(sx + 2, 96, 2, 2, '#975a347e'); rect(sx + w - 4, 96, 2, 2, '#975a347e');
      off += Math.abs(n);
    }
    if (progress >= 0 && progress < 8) rect(56 + Math.floor(progress) * 26, 100, 26, 3, '#ffe568');

    const pos = calm ? 0 : Math.max(0, Math.min(off, progress));
    const x = victory ? 282 : 36 + Math.min(1, pos * 3) * 20 + pos * 26;
    sprite(x - 16, 50 - hop(pos), 2, cat, catPaint, victory);
  }

  const hop = u => u < 0 || calm ? 0 : Math.abs(Math.sin(u * Math.PI)) * 6;
  function train(u) {
    const x = 47 + (u < 0 || calm ? 0 : Math.min(190, u * 12));
    rect(0, 105, 320, 4, '#653929');
    for (let i = 0; i < 20; i++) rect(i * 16, 109, 6, 5, '#64311a');
    rect(x - 2, 70, 62, 27, '#ed4a29'); rect(x + 4, 58, 25, 27, '#ffcd42');
    rect(x, 53, 33, 6, '#115273'); rect(x + 11, 63, 12, 12, '#207593');
    rect(x + 43, 57, 9, 13, '#172d44'); rect(x + 41, 53, 13, 5, '#172d44');
    rect(x + 56, 75, 7, 11, '#ffed68');
    for (let j = 0; j < 3; j++) {
      rect(x + j * 21, 93, 13, 12, '#173648'); rect(x + 4 + j * 21, 96, 5, 5, '#ffc946');
      rect(x + 41 - j * 11, 43 - j * 9 - hop(u), 7 + j * 3, 6 + j * 2, '#ffffffaa');
    }
    sprite(x - 38, 64 - hop(u), 2, cat, catPaint);
  }

  function cast(q, u, win) {
    for (let j = 0; j < 3; j++) {
      const x = 87 + 54 * j;
      const jump = q.id === 0 && q.singer === j && !calm ? 10 : hop(u);
      const y = 70 - jump;
      if (j === 1 && (q.id === 6 || q.id === 7)) {
        sprite(x - 7, y - 6, 3, shell, shades);
        if (win) sprite(x + 5, y - 19, 2, crab, paint);
      } else if (q.id === 3 && j === 1) sprite(x, y - 3, 3, pizza, shades);
      else if (q.id === 0 || q.id === 2 || j === 1) {
        sprite(x, y, 3, frog, { ...paint, g: ['#66d561', '#ffc441', '#4de8f7'][j] });
      } else sprite(x, y, 3, j ? owl : rabbit, shades);
      if ((win || u >= 0) && Math.floor(u + 3) % 3 === j) {
        rect(x + 6, y - 17, 7, 5, '#fff688');
        rect(x + 11, y - 25, 2, 9, '#fff688');
        rect(x + 11, y - 25, 7, 3, '#fff688');
      }
    }
  }

  return (q, u = -1, win = false) => {
    const id = q.id, storm = sky.weather === 'storm' || sky.weather === 'rain';
    const moon = sky.phase === 'night' || id === 4 || id === 6;
    const time = calm ? -1 : u;
    backdrop(ctx, rect, moon, storm);
    if (id === 2) {
      island(3, 98, time < 0 ? -1 : time / q.a * 6.54);
      island(3, 222, time < 0 ? -1 : time / q.b * 6.54);
    } else island([4, 0, 3, 8, 5, 9, 0, 9][id], 160, time);
    if (storm) for (let j = 0; j < 49; j++) rect((j * 23 + 1) % 320, (j * 29) % 73, 1, 3, '#ceffffa0');
    if (sky.weather === 'snow') for (let i = 0; i < 32; i++) rect(i * 83 % 320, i * 57 % 83, 2, 2, '#fffdf5');
    if (sky.weather === 'fog') rect(0, 0, 320, 73, '#f2ffff55');
    if (id === 1) return crossing(q.input, u, win, moon, storm);
    rect(0, 92, 320, 22, '#bb703c'); rect(0, 91, 320, 6, '#ffd678');
    for (let j = 0; j < 16; j++) rect(j * 22, 97, 2, 17, '#905631');
    if (id === 5) train(u);
    else {
      sprite(31, 60 - hop(time), 2, cat, catPaint);
      sprite(263, 62 - hop(time), 4, crab, paint);
      cast(q, time, win);
    }
    if (win) for (let j = 0; j < 28; j++) rect(10 + (j * 43) % 297, 8 + (j * 19) % 58, 3, 3, ['#fff9ab', '#f78761', '#72ffdc'][j % 3]);
  };
}
