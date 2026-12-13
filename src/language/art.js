// Three illustrated, resolution-independent spreads. Only the current
// screen animates. Each new clue adds a light along the trail.
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const dot = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const path = (d, color) => `<path d="${d}" fill="${color}"/>`;
const stars = repeat(52, i => dot((i * 73 + 11) % 416, (i * i * 7 + 7) % 114, i % 4 ? .8 : 1.6, '#fff8cdbc'));
const gold = '#ffe296', cream = '#fff8d6', ink = '#18243e';

function pines(x, y, scale, color) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">${path('M0 0 L-21 0 -12 -16 -18 -14 -8 -33 -14 -30 0 -58 14 -30 8 -33 18 -14 12 -16 21 0Z', color)}</g>`;
}

function eyes(space, r) {
  return [-space, space].map(x => dot(x, 0, r, ink) + dot(x - 1, -1.5, r * .38, 'white')).join('');
}

function forest() {
  const side = `<path d="M0 0H82Q18 32 71 150H0" fill="#102640"/>
    <path d="M40 118Q14 71 54 7M43 69Q51 40 122 1" stroke="#28475a" stroke-width="9" fill="none"/>
    ${repeat(8, n => dot(6 + 17 * n, 2 - n * 2, 28 - n, n % 2 ? '#0e3749' : '#14505a'))}
    ${repeat(6, n => `<path stroke="#26585b" stroke-width="2" d="M${56 + n * 11} 0v${80 - n * 12}"/>${dot(56 + n * 11, 80 - n * 12, 3, gold)}`)}
    ${repeat(7, n => dot(n * 19, 146 + n * 2, 34 - n * 2, ['#165560','#0d3a4b','#137066'][n % 3]))}`;
  const wing = `<path d="M9 10Q40 9 32 30Q17 33 4 14" fill="#ec7a66" stroke="${gold}" stroke-width="2"/>
    <path d="M4 -2Q34 -36 66 -31Q60 8 12 13" fill="#ffe3a3" stroke="${cream}" stroke-width="3"/>
    ${path('M13 1Q35 -20 56 -24Q42 -1 16 6Z','#f3ab49')}
    ${dot(38, -12, 8, '#b65259')}${dot(38, -12, 5, '#43325b')}${dot(39, -14, 2, '#fff4bd')}
    <path d="M6 -8Q10 -23 20 -24" stroke="${ink}" stroke-width="3" fill="none"/>${dot(20,-24,3,gold)}`;
  return `${repeat(15, n => pines(n * 33, 138, .8 + (n % 4) * .32, '#1160659c'))}
    ${path('M0 115Q116 92 213 123Q338 86 420 118V150H0', '#123756')}
    ${path('M194 150Q250 135 205 123Q291 132 236 150','#e9c278')}
    ${side}<g transform="translate(420) scale(-1 1)">${side}</g>
    <g transform="translate(210 68)"><g class="lt-float">
    ${wing}<g transform="scale(-1 1)">${wing}</g>
    <ellipse cy="11" rx="8" ry="17" fill="#442858"/>
    ${dot(0,0,15,ink)}${dot(0,2,12,'#ffc252')}${eyes(5,3)}
    <g transform="translate(-16 14)"><rect width="32" height="19" rx="2" fill="${cream}"/>
    ${path('M0 0L16 12 32 0L16 8Z','#c27b54')}${dot(16,10,3.8,'#ca534f')}</g></g></g>`;
}

function ocean() {
  return `${repeat(5, n => `<g transform="translate(${16 + n * 93} ${125 - 13 * (n % 2)})">
    <rect x="-18" y="-18" width="36" height="36" fill="#273966"/>
    ${path('M-25 -18L0 -39 25 -18Z','#bd5a68')}<rect x="-8" y="-13" width="9" height="11" fill="${gold}"/></g>`)}
    <g transform="translate(214 67)"><g class="lt-float">
    ${path('M-92 -18C-71 -60 24 -47 52 -7Q77 12 92 -22Q70 -42 72 -54Q95 -56 105 -37Q118 -53 138 -46Q127 -18 105 -18C100 42 -26 64 -80 27Q-106 10 -92 -18','#21518a')}
    ${path('M-90 -17C-65 -58 12 -42 46 -9Q55 11 20 24Q-36 45 -88 18Q-101 4 -90 -17','#498ec4')}
    ${path('M-91 14Q-41 41 23 19Q-20 62 -80 27Z','#fff2c6')}
    ${path('M-17 11Q12 50 39 32Q28 9 1 4','#306b9f')}
    ${path('M-76 -28Q-63 -64 -24 -54Q-7 -50 -3 -36L-7 -28Q-42 -38 -76 -28','#ff9381')}
    ${repeat(6,i=>dot(-71+i*13, -28 - 5*Math.sin(i*.62),7,'#ffc19b'))}
    ${dot(-42,-49,3,cream)}${dot(-25,-43,3,cream)}${dot(-58,-41,3,cream)}
    ${dot(-59,-2,7,ink)}${dot(-61,-4,2.4,'white')}<ellipse cx="-46" cy="8" rx="8" ry="4" fill="#ef96a1"/>
    <path fill="none" stroke="${ink}" stroke-linecap="round" stroke-width="3" d="M-91 9Q-82 18 -73 8"/>
    ${repeat(4,n=>dot(10+n*10,-13+n*5,3.6,'#a5e5e5'))}</g></g>
    ${repeat(3,n=>`<path fill="${['#75e4de','#1f9fb4','#145485'][n]}" d="M-40 ${120+n*11} ${repeat(8,i=>`q16 ${i%2?-13:12} 32 0t32 0`)}V165H-40Z"/>`)}
    ${repeat(8,n=>`<circle cx="${n%2?70+n*4:320+n*6}" cy="${20+n*13}" r="${3+n%3}" fill="none" stroke="#e0fcfcad" stroke-width="1.5"/>`)}`;
}

function tower(step) {
  return `${repeat(2, n => `<g transform="translate(${n * 420} 0) scale(${n?-1:1} 1)">
    ${repeat(6,j=>dot(4+j*23,104+j*3,40-j%3*8,'#ed9e8d'))}
    ${repeat(5,j=>dot(j*22,134+j*3,49-j%3*10,'#915280'))}</g>`)}
    <g transform="translate(246 68) rotate(9)">
    ${path('M-33 -12H33L39 90H-39Z','#653956')}${path('M-25 0H14L18 90H-32Z','#ab5953')}
    ${path('M-45 -16L-13 -50 0 -68 12 -50 45 -16Z','#372950')}
    ${path('M-37 -21L-10 -49 0 -60 -10 -21Z','#776297')}
    <rect x="-43" y="-20" width="86" height="6" fill="${gold}"/>
    ${dot(0,6,30,ink)}${dot(0,6,26,gold)}${dot(0,6,22,cream)}
    <g transform="translate(0 6)">${repeat(12,i=>`<path transform="rotate(${30*i})" stroke="#773745" stroke-width="2" d="M0 -21v4"/>`)}
    <path stroke="#572c42" stroke-width="3.5" stroke-linecap="round" d="M0 -14V0L10 3" fill="none" transform="rotate(${step*30})"/></g>
    ${repeat(3,i=>`<rect x="${-24+i*17}" y="45" width="10" height="21" rx="5" fill="${gold}"/>`)}</g>
    ${path('M0 126Q45 101 125 124T250 132Q360 90 420 110V150H0','#352858')}
    <g transform="translate(144 90)"><g class="lt-float">
    ${path('M-28 -27L-10 -19Q0 -22 9 -19L28 -27Q23 -17 26 -6C36 44 -36 44 -26 -6Z','#793f45')}
    ${dot(-11,0,14,cream)}${dot(11,0,14,cream)}${eyes(11,7)}
    ${path('M-5 5H5L0 12Z','#f38a35')}${path('M-16 18Q-13 9 0 15Q12 9 16 18Q8 22 0 18Q-8 22 -16 18','#8ee9dc')}
    </g></g>`;
}

export function illustration(i, step = 0, lit = false) {
  const sky = [['#0c294d','#27877d','#c2ee88'], ['#172c64','#3674ae','#78e7df'], ['#45285e','#cf6472','#ffd774']][i];
  const id = 'lt-sky-' + i;
  const x = [206, 300, 182][i];
  return `<svg class="lt-art" viewBox="0 0 420 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs><linearGradient id="${id}" x2="0" y2="1">${sky.map((c,n)=>`<stop offset="${n/2}" stop-color="${c}"/>`).join('')}</linearGradient></defs>
    <rect width="420" height="150" fill="url(#${id})"/>${stars}
    ${dot(x,59,61,'#ffe68429')}${dot(x,59,49,'#ffec9f4d')}${dot(x,59,37,'#fff2bb')}
    ${[forest, ocean, tower][i](step)}
    <g class="lt-glints">${repeat(lit ? 22 : 7 + step, n => `<path d="M0 -6L1 -1L5 0L1 1L0 6L-1 1L-5 0L-1 -1Z"
      transform="translate(${(n*113+53)%410} ${(n*73+21)%124+12})" fill="${n%2 ? cream : gold}"/>`)}</g></svg>`;
}
